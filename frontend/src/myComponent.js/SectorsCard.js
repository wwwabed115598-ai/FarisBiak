import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Dialog } from "@mui/material";
import ThreeDRotationIcon from "@mui/icons-material/ThreeDRotation";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import CheckIcon from "@mui/icons-material/Check";
import CloseIcon from "@mui/icons-material/Close";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import TuneIcon from "@mui/icons-material/Tune";
import AddIcon from "@mui/icons-material/Add";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";

import { useApp } from "../context/AppContext";
import { api } from "../services/api";
import {
    HALL_LABEL,
    HALL_ORDER,
    compressTables,
    newCode,
    normalizePlan,
    onDutyIds,
    parseTables,
    sortTables,
    supportIdsFromShifts,
} from "../utils/sectors";
import "./SectorsCard.css";

const initial = (name = "") => name.trim().charAt(0);

/* ---------- نافذة إدارة القطاعات (أسماء وطاولات) ---------- */
function SectorsDialog({ open, sectors, onClose, onApply }) {
    const [rows, setRows] = useState([]);
    const [error, setError] = useState("");

    useEffect(() => {
        if (open) {
            setRows(sectors.map((s) => ({ code: s.code, hall: s.hall, name: s.name, tablesText: sortTables(s.tables).join(" ") })));
            setError("");
        }
    }, [open, sectors]);

    const setRow = (i, k, v) => setRows((r) => r.map((x, n) => (n === i ? { ...x, [k]: v } : x)));

    const apply = () => {
        if (!rows.length) return setError("أضف قطاعاً واحداً على الأقل");
        const seen = new Set();
        const out = [];
        for (const r of rows) {
            const name = r.name.trim();
            if (!name) return setError("اسم القطاع مطلوب");
            const tables = parseTables(r.tablesText);
            for (const t of tables) {
                if (seen.has(t)) return setError(`الطاولة ${t} موجودة في أكثر من قطاع`);
                seen.add(t);
            }
            out.push({ code: r.code || newCode(), hall: r.hall, name, tables });
        }
        onApply(out);
        onClose();
    };

    return (
        <Dialog open={open} onClose={onClose} fullWidth maxWidth="md" dir="rtl" PaperProps={{ className: "fb-dialog" }}>
            <h2 className="fb-dialog-title">إدارة القطاعات</h2>
            <div className="fb-dialog-body">
                <p className="fb-dialog-note">
                    لكل قطاع اسم وصالة وأرقام طاولات. افصل بين أرقام الطاولات بمسافة أو فاصلة، وكل طاولة تنتمي لقطاع واحد فقط.
                </p>

                <div className="fb-sd-list">
                    {rows.map((r, i) => (
                        <div className="fb-sd-row" key={r.code || `new-${i}`}>
                            <input className="fb-input" value={r.name} maxLength={40} onChange={(e) => setRow(i, "name", e.target.value)} aria-label="اسم القطاع" placeholder="اسم القطاع" />
                            <select className="fb-input" value={r.hall} onChange={(e) => setRow(i, "hall", e.target.value)} aria-label="الصالة">
                                {HALL_ORDER.map((h) => <option key={h} value={h}>{HALL_LABEL[h]}</option>)}
                            </select>
                            <input className="fb-input fb-sd-tables" value={r.tablesText} onChange={(e) => setRow(i, "tablesText", e.target.value)} aria-label="أرقام الطاولات" placeholder="مثال: 20 21 22 23" />
                            <button type="button" className="fb-icon-btn is-danger" onClick={() => setRows((x) => x.filter((_, n) => n !== i))} aria-label="حذف القطاع">
                                <DeleteOutlinedIcon />
                            </button>
                        </div>
                    ))}
                    <button type="button" className="fb-add-row" onClick={() => setRows((x) => [...x, { code: "", hall: "family", name: "", tablesText: "" }])}>
                        <AddIcon /> إضافة قطاع
                    </button>
                </div>

                {error && <p className="fb-form-error" role="alert">{error}</p>}
            </div>
            <div className="fb-dialog-actions">
                <button type="button" className="fb-btn fb-btn-primary" onClick={apply}>تطبيق</button>
                <button type="button" className="fb-btn fb-btn-ghost" onClick={onClose}>إلغاء</button>
            </div>
        </Dialog>
    );
}

