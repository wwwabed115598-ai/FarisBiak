import React, { useCallback, useEffect, useMemo, useState } from "react";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import AddIcon from "@mui/icons-material/Add";
import CheckIcon from "@mui/icons-material/Check";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import GroupsOutlinedIcon from "@mui/icons-material/GroupsOutlined";

import PageBanner from "./PageBanner";
import EmployeesDialog from "./EmployeesDialog";
import SectorsCard from "./SectorsCard";
import { ConfirmDialog, PageState } from "./AdminUI";
import { useApp } from "../context/AppContext";
import { api } from "../services/api";
import { MAX_SHIFTS, employeesInCell, fromApi, newShiftCode, splitNames, toApi, weekFor } from "../utils/schedule";
import { HALL_LABEL, assignmentFor, compressTables } from "../utils/sectors";
import { scheduleDayText, shareWhatsApp } from "../utils/share";
import "./EmployeesSchedule.css";
import "./ScheduleShifts.css";

const WEEKDAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const ME_KEY = "faris_me";

const readMe = () => {
    try { return localStorage.getItem(ME_KEY) || ""; } catch { return ""; }
};
const writeMe = (id) => {
    try { id ? localStorage.setItem(ME_KEY, id) : localStorage.removeItem(ME_KEY); } catch { /* التخزين غير متاح */ }
};

