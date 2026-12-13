import React, { useEffect, useState } from "react";
import { Dialog } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import { api } from "../services/api";
import { useApp } from "../context/AppContext";

const splitAliases = (t) => t.split(/[,،\n]/).map((s) => s.trim()).filter(Boolean);

/* إدارة قائمة الموظفين وأسمائهم المختصرة كما تظهر في الجدول (لتعمل ميزة «جدولي») */
export default function EmployeesDialog({ open, employees, onClose, onSaved }) {
    const { notify } = useApp();
    const [rows, setRows] = useState([]);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (open) {
            setRows(employees.map((e) => ({ id: e.id, name: e.name, aliases: (e.aliases || []).join("، ") })));
            setError("");
        }
    }, [open, employees]);

    const setRow = (i, k, v) => setRows((r) => r.map((x, n) => (n === i ? { ...x, [k]: v } : x)));

    const save = async () => {
        setSaving(true);
        setError("");
        try {
            const saved = await api.saveEmployees(
                rows.map((r) => ({ id: r.id, name: r.name, aliases: splitAliases(r.aliases) }))
            );
            notify("تم حفظ قائمة الموظفين");
            onSaved(saved);
            onClose();
        } catch (e) {
            setError(e.message);
        } finally {
            setSaving(false);
        }
    };

    return (
        <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="md" dir="rtl" PaperProps={{ className: "fb-dialog" }}>
            <h2 className="fb-dialog-title">الموظفون</h2>
            <div className="fb-dialog-body">
                <p className="fb-dialog-note">
                    اكتب الاسم الكامل لكل موظف، ثم الأسماء المختصرة التي يظهر بها في جدول الدوام (مفصولة بفاصلة)، مثل: إبراهيم، الشوربجي.
                    بهذه القائمة يعرف الموقع ورديات كل موظف في «جدولي».
                </p>

                <div className="fb-emp-list">
                    <div className="fb-emp-head">
                        <span>الاسم الكامل</span>
                        <span>أسماء مختصرة في الجدول</span>
                        <span />
                    </div>
                    {rows.map((r, i) => (
                        <div className="fb-emp-row" key={r.id || `new-${i}`}>
                            <input className="fb-input" value={r.name} maxLength={60} onChange={(e) => setRow(i, "name", e.target.value)} aria-label="الاسم الكامل" />
                            <input className="fb-input" value={r.aliases} onChange={(e) => setRow(i, "aliases", e.target.value)} aria-label="أسماء مختصرة" placeholder="اختياري" />
                            <button type="button" className="fb-icon-btn is-danger" onClick={() => setRows((x) => x.filter((_, n) => n !== i))} aria-label="حذف الموظف">
                                <DeleteOutlinedIcon />
                            </button>
                        </div>
                    ))}
                    <button type="button" className="fb-add-row" onClick={() => setRows((x) => [...x, { name: "", aliases: "" }])}>
                        <AddIcon /> إضافة موظف
                    </button>
                </div>

                {error && <p className="fb-form-error" role="alert">{error}</p>}
            </div>
            <div className="fb-dialog-actions">
                <button type="button" className="fb-btn fb-btn-primary" onClick={save} disabled={saving}>
                    {saving ? "جارٍ الحفظ…" : "حفظ القائمة"}
                </button>
                <button type="button" className="fb-btn fb-btn-ghost" onClick={onClose} disabled={saving}>إلغاء</button>
            </div>
        </Dialog>
    );
}
