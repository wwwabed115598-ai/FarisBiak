import React, { useCallback, useEffect, useMemo, useState } from "react";
import SearchIcon from "@mui/icons-material/Search";
import AddIcon from "@mui/icons-material/Add";
import AddPhotoAlternateOutlinedIcon from "@mui/icons-material/AddPhotoAlternateOutlined";

import PageBanner from "./PageBanner";
import AccordionUsage from "./According";
import { ConfirmDialog, Field, FormDialog, PageState } from "./AdminUI";
import { useApp } from "../context/AppContext";
import { api, imageUrl } from "../services/api";
import { compressImage } from "../utils/image";
import "./MenuPage.css";
import "./MenuImages.css";

/*
  صفحة قائمة عامة (اسم + مكونات + صورة اختيارية) مع بحث وإضافة وتعديل وحذف.
  تُستخدم للوجبات الغربية وللحلويات، والفرق في النصوص والـ API فقط.
*/
export default function MenuPage({ icon, title, description, api: crud, text }) {
    const { isAdmin, notify } = useApp();
    const [items, setItems] = useState([]);
    const [status, setStatus] = useState("loading");
    const [error, setError] = useState("");
    const [query, setQuery] = useState("");

    // form: { id?, title, description, imageId (المحفوظة), newImage: { blob, url } | null, removeImage }
    const [form, setForm] = useState(null);
    const [saving, setSaving] = useState(false);
    const [preparing, setPreparing] = useState(false);
    const [formError, setFormError] = useState("");
    const [toDelete, setToDelete] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const load = useCallback(async (spinner = true) => {
        if (spinner) setStatus("loading");
        try {
            setItems(await crud.list());
            setStatus("ready");
        } catch (e) {
            setError(e.message);
            setStatus("error");
        }
    }, [crud]);

    useEffect(() => { load(); }, [load]);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return items;
        return items.filter((m) => m.title.toLowerCase().includes(q) || m.description.toLowerCase().includes(q));
    }, [items, query]);

    /* نحرّر رابط المعاينة المؤقت عند تغيير الصورة أو إغلاق النموذج */
    const releasePreview = (f) => {
        if (f && f.newImage) URL.revokeObjectURL(f.newImage.url);
    };
    const closeForm = () => {
        releasePreview(form);
        setForm(null);
    };

    const openNew = () => {
        setFormError("");
        setForm({ title: "", description: "", imageId: "", newImage: null, removeImage: false });
    };
    const openEdit = (m) => {
        setFormError("");
        setForm({ id: m.id, title: m.title, description: m.description, imageId: m.imageId || "", newImage: null, removeImage: false });
    };

    const pickImage = async (e) => {
        const file = e.target.files && e.target.files[0];
        e.target.value = ""; // يسمح باختيار الملف نفسه مرة أخرى
        if (!file) return;
        setFormError("");
        setPreparing(true);
        try {
            const blob = await compressImage(file);
            const url = URL.createObjectURL(blob);
            setForm((f) => {
                releasePreview(f);
                return { ...f, newImage: { blob, url }, removeImage: false };
            });
        } catch (err) {
            setFormError(err.message);
        } finally {
            setPreparing(false);
        }
    };

    const removeImage = () =>
        setForm((f) => {
            releasePreview(f);
            return { ...f, newImage: null, removeImage: true };
        });

    const submit = async () => {
        setSaving(true);
        setFormError("");
        const { id } = form;
        let uploadedId = "";
        try {
            // 1) نرفع الصورة الجديدة أولاً إن وُجدت
            let imageId = form.removeImage ? "" : form.imageId;
            if (form.newImage) {
                const r = await api.uploadImage(form.newImage.blob);
                uploadedId = r.id;
                imageId = r.id;
            }
            // 2) ثم نحفظ الوجبة مع معرّف الصورة
            const payload = { title: form.title, description: form.description, imageId };
            if (id) await crud.update(id, payload);
            else await crud.create(payload);

            closeForm();
            notify(id ? text.updated : text.created);
            load(false);
        } catch (e) {
            // فشل الحفظ بعد رفع الصورة: لا نترك صورة يتيمة في القاعدة
            if (uploadedId) api.deleteImage(uploadedId).catch(() => {});
            setFormError(e.message);
        } finally {
            setSaving(false);
        }
    };

    const confirmDelete = async () => {
        setDeleting(true);
        try {
            await crud.remove(toDelete.id);
            setToDelete(null);
            notify(text.deleted);
            load(false);
        } catch (e) {
            notify(e.message, "error");
        } finally {
            setDeleting(false);
        }
    };

    const previewSrc = form && (form.newImage ? form.newImage.url : !form.removeImage && form.imageId ? imageUrl(form.imageId) : "");

    return (
        <div className="fb-menu" dir="rtl">
            <PageBanner icon={icon} title={title} description={description}>
                {isAdmin && (
                    <button type="button" className="fb-btn fb-btn-primary" onClick={openNew}>
                        <AddIcon /> {text.addButton}
                    </button>
                )}
            </PageBanner>

            <PageState status={status} error={error} onRetry={load}>
                <div className="fb-search">
                    <SearchIcon />
                    <input
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={text.searchPlaceholder}
                        aria-label="بحث"
                    />
                    <span className="fb-search-count">{filtered.length} {text.noun}</span>
                </div>

                {filtered.length === 0 ? (
                    <div className="fb-state">
                        <p>{query ? "لا توجد نتيجة تطابق بحثك." : text.empty}</p>
                        {isAdmin && !query && (
                            <button type="button" className="fb-btn fb-btn-primary" onClick={openNew}>
                                <AddIcon /> {text.addFirst}
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="fb-meal-list">
                        {filtered.map((m) => (
                            <AccordionUsage
                                key={m.id}
                                title={m.title}
                                description={m.description}
                                imageUrl={m.imageId ? imageUrl(m.imageId) : undefined}
                                onEdit={isAdmin ? () => openEdit(m) : undefined}
                                onDelete={isAdmin ? () => setToDelete(m) : undefined}
                            />
                        ))}
                    </div>
                )}
            </PageState>

            <FormDialog
                open={Boolean(form)}
                title={form && form.id ? text.editTitle : text.newTitle}
                submitLabel={form && form.id ? "حفظ التعديل" : text.addButton}
                saving={saving || preparing}
                error={formError}
                onClose={closeForm}
                onSubmit={submit}
            >
                {form && (
                    <>
                        <Field label={text.nameLabel}>
                            <input className="fb-input" value={form.title} maxLength={80} onChange={(e) => setForm({ ...form, title: e.target.value })} autoFocus />
                        </Field>
                        <Field label="المكونات والوصف">
                            <textarea className="fb-input" rows={5} value={form.description} maxLength={1000} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                        </Field>

                        <div className="fb-img-picker">
                            <span className="fb-fd-label" style={{ fontSize: 13, fontWeight: 700 }}>الصورة (اختيارية)</span>

                            {previewSrc ? (
                                <div className="fb-img-preview">
                                    <img src={previewSrc} alt="معاينة الصورة" crossOrigin={form.newImage ? undefined : "anonymous"} />
                                    <div className="fb-img-actions">
                                        <label className="fb-btn fb-btn-ghost" style={{ cursor: "pointer" }}>
                                            <AddPhotoAlternateOutlinedIcon /> تغيير الصورة
                                            <input type="file" accept="image/*" onChange={pickImage} hidden />
                                        </label>
                                        <button type="button" className="fb-btn fb-btn-ghost" onClick={removeImage}>إزالة الصورة</button>
                                    </div>
                                </div>
                            ) : (
                                <label className="fb-img-drop">
                                    <AddPhotoAlternateOutlinedIcon />
                                    <span>{preparing ? "جارٍ تجهيز الصورة…" : "اختر صورة من جهازك"}</span>
                                    <small>تُصغَّر الصورة تلقائياً قبل الرفع</small>
                                    <input type="file" accept="image/*" onChange={pickImage} />
                                </label>
                            )}
                            {preparing && previewSrc && <span className="fb-img-busy">جارٍ تجهيز الصورة…</span>}
                        </div>
                    </>
                )}
            </FormDialog>

            <ConfirmDialog
                open={Boolean(toDelete)}
                title={text.deleteTitle}
                message={toDelete ? `سيتم حذف «${toDelete.title}» نهائياً.` : ""}
                busy={deleting}
                onConfirm={confirmDelete}
                onClose={() => setToDelete(null)}
            />
        </div>
    );
}
