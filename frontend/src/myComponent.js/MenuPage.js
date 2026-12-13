import React, { useCallback, useEffect, useMemo, useState } from "react";
import SearchIcon from "@mui/icons-material/Search";
import AddIcon from "@mui/icons-material/Add";

import PageBanner from "./PageBanner";
import AccordionUsage from "./According";
import { ConfirmDialog, Field, FormDialog, PageState } from "./AdminUI";
import { useApp } from "../context/AppContext";
import "./MenuPage.css";

/*
  صفحة قائمة عامة (اسم + مكونات) مع بحث وإضافة وتعديل وحذف.
  تُستخدم للوجبات الغربية وللحلويات، والفرق في النصوص والـ API فقط.
*/
export default function MenuPage({ icon, title, description, api: crud, text }) {
    const { isAdmin, notify } = useApp();
    const [items, setItems] = useState([]);
    const [status, setStatus] = useState("loading");
    const [error, setError] = useState("");
    const [query, setQuery] = useState("");

    const [form, setForm] = useState(null);
    const [saving, setSaving] = useState(false);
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

    const openNew = () => { setFormError(""); setForm({ title: "", description: "" }); };
    const openEdit = (m) => { setFormError(""); setForm({ id: m.id, title: m.title, description: m.description }); };

    const submit = async () => {
        setSaving(true);
        setFormError("");
        const { id, ...payload } = form;
        try {
            if (id) await crud.update(id, payload);
            else await crud.create(payload);
            setForm(null);
            notify(id ? text.updated : text.created);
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
                saving={saving}
                error={formError}
                onClose={() => setForm(null)}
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
