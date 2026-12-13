import React, { useCallback, useEffect, useState } from "react";
import CampaignIcon from "@mui/icons-material/Campaign";
import NotificationsActiveIcon from "@mui/icons-material/NotificationsActive";
import EventIcon from "@mui/icons-material/Event";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import CoffeeIcon from "@mui/icons-material/Coffee";
import AddIcon from "@mui/icons-material/Add";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlined";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";

import PageBanner from "./PageBanner";
import { ConfirmDialog, Field, FormDialog, PageState } from "./AdminUI";
import { useApp } from "../context/AppContext";
import { api } from "../services/api";
import { announcementText, shareWhatsApp } from "../utils/share";
import "./Announcements.css";

const ICONS = {
    campaign: { label: "إعلان", Icon: CampaignIcon },
    coffee: { label: "مشروبات", Icon: CoffeeIcon },
    event: { label: "موعد", Icon: EventIcon },
    notifications: { label: "تنبيه", Icon: NotificationsActiveIcon },
    info: { label: "معلومة", Icon: InfoOutlinedIcon },
};
const TYPES = ["عام", "مهم", "تنبيه"];
const TYPE_CLASS = { "عام": "general", "مهم": "important", "تنبيه": "alert" };

const pad = (n) => String(n).padStart(2, "0");
const todayISO = () => {
    const d = new Date();
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const emptyForm = () => ({ title: "", description: "", type: "عام", icon: "campaign", date: todayISO() });

function dateParts(iso) {
    const [y, m, d] = iso.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    return {
        day: d,
        month: date.toLocaleDateString("ar-u-nu-latn", { month: "long" }),
        year: y,
    };
}

export default function Announcements() {
    const { isAdmin, notify } = useApp();
    const [items, setItems] = useState([]);
    const [status, setStatus] = useState("loading");
    const [error, setError] = useState("");

    const [form, setForm] = useState(null); // { id?, ...fields }
    const [saving, setSaving] = useState(false);
    const [formError, setFormError] = useState("");
    const [toDelete, setToDelete] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const load = useCallback(async (spinner = true) => {
        if (spinner) setStatus("loading");
        try {
            setItems(await api.getAnnouncements());
            setStatus("ready");
        } catch (e) {
            setError(e.message);
            setStatus("error");
        }
    }, []);

    useEffect(() => { load(); }, [load]);

    const openNew = () => { setFormError(""); setForm(emptyForm()); };
    const openEdit = (a) => {
        setFormError("");
        setForm({ id: a.id, title: a.title, description: a.description, type: a.type, icon: a.icon, date: a.date });
    };
    const setField = (k, v) => setForm((f) => ({ ...f, [k]: v }));

    const submit = async () => {
        setSaving(true);
        setFormError("");
        const { id, ...payload } = form;
        try {
            if (id) await api.updateAnnouncement(id, payload);
            else await api.createAnnouncement(payload);
            setForm(null);
            notify(id ? "تم تعديل الإعلان" : "تم نشر الإعلان");
            load(false);
        } catch (e) {
            setFormError(e.message);
        } finally {
            setSaving(false);
        }
    };

    const confirmDelete = async () => {
        setDeleting(true);
        try {
            await api.deleteAnnouncement(toDelete.id);
            setToDelete(null);
            notify("تم حذف الإعلان");
            load(false);
        } catch (e) {
            notify(e.message, "error");
        } finally {
            setDeleting(false);
        }
    };

    return (
        <div className="fb-news" dir="rtl">
            <PageBanner
                icon={<CampaignIcon />}
                title="الإعلانات والتنبيهات"
                description="كل ما يخص فريق العمل من قرارات وتنبيهات، الأحدث أولاً."
            >
                {isAdmin && (
                    <button type="button" className="fb-btn fb-btn-primary" onClick={openNew}>
                        <AddIcon /> إعلان جديد
                    </button>
                )}
            </PageBanner>

            <PageState status={status} error={error} onRetry={load}>
                {items.length === 0 ? (
                    <div className="fb-state">
                        <p>لا توجد إعلانات حالياً.</p>
                        {isAdmin && (
                            <button type="button" className="fb-btn fb-btn-primary" onClick={openNew}>
                                <AddIcon /> انشر أول إعلان
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="fb-tickets">
                        {items.map((a) => {
                            const { Icon } = ICONS[a.icon] || ICONS.campaign;
                            const { day, month, year } = dateParts(a.date);
                            return (
                                <article className={`fb-ticket is-${TYPE_CLASS[a.type] || "general"}`} key={a.id}>
                                    <div className="fb-ticket-stub">
                                        <span className="fb-stub-day">{day}</span>
                                        <span className="fb-stub-month">{month}</span>
                                        <span className="fb-stub-year">{year}</span>
                                    </div>

                                    <div className="fb-ticket-body">
                                        <div className="fb-ticket-top">
                                            <span className="fb-ticket-icon"><Icon /></span>
                                            <h3>{a.title}</h3>
                                            <span className="fb-tag">{a.type}</span>
                                        </div>

                                        <p className="fb-ticket-text">{a.description}</p>

                                        <div className="fb-ticket-actions">
                                            <button type="button" className="fb-btn fb-btn-ghost fb-share" onClick={() => shareWhatsApp(announcementText(a))}>
                                                <WhatsAppIcon /> مشاركة
                                            </button>
                                            {isAdmin && (
                                                <>
                                                    <button type="button" className="fb-icon-btn" onClick={() => openEdit(a)} aria-label="تعديل الإعلان">
                                                        <EditOutlinedIcon />
                                                    </button>
                                                    <button type="button" className="fb-icon-btn is-danger" onClick={() => setToDelete(a)} aria-label="حذف الإعلان">
                                                        <DeleteOutlineIcon />
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </PageState>

            <FormDialog
                open={Boolean(form)}
                title={form && form.id ? "تعديل الإعلان" : "إعلان جديد"}
                submitLabel={form && form.id ? "حفظ التعديل" : "نشر الإعلان"}
                saving={saving}
                error={formError}
                onClose={() => setForm(null)}
                onSubmit={submit}
            >
                {form && (
                    <>
                        <Field label="عنوان الإعلان">
                            <input className="fb-input" value={form.title} maxLength={120} onChange={(e) => setField("title", e.target.value)} autoFocus />
                        </Field>
                        <Field label="نص الإعلان" hint="كل سطر جديد يظهر في سطر مستقل.">
                            <textarea className="fb-input" rows={5} value={form.description} maxLength={2000} onChange={(e) => setField("description", e.target.value)} />
                        </Field>
                        <div className="fb-form-row">
                            <Field label="نوع الإعلان">
                                <select className="fb-input" value={form.type} onChange={(e) => setField("type", e.target.value)}>
                                    {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                                </select>
                            </Field>
                            <Field label="الأيقونة">
                                <select className="fb-input" value={form.icon} onChange={(e) => setField("icon", e.target.value)}>
                                    {Object.entries(ICONS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                                </select>
                            </Field>
                        </div>
                        <Field label="التاريخ">
                            <input className="fb-input" type="date" value={form.date} onChange={(e) => setField("date", e.target.value)} />
                        </Field>
                    </>
                )}
            </FormDialog>

            <ConfirmDialog
                open={Boolean(toDelete)}
                title="حذف الإعلان؟"
                message={toDelete ? `سيُحذف إعلان «${toDelete.title}» نهائياً ولن يراه الموظفون.` : ""}
                busy={deleting}
                onConfirm={confirmDelete}
                onClose={() => setToDelete(null)}
            />
        </div>
    );
}
