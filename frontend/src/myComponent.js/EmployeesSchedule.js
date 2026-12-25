import React, { useCallback, useEffect, useMemo, useState } from "react";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import AddIcon from "@mui/icons-material/Add";
import CheckIcon from "@mui/icons-material/Check";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import GroupsOutlinedIcon from "@mui/icons-material/GroupsOutlined";
import HallDistributionCard from "./HallDistributionCard";

import PageBanner from "./PageBanner";
import EmployeesDialog from "./EmployeesDialog";
import { PageState } from "./AdminUI";
import { useApp } from "../context/AppContext";
import { api } from "../services/api";
import { SHIFTS, employeesInCell, hallFor, splitNames, weekFor } from "../utils/schedule";
import { scheduleDayText, shareWhatsApp } from "../utils/share";
import "./EmployeesSchedule.css";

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

    const load = useCallback(async () => {
        setStatus("loading");
        try {
            const [schedule, staff] = await Promise.all([
                api.getSchedule(),
                api.getEmployees().catch(() => []), // قائمة الموظفين اختيارية: الجدول يعمل بدونها
            ]);
            setData(schedule);
            setEmployees(staff);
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

    const me = employees.find((e) => e.id === meId) || null;
    const chooseMe = (id) => { setMeId(id); writeMe(id); };

    const startEdit = () => setDraft(JSON.parse(JSON.stringify(data)));
    const cancelEdit = () => setDraft(null);

    const setLabel = (k, v) => setDraft((d) => ({ ...d, shiftLabels: { ...d.shiftLabels, [k]: v } }));
    const setDay = (i, k, v) => setDraft((d) => ({ ...d, days: d.days.map((r, n) => (n === i ? { ...r, [k]: v } : r)) }));
    const addDay = () => setDraft((d) => ({ ...d, days: [...d.days, { day: "", morning: "", evening: "", night: "" }] }));
    const removeDay = (i) => setDraft((d) => ({ ...d, days: d.days.filter((_, n) => n !== i) }));
    const setLoc = (i, k, v) => setDraft((d) => ({ ...d, locations: d.locations.map((r, n) => (n === i ? { ...r, [k]: v } : r)) }));
    const addLoc = () => setDraft((d) => ({ ...d, locations: [...d.locations, { family: "", youth: "" }] }));
    const removeLoc = (i) => setDraft((d) => ({ ...d, locations: d.locations.filter((_, n) => n !== i) }));

    const save = async () => {
        setSaving(true);
        try {
            const saved = await api.saveSchedule({
                shiftLabels: draft.shiftLabels,
                days: draft.days,
                locations: draft.locations,
            });
            setData(saved);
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
        () => (me && data ? weekFor(me.id, data.days, employees) : []),
        [me, data, employees]
    );
    const myHall = me && data ? hallFor(me.id, data.locations, employees) : null;
    const myToday = myWeek.find((w) => w.day.trim() === todayName);

    const shareMyWeek = () => {
        const lines = [`📅 جدول ${me.name} - مطعم فارس بيك`, ""];
        myWeek.forEach((w) => {
            lines.push(`${w.day}: ${w.shifts.length ? w.shifts.map((s) => data.shiftLabels[s]).join(" + ") : "إجازة"}`);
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
                    <button type="button" className="fb-btn fb-btn-light" onClick={() => shareWhatsApp(scheduleDayText(todayRow, data.shiftLabels))}>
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
                                        {SHIFTS.map((s) => (
                                            <div className="fb-today-shift" key={s}>
                                                <div className="fb-shift-time">{data.shiftLabels[s]}</div>
                                                <div className="fb-chips">
                                                    {splitNames(todayRow[s]).map((n, i) => (
                                                        <span className="fb-chip" key={`${n}-${i}`}>{n}</span>
                                                    ))}
                                                    {!splitNames(todayRow[s]).length && <span className="fb-empty">لا أحد</span>}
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
                                                <h2>جدولك يا {me.name.split(" ")[0]}</h2>
                                                <p>
                                                    {myToday && myToday.shifts.length
                                                        ? `اليوم: ${myToday.shifts.map((s) => data.shiftLabels[s]).join(" + ")}`
                                                        : `اليوم (${todayName}) إجازة أو لا دوام لك مسجّل.`}
                                                    {myHall && (
                                                        <span className="fb-hall">{myHall === "family" ? "صالة العائلات" : "صالة الشباب"}</span>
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
                                                            w.shifts.map((s) => <span key={s}>{data.shiftLabels[s]}</span>)
                                                        ) : (
                                                            <span className="fb-off">إجازة</span>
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

                        <div className={`fb-roster ${editing ? "is-editing" : ""}`}>
                            <div className="fb-roster-head">
                                <div>اليوم</div>
                                {SHIFTS.map((s) => (
                                    <div key={s}>
                                        {editing ? (
                                            <input
                                                className="fb-head-input"
                                                value={view.shiftLabels[s]}
                                                onChange={(e) => setLabel(s, e.target.value)}
                                                aria-label="وقت الوردية"
                                            />
                                        ) : (
                                            view.shiftLabels[s]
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

                                        {SHIFTS.map((s) => (
                                            <div
                                                className={`fb-cell ${!editing && mineInCell(row, s) ? "is-mine" : ""}`}
                                                data-label={view.shiftLabels[s]}
                                                key={s}
                                            >
                                                {editing ? (
                                                    <textarea
                                                        className="fb-cell-input"
                                                        rows={3}
                                                        value={row[s]}
                                                        onChange={(e) => setDay(i, s, e.target.value)}
                                                        placeholder="الأسماء مفصولة بـ  -"
                                                        aria-label={`موظفو ${view.shiftLabels[s]}`}
                                                    />
                                                ) : (
                                                    <div className="fb-chips">
                                                        {splitNames(row[s]).map((n, k) => (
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

                        {/* ---------- أماكن الدوام ---------- */}
                        <h2 className="fb-section-title">أماكن الدوام</h2>

                        {editing ? (
                            <div className="fb-loc-edit">
                                <div className="fb-loc-edit-head">
                                    <span>صالة العائلات</span>
                                    <span>صالة الشباب</span>
                                    <span />
                                </div>
                                {view.locations.map((row, i) => (
                                    <div className="fb-loc-edit-row" key={i}>
                                        <input className="fb-cell-input" value={row.family} onChange={(e) => setLoc(i, "family", e.target.value)} aria-label="صالة العائلات" />
                                        <input className="fb-cell-input" value={row.youth} onChange={(e) => setLoc(i, "youth", e.target.value)} aria-label="صالة الشباب" />
                                        <button type="button" className="fb-icon-btn is-danger" onClick={() => removeLoc(i)} aria-label="حذف الصف">
                                            <DeleteOutlinedIcon />
                                        </button>
                                    </div>
                                ))}
                                <button type="button" className="fb-add-row" onClick={addLoc}>
                                    <AddIcon /> إضافة صف
                                </button>
                            </div>
                        ) : (
                            // <div className="fb-locations">
                            //     <div className="fb-loc-card">
                            //         <h3>صالة العائلات</h3>
                            //         <div className="fb-chips">
                            //             {view.locations.filter((l) => l.family).map((l, i) => (
                            //                 <span className={`fb-chip ${me && employeesInCell(l.family, employees).has(me.id) ? "is-me" : ""}`} key={i}>{l.family}</span>
                            //             ))}
                            //         </div>
                            //     </div>
                            //     <div className="fb-loc-card">
                            //         <h3>صالة الشباب</h3>
                            //         <div className="fb-chips">
                            //             {view.locations.filter((l) => l.youth).map((l, i) => (
                            //                 <span className={`fb-chip ${me && employeesInCell(l.youth, employees).has(me.id) ? "is-me" : ""}`} key={i}>{l.youth}</span>
                            //             ))}
                            //         </div>
                            //     </div>
                            // </div>
                            <HallDistributionCard
                                locations={view.locations}
                                employees={employees}
                                me={me}
                                isAdmin={isAdmin}
                                notify={notify}
                            />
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