const EmployeesSchedule = () => {
    const { isAdmin, notify } = useApp();
    const [data, setData] = useState(null);
    const [employees, setEmployees] = useState([]);
    const [status, setStatus] = useState("loading");
    const [error, setError] = useState("");
    const [draft, setDraft] = useState(null); // غير null = وضع التعديل
    const [saving, setSaving] = useState(false);
    const [meId, setMeId] = useState(readMe);
    const [empDialog, setEmpDialog] = useState(false);
    const [plan, setPlan] = useState(null); // توزيع القطاعات
    const [shiftToDelete, setShiftToDelete] = useState(null);

    const load = useCallback(async () => {
        setStatus("loading");
        try {
            const [schedule, staff, sectorPlan] = await Promise.all([
                api.getSchedule(),
                api.getEmployees().catch(() => []), // قائمة الموظفين اختيارية: الجدول يعمل بدونها
                api.getSectors().catch(() => null), // والقطاعات كذلك
            ]);
            setData(fromApi(schedule));
            // نتجاهل أي سجل موظف ناقص (بلا معرّف أو اسم) حتى لا ينهار عرض الصفحة
            setEmployees(staff.filter((e) => e && e.id && typeof e.name === "string"));
            setPlan(sectorPlan);
            setStatus("ready");
        } catch (e) {
            setError(e.message);
            setStatus("error");
        }
    }, []);

    useEffect(() => { load(); }, [load]);
    useEffect(() => { if (!isAdmin) setDraft(null); }, [isAdmin]);

    const editing = draft !== null;
    const view = draft || data;
    const shifts = view ? view.shifts : [];
    const labelOf = (code) => ((data && data.shifts.find((s) => s.code === code)) || {}).label || "";

    const me = employees.find((e) => e.id === meId) || null;
    const chooseMe = (id) => { setMeId(id); writeMe(id); };

    const startEdit = () => setDraft(JSON.parse(JSON.stringify(data)));
    const cancelEdit = () => setDraft(null);

    /* ---------- الورديات: إضافة وحذف وتعديل الموعد ---------- */
    const setShift = (code, patch) =>
        setDraft((d) => ({ ...d, shifts: d.shifts.map((sh) => (sh.code === code ? { ...sh, ...patch } : sh)) }));
    const addShift = () =>
        setDraft((d) => {
            if (d.shifts.length >= MAX_SHIFTS) return d;
            const code = newShiftCode();
            return {
                ...d,
                shifts: [...d.shifts, { code, label: "", support: false }],
                days: d.days.map((r) => ({ ...r, [code]: "" })),
            };
        });
    const dropShift = (code) =>
        setDraft((d) => ({
            ...d,
            shifts: d.shifts.filter((sh) => sh.code !== code),
            days: d.days.map((r) => {
                const { [code]: removed, ...rest } = r;
                return rest;
            }),
        }));
    // إن كانت الوردية فيها أسماء نسأل قبل الحذف، وإن كانت فارغة نحذفها مباشرة
    const askRemoveShift = (sh) => {
        if (draft.days.some((r) => (r[sh.code] || "").trim())) setShiftToDelete(sh);
        else dropShift(sh.code);
    };
    const confirmRemoveShift = () => {
        dropShift(shiftToDelete.code);
        setShiftToDelete(null);
    };

    const setDay = (i, k, v) => setDraft((d) => ({ ...d, days: d.days.map((r, n) => (n === i ? { ...r, [k]: v } : r)) }));
    const addDay = () =>
        setDraft((d) => {
            const blank = { day: "" };
            d.shifts.forEach((sh) => { blank[sh.code] = ""; });
            return { ...d, days: [...d.days, blank] };
        });
    const removeDay = (i) => setDraft((d) => ({ ...d, days: d.days.filter((_, n) => n !== i) }));

    const save = async () => {
        setSaving(true);
        try {
            if (draft.shifts.some((sh) => !sh.label.trim())) {
                notify("اكتب موعد كل وردية قبل الحفظ", "error");
                return;
            }
            const saved = await api.saveSchedule(toApi(draft));
            setData(fromApi(saved));
            setDraft(null);
            notify("تم حفظ جدول الدوام");
        } catch (e) {
            notify(e.message, "error");
        } finally {
            setSaving(false);
        }
    };

    const todayName = WEEKDAYS[new Date().getDay()];
    const todayRow = data && data.days.find((d) => d.day.trim() === todayName);

    /* ---------- جدولي ---------- */
    const myWeek = useMemo(
        () => (me && data ? weekFor(me.id, data.days, employees, data.shifts.map((sh) => sh.code)) : []),
        [me, data, employees]
    );
    // دور الموظف في يوم معيّن: مسؤول عن قطاع أو دعم وإسناد
    const roleOn = (dayName) => {
        if (!me || !data || !plan) return null;
        const row = data.days.find((d) => d.day.trim() === dayName.trim());
        const supportCodes = data.shifts.filter((sh) => sh.support).map((sh) => sh.code);
        const a = assignmentFor(plan, dayName, me.id, row, employees, supportCodes);
        if (!a) return null;
        return a.type === "sector"
            ? { text: `${HALL_LABEL[a.sector.hall]} · ${a.sector.name}`, tables: compressTables(a.sector.tables), support: false }
            : { text: "دعم وإسناد", tables: "", support: true };
    };
    const myRole = roleOn(todayName);
    const myToday = myWeek.find((w) => w.day.trim() === todayName);

    const shareMyWeek = () => {
        const lines = [`📅 جدول ${me.name} - مطعم فارس بيك`, ""];
        myWeek.forEach((w) => {
            lines.push(`${w.day}: ${w.shifts.length ? w.shifts.map((code) => labelOf(code)).join(" + ") : "إجازة"}`);
        });
        shareWhatsApp(lines.join("\n"));
    };

    const mineInCell = (row, s) => Boolean(me) && employeesInCell(row[s], employees).has(me.id);

    return (
        <div className="fb-schedule" dir="rtl">
            <PageBanner
                icon={<CalendarMonthIcon />}
                title="جدول دوام الموظفين"
                description="من يداوم اليوم، وورديات الأسبوع، وأماكن الدوام في الصالات."
            >
                {status === "ready" && !editing && todayRow && (
                    <button type="button" className="fb-btn fb-btn-light" onClick={() => shareWhatsApp(scheduleDayText(todayRow, data.shifts))}>
                        <WhatsAppIcon /> مشاركة دوام اليوم
                    </button>
                )}
                {isAdmin && status === "ready" && !editing && (
                    <>
                        <button type="button" className="fb-btn fb-btn-light" onClick={() => setEmpDialog(true)}>
                            <GroupsOutlinedIcon /> الموظفون
                        </button>
                        <button type="button" className="fb-btn fb-btn-light" onClick={startEdit}>
                            <EditOutlinedIcon /> تعديل الجدول
                        </button>
                    </>
                )}
            </PageBanner>

            <PageState status={status} error={error} onRetry={load}>
                {view && (
                    <>
                        {/* ---------- دوام اليوم ---------- */}
                        {!editing && (
                            <section className="fb-today" aria-label="دوام اليوم">
                                <div className="fb-today-head">
                                    <span>دوام اليوم</span>
                                    <strong>{todayName}</strong>
                                </div>

                                {todayRow ? (
                                    <div className="fb-today-shifts">
                                        {data.shifts.map((sh) => (
                                            <div className="fb-today-shift" key={sh.code}>
                                                <div className="fb-shift-time">{sh.label}</div>
                                                <div className="fb-chips">
                                                    {splitNames(todayRow[sh.code]).map((n, i) => (
                                                        <span className="fb-chip" key={`${n}-${i}`}>{n}</span>
                                                    ))}
                                                    {!splitNames(todayRow[sh.code]).length && <span className="fb-empty">لا أحد</span>}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="fb-today-none">لا يوجد دوام مسجّل ليوم {todayName}.</p>
                                )}
                            </section>
                        )}

                        {/* ---------- جدولي ---------- */}
                        {!editing && employees.length > 0 && (
                            <section className="fb-me" aria-label="جدولي">
                                {!me ? (
                                    <div className="fb-me-pick">
                                        <div>
                                            <h2>اعرف دوامك بسرعة</h2>
                                            <p>اختر اسمك مرة واحدة، وسيعرض الموقع ورديّاتك وأيام إجازتك فقط، ويتذكّرك في هذا الجهاز.</p>
                                        </div>
                                        <select className="fb-input" value="" onChange={(e) => chooseMe(e.target.value)} aria-label="اختر اسمك">
                                            <option value="" disabled>اختر اسمك…</option>
                                            {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
                                        </select>
                                    </div>
                                ) : (
                                    <>
                                        <div className="fb-me-head">
                                            <div>
                                                <h2>جدولك يا {(me.name || "").split(" ")[0]}</h2>
                                                <p>
                                                    {myToday && myToday.shifts.length
                                                        ? `اليوم: ${myToday.shifts.map((code) => labelOf(code)).join(" + ")}`
                                                        : `اليوم (${todayName}) إجازة أو لا دوام لك مسجّل.`}
                                                    {myRole && (
                                                        <span className={`fb-hall ${myRole.support ? "is-support" : ""}`} title={myRole.tables ? `الطاولات: ${myRole.tables}` : undefined}>
                                                            {myRole.text}{myRole.tables ? ` (طاولات ${myRole.tables})` : ""}
                                                        </span>
                                                    )}
                                                </p>
                                            </div>
                                            <div className="fb-me-actions">
                                                <button type="button" className="fb-btn fb-btn-ghost" onClick={shareMyWeek}>
                                                    <WhatsAppIcon /> مشاركة
                                                </button>
                                                <button type="button" className="fb-btn fb-btn-ghost" onClick={() => chooseMe("")}>
                                                    تغيير الاسم
                                                </button>
                                            </div>
                                        </div>

                                        <div className="fb-me-week">
                                            {myWeek.map((w) => {
                                                const isToday = w.day.trim() === todayName;
                                                return (
                                                    <div className={`fb-me-day ${isToday ? "is-today" : ""} ${w.shifts.length ? "" : "is-off"}`} key={w.day}>
                                                        <strong>{w.day}</strong>
                                                        {w.shifts.length ? (
                                                            w.shifts.map((code) => <span key={code}>{labelOf(code)}</span>)
                                                        ) : (
                                                            <span className="fb-off">إجازة</span>
                                                        )}
                                                        {w.shifts.length > 0 && roleOn(w.day) && (
                                                            <em className={`fb-me-role ${roleOn(w.day).support ? "is-support" : ""}`}>{roleOn(w.day).text}</em>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </>
                                )}
                            </section>
                        )}

                        {/* ---------- ورديات الأسبوع ---------- */}
                        <h2 className="fb-section-title">ورديات الأسبوع</h2>

                        {editing && (
                            <div className="fb-shift-toolbar">
                                <button type="button" className="fb-btn fb-btn-ghost" onClick={addShift} disabled={shifts.length >= MAX_SHIFTS}>
                                    <AddIcon /> إضافة وردية
                                </button>
                                <p>
                                    وردية «دعم وإسناد»: يُضاف موظفوها تلقائياً إلى الدعم والإسناد في أماكن الدوام.
                                    {shifts.length >= MAX_SHIFTS ? ` (الحد الأقصى ${MAX_SHIFTS} ورديات)` : ""}
                                </p>
                            </div>
                        )}

                        <div className={`fb-roster ${editing ? "is-editing" : ""}`} style={{ "--cols": shifts.length }}>
                            <div className="fb-roster-head">
                                <div>اليوم</div>
                                {shifts.map((sh) => (
                                    <div key={sh.code}>
                                        {editing ? (
                                            <>
                                                <input
                                                    className="fb-head-input"
                                                    value={sh.label}
                                                    maxLength={100}
                                                    onChange={(e) => setShift(sh.code, { label: e.target.value })}
                                                    placeholder="مثال: من الساعة 4 مساءً إلى 12 ليلاً"
                                                    aria-label="موعد الوردية"
                                                />
                                                <div className="fb-head-tools">
                                                    <label className="fb-head-check">
                                                        <input type="checkbox" checked={sh.support} onChange={(e) => setShift(sh.code, { support: e.target.checked })} />
                                                        دعم وإسناد
                                                    </label>
                                                    <button
                                                        type="button"
                                                        className="fb-icon-btn is-danger"
                                                        onClick={() => askRemoveShift(sh)}
                                                        disabled={shifts.length <= 1}
                                                        aria-label="حذف الوردية"
                                                    >
                                                        <DeleteOutlinedIcon />
                                                    </button>
                                                </div>
                                            </>
                                        ) : (
                                            <>
                                                {sh.label}
                                                {sh.support && <small className="fb-head-tag">دعم وإسناد</small>}
                                            </>
                                        )}
                                    </div>
                                ))}
                            </div>

                            {view.days.map((row, i) => {
                                const isToday = !editing && row.day.trim() === todayName;
                                return (
                                    <div className={`fb-roster-row ${isToday ? "is-today" : ""}`} key={i}>
                                        <div className="fb-day">
                                            {editing ? (
                                                <>
                                                    <input
                                                        className="fb-cell-input"
                                                        value={row.day}
                                                        onChange={(e) => setDay(i, "day", e.target.value)}
                                                        placeholder="اليوم"
                                                        aria-label="اسم اليوم"
                                                    />
                                                    <button type="button" className="fb-icon-btn is-danger" onClick={() => removeDay(i)} aria-label="حذف اليوم">
                                                        <DeleteOutlinedIcon />
                                                    </button>
                                                </>
                                            ) : (
                                                <>
                                                    {row.day}
                                                    {isToday && <span className="fb-today-flag">اليوم</span>}
                                                </>
                                            )}
                                        </div>

                                        {shifts.map((sh) => (
                                            <div
                                                className={`fb-cell ${!editing && mineInCell(row, sh.code) ? "is-mine" : ""}`}
                                                data-label={sh.label}
                                                key={sh.code}
                                            >
                                                {editing ? (
                                                    <textarea
                                                        className="fb-cell-input"
                                                        rows={3}
                                                        value={row[sh.code] || ""}
                                                        onChange={(e) => setDay(i, sh.code, e.target.value)}
                                                        placeholder="الأسماء مفصولة بـ  -"
                                                        aria-label={`موظفو ${sh.label}`}
                                                    />
                                                ) : (
                                                    <div className="fb-chips">
                                                        {splitNames(row[sh.code]).map((n, k) => (
                                                            <span className="fb-chip" key={`${n}-${k}`}>{n}</span>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                );
                            })}

                            {editing && (
                                <button type="button" className="fb-add-row" onClick={addDay}>
                                    <AddIcon /> إضافة يوم
                                </button>
                            )}
                        </div>

                        {/* ---------- أماكن الدوام: بطاقة ثلاثية الأبعاد ---------- */}
                        {!editing && (
                            <>
                                {plan ? (
                                    <SectorsCard
                                        plan={plan}
                                        onPlanChange={setPlan}
                                        scheduleDays={data.days}
                                        shifts={data.shifts}
                                        employees={employees}
                                        meId={meId}
                                        todayName={todayName}
                                    />
                                ) : (
                                    <div className="fb-state">
                                        <p>تعذّر تحميل قطاعات الصالات. تأكد أن الباك محدّث ثم أعد المحاولة.</p>
                                    </div>
                                )}
                            </>
                        )}

                        {/* ---------- شريط الحفظ ---------- */}
                        {editing && (
                            <div className="fb-editbar" role="region" aria-label="حفظ التعديلات">
                                <span>أنت تعدّل الجدول</span>
                                <button type="button" className="fb-btn fb-btn-primary" onClick={save} disabled={saving}>
                                    <CheckIcon /> {saving ? "جارٍ الحفظ…" : "حفظ التعديلات"}
                                </button>
                                <button type="button" className="fb-btn fb-btn-light" onClick={cancelEdit} disabled={saving}>
                                    إلغاء
                                </button>
                            </div>
                        )}
                    </>
                )}
            </PageState>

            <ConfirmDialog
                open={Boolean(shiftToDelete)}
                title="حذف الوردية؟"
                message={shiftToDelete ? `ستُحذف وردية «${shiftToDelete.label || "بدون موعد"}» مع كل الأسماء المسجّلة فيها في جميع الأيام. لا يتم الحذف نهائياً إلا عند الضغط على «حفظ التعديلات».` : ""}
                confirmLabel="حذف الوردية"
                onConfirm={confirmRemoveShift}
                onClose={() => setShiftToDelete(null)}
            />

            <EmployeesDialog
                open={empDialog}
                employees={employees}
                onClose={() => setEmpDialog(false)}
                onSaved={(list) => {
                    setEmployees(list);
                    if (meId && !list.some((e) => e.id === meId)) chooseMe("");
                }}
            />
        </div>
    );
};

export default EmployeesSchedule;