/* ---------- البطاقة المقلوبة ---------- */
export default function SectorsCard({ plan, onPlanChange, scheduleDays, shifts, employees, meId, todayName }) {
    const { isAdmin, notify } = useApp();
    const [flipped, setFlipped] = useState(false);
    const [draft, setDraft] = useState(null);
    const [saving, setSaving] = useState(false);
    const [manage, setManage] = useState(false);

    const dayNames = useMemo(() => scheduleDays.map((d) => d.day.trim()), [scheduleDays]);
    const [dayName, setDayName] = useState(() => (dayNames.includes(todayName) ? todayName : dayNames[0] || ""));

    const editing = draft !== null;
    const view = draft || plan;

    /* ارتفاع الحاوية = ارتفاع الوجه الظاهر (الوجهان متراكبان لتدور البطاقة بسلاسة) */
    const frontRef = useRef(null);
    const backRef = useRef(null);
    const [height, setHeight] = useState(null);
    useLayoutEffect(() => {
        const el = flipped ? backRef.current : frontRef.current;
        if (!el) return undefined;
        const measure = () => setHeight(el.offsetHeight);
        measure();
        const ro = new ResizeObserver(measure);
        ro.observe(el);
        return () => ro.disconnect();
    }, [flipped]);

    const empById = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);
    const dayRow = scheduleDays.find((d) => d.day.trim() === dayName);
    const dayPlan = view.days.find((d) => d.day.trim() === dayName) || { assign: [], support: [] };
    const shiftCodes = useMemo(() => shifts.map((s) => s.code), [shifts]);
    const supportCodes = useMemo(() => shifts.filter((s) => s.support).map((s) => s.code), [shifts]);
    const onDuty = useMemo(() => onDutyIds(dayRow, employees, shiftCodes), [dayRow, employees, shiftCodes]);
    // موظفو ورديات «دعم وإسناد» (تحددها الإدارة من الجدول) يدخلون الدعم تلقائياً
    const autoIds = useMemo(() => [...supportIdsFromShifts(dayRow, employees, supportCodes)], [dayRow, employees, supportCodes]);

    const holderOf = (code) => {
        const a = dayPlan.assign.find((x) => x.sector === code);
        return a && a.employee ? a.employee : "";
    };
    const holders = new Set(dayPlan.assign.map((a) => a.employee).filter(Boolean));
    const usedIds = new Set([...holders, ...dayPlan.support]);

    /* ---------- تعديل المسودة ---------- */
    const mutateDay = (fn) =>
        setDraft((d) => {
            const days = [...d.days];
            let i = days.findIndex((x) => x.day.trim() === dayName);
            if (i < 0) {
                days.push({ day: dayName, assign: [], support: [] });
                i = days.length - 1;
            }
            const copy = { ...days[i], assign: [...days[i].assign], support: [...days[i].support] };
            fn(copy);
            days[i] = copy;
            return { ...d, days };
        });

    const setHolder = (code, empId) =>
        mutateDay((day) => {
            day.assign = day.assign.filter((a) => a.sector !== code);
            if (empId) {
                day.support = day.support.filter((id) => id !== empId);
                day.assign.push({ sector: code, employee: empId });
            }
        });

    const toggleSupport = (id) =>
        mutateDay((day) => {
            day.support = day.support.includes(id) ? day.support.filter((x) => x !== id) : [...day.support, id];
        });

    const prevName = dayNames[dayNames.indexOf(dayName) - 1];
    const copyFromPrev = () => {
        if (!prevName) return;
        setDraft((d) => {
            const prev = d.days.find((x) => x.day.trim() === prevName);
            if (!prev) return d;
            const days = d.days.map((x) => (x.day.trim() === dayName ? { ...x, assign: prev.assign.map((a) => ({ ...a })), support: [...prev.support] } : x));
            return { ...d, days };
        });
        notify(`تم نسخ توزيع ${prevName}`, "info");
    };

    const startEdit = () => setDraft(normalizePlan(plan, dayNames, employees));
    const cancelEdit = () => setDraft(null);

    const save = async () => {
        setSaving(true);
        try {
            const saved = await api.saveSectors({ sectors: draft.sectors, days: draft.days });
            onPlanChange(saved);
            setDraft(null);
            notify("تم حفظ توزيع القطاعات");
        } catch (e) {
            notify(e.message, "error");
        } finally {
            setSaving(false);
        }
    };

    /* ---------- ملخصات ---------- */
    const hallStats = HALL_ORDER.map((hall) => {
        const list = plan.sectors.filter((s) => s.hall === hall);
        return { hall, sectors: list.length, tables: list.reduce((n, s) => n + s.tables.length, 0) };
    });

    const manualSupport = dayPlan.support.filter((id) => empById.has(id));
    const autoSupport = autoIds.filter((id) => !holders.has(id) && !dayPlan.support.includes(id));

    const option = (e, current) => (
        <option key={e.id} value={e.id} disabled={usedIds.has(e.id) && e.id !== current}>
            {e.name}{usedIds.has(e.id) && e.id !== current ? " (معيّن)" : ""}
        </option>
    );

    return (
        <div className={`fb-flip ${flipped ? "is-flipped" : ""}`}>
            <div className="fb-flip-inner" style={height ? { height } : undefined}>
                {/* ================= الوجه الأمامي ================= */}
                <div
                    className="fb-flip-face fb-flip-front"
                    ref={frontRef}
                    role="button"
                    tabIndex={0}
                    aria-expanded={flipped}
                    aria-label="أماكن الدوام: اضغط لعرض قطاعات الصالات"
                    onClick={() => setFlipped(true)}
                    onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setFlipped(true);
                        }
                    }}
                >
                    <span className="fb-sc-ring" aria-hidden="true" />
                    <h3>أماكن الدوام</h3>
                    <p>قطاعات الصالات والمسؤول عن كل قطاع، يوماً بيوم.</p>

                    <div className="fb-sc-minis">
                        {hallStats.map((h) => (
                            <div className={`fb-sc-mini is-${h.hall}`} key={h.hall}>
                                <strong>{HALL_LABEL[h.hall]}</strong>
                                <span>{h.sectors} {h.sectors === 1 ? "قطاع" : h.sectors === 2 ? "قطاعان" : "قطاعات"} · {h.tables} طاولة</span>
                            </div>
                        ))}
                    </div>

                    <span className="fb-sc-cta">
                        <ThreeDRotationIcon /> اضغط لقلب البطاقة
                    </span>
                </div>

                {/* ================= الوجه الخلفي ================= */}
                <div className="fb-flip-face fb-flip-back" ref={backRef}>
                    <header className="fb-sc-head">
                        <div>
                            <h3>أماكن الدوام</h3>
                            <p>المسؤول عن كل قطاع حسب اليوم.</p>
                        </div>
                        <div className="fb-sc-head-actions">
                            {isAdmin && !editing && (
                                <button type="button" className="fb-btn fb-btn-ghost" onClick={startEdit}>
                                    <EditOutlinedIcon /> تعديل التوزيع
                                </button>
                            )}
                            <button type="button" className="fb-icon-btn" onClick={() => { setFlipped(false); }} disabled={editing} aria-label="إغلاق وقلب البطاقة">
                                <CloseIcon />
                            </button>
                        </div>
                    </header>

                    <div className="fb-sc-days" role="tablist" aria-label="اليوم">
                        {dayNames.map((n) => (
                            <button
                                type="button"
                                role="tab"
                                aria-selected={n === dayName}
                                key={n}
                                className={`${n === dayName ? "is-on" : ""} ${n === todayName ? "is-today" : ""}`}
                                onClick={() => setDayName(n)}
                            >
                                {n}
                            </button>
                        ))}
                    </div>

                    <div className="fb-sc-halls">
                        {HALL_ORDER.map((hall) => {
                            const list = view.sectors.filter((s) => s.hall === hall);
                            return (
                                <section className={`fb-sc-hall is-${hall}`} key={hall} aria-label={HALL_LABEL[hall]}>
                                    <h4>
                                        {HALL_LABEL[hall]}
                                        <span>{list.reduce((n, s) => n + s.tables.length, 0)} طاولة</span>
                                    </h4>

                                    <div className="fb-sc-sectors">
                                        {list.length === 0 && <p className="fb-sc-none">لا توجد قطاعات في هذه الصالة.</p>}
                                        {list.map((s) => {
                                            const holderId = holderOf(s.code);
                                            const emp = empById.get(holderId);
                                            const mine = Boolean(meId) && holderId === meId;
                                            return (
                                                <article className={`fb-sc-sector ${mine ? "is-mine" : ""}`} key={s.code}>
                                                    <header>
                                                        <strong>{s.name}</strong>
                                                        <span>{s.tables.length} طاولة</span>
                                                        {mine && <em>قطاعك</em>}
                                                    </header>

                                                    <div className="fb-sc-owner">
                                                        {editing ? (
                                                            <select className="fb-sc-select" value={holderId} onChange={(e) => setHolder(s.code, e.target.value)} aria-label={`مسؤول ${HALL_LABEL[hall]} ${s.name}`}>
                                                                <option value="">غير محدد</option>
                                                                <optgroup label="يداومون اليوم">
                                                                    {employees.filter((e) => onDuty.has(e.id)).map((e) => option(e, holderId))}
                                                                </optgroup>
                                                                <optgroup label="باقي الموظفين">
                                                                    {employees.filter((e) => !onDuty.has(e.id)).map((e) => option(e, holderId))}
                                                                </optgroup>
                                                            </select>
                                                        ) : emp ? (
                                                            <>
                                                                <i className="fb-sc-avatar" aria-hidden="true">{initial(emp.name)}</i>
                                                                <div>
                                                                    <small>المسؤول</small>
                                                                    <b>{emp.name}</b>
                                                                </div>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <i className="fb-sc-avatar is-empty" aria-hidden="true">؟</i>
                                                                <div>
                                                                    <small>المسؤول</small>
                                                                    <b className="is-muted">غير محدد</b>
                                                                </div>
                                                            </>
                                                        )}
                                                    </div>

                                                    <div className="fb-sc-tables" aria-label={`الطاولات: ${compressTables(s.tables)}`}>
                                                        {sortTables(s.tables).map((t) => <span key={t}>{t}</span>)}
                                                    </div>
                                                </article>
                                            );
                                        })}
                                    </div>
                                </section>
                            );
                        })}
                    </div>

                    {/* ---------- الدعم والإسناد ---------- */}
                    <section className="fb-sc-support" aria-label="الدعم والإسناد">
                        <h4>الدعم والإسناد</h4>
                        <p>موظفو الورديات المعلَّمة «دعم وإسناد» في الجدول يظهرون هنا تلقائياً، ويمكن للإدارة إضافة غيرهم.</p>

                        {editing ? (
                            <div className="fb-sc-chips">
                                {employees.filter((e) => !holders.has(e.id)).map((e) => (
                                    <button type="button" key={e.id} className={dayPlan.support.includes(e.id) ? "is-on" : ""} onClick={() => toggleSupport(e.id)} aria-pressed={dayPlan.support.includes(e.id)}>
                                        {e.name}
                                        {autoIds.includes(e.id) && <small>تلقائي</small>}
                                    </button>
                                ))}
                            </div>
                        ) : manualSupport.length + autoSupport.length === 0 ? (
                            <p className="fb-sc-none">لا يوجد دعم وإسناد مسجّل لهذا اليوم.</p>
                        ) : (
                            <div className="fb-sc-chips is-static">
                                {manualSupport.map((id) => <span key={id}>{empById.get(id).name}</span>)}
                                {autoSupport.filter((id) => empById.has(id)).map((id) => (
                                    <span key={id}>{empById.get(id).name}<small>تلقائي</small></span>
                                ))}
                            </div>
                        )}
                    </section>

                    {/* ---------- شريط التعديل ---------- */}
                    {editing && (
                        <div className="fb-sc-editbar" role="region" aria-label="تعديل التوزيع">
                            <button type="button" className="fb-btn fb-btn-primary" onClick={save} disabled={saving}>
                                <CheckIcon /> {saving ? "جارٍ الحفظ…" : "حفظ التوزيع"}
                            </button>
                            <button type="button" className="fb-btn fb-btn-ghost" onClick={cancelEdit} disabled={saving}>إلغاء</button>
                            <button type="button" className="fb-btn fb-btn-ghost" onClick={copyFromPrev} disabled={!prevName || saving}>
                                <ContentCopyIcon /> نسخ من {prevName || "اليوم السابق"}
                            </button>
                            <button type="button" className="fb-btn fb-btn-ghost" onClick={() => setManage(true)} disabled={saving}>
                                <TuneIcon /> إدارة القطاعات
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {editing && (
                <SectorsDialog
                    open={manage}
                    sectors={draft.sectors}
                    onClose={() => setManage(false)}
                    onApply={(sectors) => setDraft((d) => ({ ...d, sectors }))}
                />
            )}
        </div>
    );
}
