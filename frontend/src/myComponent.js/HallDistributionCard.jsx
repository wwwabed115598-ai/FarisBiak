
import React, { useEffect, useState } from "react";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { api } from "../services/api";
import "./HallDistributionCard.css";
import { employeesInCell } from "../utils/schedule";
const today = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const dayName = (date) => {
    if (!date) return "";
    return ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"][
        new Date(`${date}T12:00:00`).getDay()
    ];
};

const emptySchedule = (date) => ({
    date,
    day: dayName(date),
    youthHall: { sectors: [], assignment: "" },
    familyHall: { sectors: [], assignment: "" },
});

const HallDistributionCard = ({ locations = [], employees = [], me, isAdmin, notify }) => {
    const [flipped, setFlipped] = useState(false);
    const [date, setDate] = useState(today());
    const [schedule, setSchedule] = useState(null);
    const [draft, setDraft] = useState(null);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    const editing = draft !== null;
    const current = draft || schedule;

    const loadSchedule = async (selectedDate = date) => {
        setLoading(true);
        try {
            const result = await api.getHallDistribution(selectedDate);
            setSchedule(result || emptySchedule(selectedDate));
            setDraft(null);
        } catch (error) {
            notify(error.message, "error");
            setSchedule(emptySchedule(selectedDate));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (flipped) loadSchedule(date);
        // تحميل الجدول عند فتح البطاقة فقط
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [flipped]);

    const changeDate = async (value) => {
        setDate(value);
        if (editing) {
            setDraft((old) => ({ ...old, date: value, day: dayName(value) }));
        } else {
            await loadSchedule(value);
        }
    };

    const startEdit = () => {
        setDraft(JSON.parse(JSON.stringify(schedule || emptySchedule(date))));
    };

    const updateHall = (hall, key, value) => {
        setDraft((old) => ({
            ...old,
            [hall]: { ...old[hall], [key]: value },
        }));
    };

    const updateSector = (hall, index, key, value) => {
        setDraft((old) => ({
            ...old,
            [hall]: {
                ...old[hall],
                sectors: old[hall].sectors.map((sector, i) =>
                    i === index ? { ...sector, [key]: value } : sector
                ),
            },
        }));
    };

    const addSector = (hall) => {
        setDraft((old) => ({
            ...old,
            [hall]: {
                ...old[hall],
                sectors: [
                    ...old[hall].sectors,
                    { employee: "", cutter: "", tables: "" },
                ],
            },
        }));
    };

    const removeSector = (hall, index) => {
        setDraft((old) => ({
            ...old,
            [hall]: {
                ...old[hall],
                sectors: old[hall].sectors.filter((_, i) => i !== index),
            },
        }));
    };

    const save = async () => {
        if (!draft.date) {
            notify("يرجى تحديد التاريخ", "error");
            return;
        }

        setSaving(true);
        try {
            const payload = {
                ...draft,
                day: dayName(draft.date),
            };

            const saved = await api.saveHallDistribution(payload);
            setSchedule(saved);
            setDate(saved.date);
            setDraft(null);
            notify("تم حفظ توزيع القطاعات بنجاح");
        } catch (error) {
            notify(error.message, "error");
        } finally {
            setSaving(false);
        }
    };

    const renderHall = (title, hallKey) => {
        const hall = current?.[hallKey] || { sectors: [], assignment: "" };

        return (
            <section className="fb-hd-hall" key={hallKey}>
                <div className="fb-hd-hall-title">
                    <span>{title}</span>
                    <small>{hall.sectors.length} قطاعات</small>
                </div>

                {hall.sectors.length === 0 && !editing && (
                    <p className="fb-hd-empty">لا توجد قطاعات مسجلة لهذا المكان.</p>
                )}

                <div className="fb-hd-sector-list">
                    {hall.sectors.map((sector, index) => (
                        <div className="fb-hd-sector" key={index}>
                            <div className="fb-hd-sector-number">{index + 1}</div>

                            <div className="fb-hd-sector-info">
                                {editing ? (
                                    <>
                                        <label>
                                            اسم الموظف
                                            <input
                                                value={sector.employee || ""}
                                                onChange={(e) => updateSector(hallKey, index, "employee", e.target.value)}
                                                placeholder="اسم الموظف"
                                            />
                                        </label>
                                        <label>
                                            رقم القاطع
                                            <input
                                                value={sector.cutter || ""}
                                                onChange={(e) => updateSector(hallKey, index, "cutter", e.target.value)}
                                                placeholder="رقم القاطع"
                                            />
                                        </label>
                                        <label className="fb-hd-tables-field">
                                            أرقام الطاولات
                                            <input
                                                value={sector.tables || ""}
                                                onChange={(e) => updateSector(hallKey, index, "tables", e.target.value)}
                                                placeholder="مثال: 1، 2، 3، 4"
                                            />
                                        </label>
                                    </>
                                ) : (
                                    <>
                                        <strong>{sector.employee || "موظف غير محدد"}</strong>
                                        <div className="fb-hd-sector-meta">
                                            <span>القاطع: {sector.cutter || "—"}</span>
                                            <span>الطاولات: {sector.tables || "—"}</span>
                                        </div>
                                    </>
                                )}
                            </div>

                            {editing && (
                                <button
                                    type="button"
                                    className="fb-hd-delete"
                                    onClick={() => removeSector(hallKey, index)}
                                    aria-label="حذف القطاع"
                                >
                                    <DeleteIcon />
                                </button>
                            )}
                        </div>
                    ))}
                </div>

                {editing && (
                    <button
                        type="button"
                        className="fb-hd-add"
                        onClick={() => addSector(hallKey)}
                    >
                        <AddIcon /> إضافة قطاع
                    </button>
                )}

                <div className="fb-hd-assignment">
                    <strong>التكليف</strong>
                    {editing ? (
                        <textarea
                            value={hall.assignment || ""}
                            onChange={(e) => updateHall(hallKey, "assignment", e.target.value)}
                            placeholder="أسماء الموظفين المكلفين..."
                            rows={2}
                        />
                    ) : (
                        <p>{hall.assignment || "لا يوجد تكليف مسجل."}</p>
                    )}
                </div>
            </section>
        );
    };

    return (
        <div className={`fb-hd-flip ${flipped ? "is-flipped" : ""}`}>
            <div className="fb-hd-inner">

                {/* الوجه الأمامي: تصميم أماكن الدوام الحالي */}
                <div className="fb-hd-front">
                    <div className="fb-locations">
                        <div className="fb-loc-card">
                            <h3>صالة العائلات</h3>
                            <div className="fb-chips">
                                {locations.filter((l) => l.family).map((l, i) => (
                                    <span
                                        className={`fb-chip ${me && employeesInCell(l.family, employees).has(me.id) ? "is-me" : ""}`}
                                        key={i}
                                    >
                                        {l.family}
                                    </span>
                                ))}
                            </div>
                        </div>

                        <div className="fb-loc-card">
                            <h3>صالة الشباب</h3>
                            <div className="fb-chips">
                                {locations.filter((l) => l.youth).map((l, i) => (
                                    <span className="fb-chip" key={i}>{l.youth}</span>
                                ))}
                            </div>
                        </div>
                    </div>

                    <button
                        type="button"
                        className="fb-hd-open"
                        onClick={() => setFlipped(true)}
                    >
                        <span>عرض توزيع قطاعات الصالة</span>
                        <span>اضغط لعرض التفاصيل ←</span>
                    </button>
                </div>

                {/* الوجه الخلفي: جدول توزيع القطاعات */}
                <div className="fb-hd-back">
                    <div className="fb-hd-header">
                        <div>
                            <span className="fb-hd-eyebrow">FARIS BAIK</span>
                            <h3>جدول توزيع قطاعات الصالة</h3>
                            <p>توزيع الموظفين والقواطع والطاولات</p>
                        </div>

                        <button
                            type="button"
                            className="fb-hd-back-btn"
                            onClick={() => {
                                setFlipped(false);
                                setDraft(null);
                            }}
                        >
                            <ArrowBackIcon /> رجوع
                        </button>
                    </div>

                    <div className="fb-hd-toolbar">
                        <label>
                            تاريخ التوزيع
                            <input
                                type="date"
                                value={editing ? draft.date : date}
                                onChange={(e) => changeDate(e.target.value)}
                            />
                        </label>

                        <strong>{dayName(editing ? draft.date : date)}</strong>

                        {isAdmin && !editing && (
                            <button type="button" className="fb-hd-edit" onClick={startEdit}>
                                <EditOutlinedIcon /> تعديل التوزيع
                            </button>
                        )}
                    </div>

                    {loading ? (
                        <div className="fb-hd-message">جارٍ تحميل التوزيع...</div>
                    ) : current ? (
                        <>
                            <div className="fb-hd-halls">
                                {renderHall("صالة الشباب", "youthHall")}
                                {renderHall("صالة العائلات", "familyHall")}
                            </div>

                            {editing && (
                                <div className="fb-hd-actions">
                                    <button type="button" onClick={save} disabled={saving}>
                                        <SaveOutlinedIcon />
                                        {saving ? "جارٍ الحفظ..." : "حفظ التوزيع"}
                                    </button>
                                    <button
                                        type="button"
                                        className="fb-hd-cancel"
                                        onClick={() => setDraft(null)}
                                        disabled={saving}
                                    >
                                        إلغاء
                                    </button>
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="fb-hd-message">لا يوجد توزيع مسجل لهذا التاريخ.</div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default HallDistributionCard;
