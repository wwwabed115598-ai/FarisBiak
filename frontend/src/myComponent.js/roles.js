import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import GavelIcon from "@mui/icons-material/Gavel";
import SearchIcon from "@mui/icons-material/Search";
import CloseIcon from "@mui/icons-material/Close";
import AddIcon from "@mui/icons-material/Add";
import PrintOutlinedIcon from "@mui/icons-material/PrintOutlined";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import UnfoldMoreIcon from "@mui/icons-material/UnfoldMore";
import UnfoldLessIcon from "@mui/icons-material/UnfoldLess";
import ListAltIcon from "@mui/icons-material/ListAlt";

import PageBanner from "./PageBanner";
import { ConfirmDialog, Field, FormDialog, PageState } from "./AdminUI";
import { useApp } from "../context/AppContext";
import { api } from "../services/api";
import "./roles.css";

/* ---------- بحث عربي متسامح: يتجاهل التشكيل ويوحّد الألف والياء والتاء المربوطة ---------- */
const DIACRITICS = /[\u064B-\u0652\u0640]/;
const normChar = (c) => {
    if (DIACRITICS.test(c)) return "";
    if ("أإآٱ".includes(c)) return "ا";
    if (c === "ى") return "ي";
    if (c === "ة") return "ه";
    return c.toLowerCase();
};

function normalizeWithMap(text) {
    let norm = "";
    const map = []; // موضع كل حرف مُطبَّع في النص الأصلي
    for (let i = 0; i < text.length; i++) {
        const n = normChar(text[i]);
        if (n) {
            norm += n;
            map.push(i);
        }
    }
    return { norm, map };
}

const normalizeQuery = (q) => normalizeWithMap(q.trim()).norm;

function findRanges(text, nq) {
    if (!nq) return [];
    const { norm, map } = normalizeWithMap(text);
    const ranges = [];
    let from = 0;
    for (;;) {
        const at = norm.indexOf(nq, from);
        if (at === -1) break;
        ranges.push([map[at], map[at + nq.length - 1] + 1]);
        from = at + nq.length;
    }
    return ranges;
}

function Highlight({ text, nq }) {
    const ranges = findRanges(text, nq);
    if (!ranges.length) return text;
    const parts = [];
    let last = 0;
    ranges.forEach(([s, e], i) => {
        if (s > last) parts.push(text.slice(last, s));
        parts.push(<mark key={i}>{text.slice(s, e)}</mark>);
        last = e;
    });
    if (last < text.length) parts.push(text.slice(last));
    return <>{parts}</>;
}

/* عنصر مثل «الوقوف داخل الصالة: يجب...» يُعرض كعنوان فرعي بارز */
const NOT_LEAD_END = /(مثل|منها|وهي|كالتالي|التالي)$/;
function splitLead(text) {
    const m = text.match(/^([^:：]{2,48}?)\s*[:：]\s+(.+)$/s);
    if (!m) return null;
    const lead = m[1].trim();
    if (lead.split(/\s+/).length > 5 || NOT_LEAD_END.test(lead)) return null;
    return { lead, rest: m[2] };
}

const emptyForm = { title: "", itemsText: "" };

export default function Roles() {
    const { isAdmin, notify } = useApp();
    const [sections, setSections] = useState([]);
    const [status, setStatus] = useState("loading");
    const [error, setError] = useState("");

    const [query, setQuery] = useState("");
    const [openIds, setOpenIds] = useState(() => new Set());
    const [activeId, setActiveId] = useState(null);
    const [indexOpen, setIndexOpen] = useState(false);

    const [form, setForm] = useState(null);
    const [saving, setSaving] = useState(false);
    const [formError, setFormError] = useState("");
    const [toDelete, setToDelete] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const firstLoad = useRef(true);

    const load = useCallback(async (spinner = true) => {
        if (spinner) setStatus("loading");
        try {
            const data = await api.getInstructions();
            setSections(data);
            setStatus("ready");
            if (firstLoad.current && data.length) {
                firstLoad.current = false;
                setOpenIds(new Set([data[0].id]));
            }
        } catch (e) {
            setError(e.message);
            setStatus("error");
        }
    }, []);

    useEffect(() => { load(); }, [load]);

    const nq = normalizeQuery(query);
    const searching = nq.length > 0;

    /* نتائج البحث: إن طابق العنوان نُظهر كل نقاط البند، وإلا نُظهر النقاط المطابقة فقط */
    const view = useMemo(() => {
        const withNumber = sections.map((s, i) => ({ ...s, number: i + 1 }));
        if (!searching) return withNumber.map((s) => ({ ...s, shown: s.items }));
        return withNumber
            .map((s) => {
                const titleHit = findRanges(s.title, nq).length > 0;
                const shown = titleHit ? s.items : s.items.filter((t) => findRanges(t, nq).length > 0);
                return { ...s, shown, titleHit };
            })
            .filter((s) => s.titleHit || s.shown.length > 0);
    }, [sections, nq, searching]);

    const totalItems = useMemo(() => sections.reduce((n, s) => n + s.items.length, 0), [sections]);
    const matchCount = useMemo(() => view.reduce((n, s) => n + s.shown.length, 0), [view]);

    /* تمييز البند الظاهر حالياً في الفهرس */
    useEffect(() => {
        if (status !== "ready" || !view.length) return undefined;
        const obs = new IntersectionObserver(
            (entries) => {
                const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
                if (visible.length) setActiveId(visible[0].target.dataset.id);
            },
            { rootMargin: "-120px 0px -60% 0px" }
        );
        document.querySelectorAll(".fb-rule[data-id]").forEach((el) => obs.observe(el));
        return () => obs.disconnect();
    }, [view, status]);

    const isOpen = (id) => searching || openIds.has(id);
    const toggle = (id) =>
        setOpenIds((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    const expandAll = () => setOpenIds(new Set(sections.map((s) => s.id)));
    const collapseAll = () => setOpenIds(new Set());
    const allOpen = openIds.size === sections.length && sections.length > 0;

    const jumpTo = (id) => {
        setOpenIds((prev) => new Set(prev).add(id));
        setIndexOpen(false);
        // ننتظر لحظة حتى يُرسم البند مفتوحاً ثم نمرّر إليه
        requestAnimationFrame(() => {
            const el = document.querySelector(`.fb-rule[data-id="${id}"]`);
            if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
        });
    };

    const printPage = () => {
        const prev = document.title;
        document.title = "ضوابط وقواعد العمل - مطعم فارس بيك";
        window.print();
        document.title = prev;
    };

    /* ---------- الإدارة ---------- */
    const openNew = () => { setFormError(""); setForm({ ...emptyForm }); };
    const openEdit = (s) => { setFormError(""); setForm({ id: s.id, title: s.title, itemsText: s.items.join("\n") }); };

    const submit = async () => {
        const items = form.itemsText.split("\n").map((l) => l.trim()).filter(Boolean);
        if (!form.title.trim()) return setFormError("عنوان البند مطلوب");
        if (!items.length) return setFormError("أضف تعليمة واحدة على الأقل");

        setSaving(true);
        setFormError("");
        try {
            if (form.id) await api.updateInstruction(form.id, { title: form.title, items });
            else await api.createInstruction({ title: form.title, items });
            setForm(null);
            notify(form.id ? "تم تعديل البند" : "تمت إضافة البند");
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
            await api.deleteInstruction(toDelete.id);
            setToDelete(null);
            notify("تم حذف البند");
            load(false);
        } catch (e) {
            notify(e.message, "error");
        } finally {
            setDeleting(false);
        }
    };

    const lineCount = form ? form.itemsText.split("\n").filter((l) => l.trim()).length : 0;

    return (
        <div className="fb-rules" dir="rtl">
            <PageBanner
                icon={<GavelIcon />}
                title="ضوابط وقواعد العمل"
                description="التعليمات والأنظمة المعتمدة لتنظيم العمل في مطعم فارس بيك والمحافظة على جودة الخدمة."
            >
                {isAdmin && status === "ready" && (
                    <button type="button" className="fb-btn fb-btn-primary" onClick={openNew}>
                        <AddIcon /> بند جديد
                    </button>
                )}
            </PageBanner>

            <PageState status={status} error={error} onRetry={load}>
                {/* ---------- شريط الأدوات ---------- */}
                <div className="fb-toolbar">
                    <div className="fb-search fb-rules-search">
                        <SearchIcon />
                        <input
                            type="search"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="ابحث في التعليمات… مثال: الزي، الهاتف، الفاتورة"
                            aria-label="بحث في التعليمات"
                        />
                        {query && (
                            <button type="button" className="fb-clear" onClick={() => setQuery("")} aria-label="مسح البحث">
                                <CloseIcon />
                            </button>
                        )}
                    </div>

                    <div className="fb-toolbar-actions">
                        {!searching && (
                            <button type="button" className="fb-btn fb-btn-ghost" onClick={allOpen ? collapseAll : expandAll}>
                                {allOpen ? <UnfoldLessIcon /> : <UnfoldMoreIcon />}
                                {allOpen ? "طيّ الكل" : "فتح الكل"}
                            </button>
                        )}
                        <button type="button" className="fb-btn fb-btn-ghost" onClick={printPage}>
                            <PrintOutlinedIcon /> طباعة / PDF
                        </button>
                    </div>
                </div>

                <p className="fb-rules-stats" role="status">
                    {searching
                        ? `${matchCount} نتيجة في ${view.length} بند`
                        : `${sections.length} بند · ${totalItems} تعليمة`}
                </p>

                {sections.length === 0 ? (
                    <div className="fb-state">
                        <p>لا توجد بنود بعد.</p>
                        {isAdmin && (
                            <button type="button" className="fb-btn fb-btn-primary" onClick={openNew}>
                                <AddIcon /> أضف أول بند
                            </button>
                        )}
                    </div>
                ) : view.length === 0 ? (
                    <div className="fb-state">
                        <p>لا توجد تعليمات تطابق «{query}».</p>
                        <button type="button" className="fb-btn fb-btn-ghost" onClick={() => setQuery("")}>
                            مسح البحث
                        </button>
                    </div>
                ) : (
                    <div className="fb-rules-layout">
                        {/* ---------- الفهرس ---------- */}
                        <aside className={`fb-index ${indexOpen ? "is-open" : ""}`}>
                            <button type="button" className="fb-index-toggle" onClick={() => setIndexOpen((v) => !v)} aria-expanded={indexOpen}>
                                <ListAltIcon /> فهرس البنود
                                <ExpandMoreIcon className="fb-index-chevron" />
                            </button>
                            <nav aria-label="فهرس البنود">
                                <ol>
                                    {view.map((s) => (
                                        <li key={s.id}>
                                            <button
                                                type="button"
                                                className={activeId === s.id ? "is-active" : ""}
                                                onClick={() => jumpTo(s.id)}
                                            >
                                                <span className="fb-index-num">{String(s.number).padStart(2, "0")}</span>
                                                <span className="fb-index-title">{s.title}</span>
                                            </button>
                                        </li>
                                    ))}
                                </ol>
                            </nav>
                        </aside>

                        {/* ---------- البنود ---------- */}
                        <div className="fb-rules-list">
                            {view.map((s) => {
                                const open = isOpen(s.id);
                                return (
                                    <section className={`fb-rule ${open ? "is-open" : ""}`} data-id={s.id} key={s.id}>
                                        <h2 className="fb-rule-head">
                                            <button
                                                type="button"
                                                onClick={() => !searching && toggle(s.id)}
                                                aria-expanded={open}
                                                aria-controls={`rule-${s.id}`}
                                            >
                                                <span className="fb-rule-num">{String(s.number).padStart(2, "0")}</span>
                                                <span className="fb-rule-title"><Highlight text={s.title} nq={nq} /></span>
                                                <span className="fb-rule-count">{s.shown.length} تعليمة</span>
                                                <ExpandMoreIcon className="fb-rule-chevron" />
                                            </button>
                                        </h2>

                                        <div className="fb-rule-body" id={`rule-${s.id}`}>
                                            <ul>
                                                {s.shown.map((text, i) => {
                                                    const parts = splitLead(text);
                                                    return parts ? (
                                                        <li className="has-lead" key={i}>
                                                            <strong><Highlight text={parts.lead} nq={nq} />:</strong>{" "}
                                                            <Highlight text={parts.rest} nq={nq} />
                                                        </li>
                                                    ) : (
                                                        <li key={i}><Highlight text={text} nq={nq} /></li>
                                                    );
                                                })}
                                            </ul>

                                            {isAdmin && (
                                                <div className="fb-rule-actions">
                                                    <button type="button" className="fb-icon-btn" onClick={() => openEdit(s)} aria-label="تعديل البند">
                                                        <EditOutlinedIcon />
                                                    </button>
                                                    <button type="button" className="fb-icon-btn is-danger" onClick={() => setToDelete(s)} aria-label="حذف البند">
                                                        <DeleteOutlinedIcon />
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </section>
                                );
                            })}

                            <footer className="fb-rules-footer">
                                <strong>مطعم فارس بيك</strong>
                                <p>نرجو من جميع الموظفين الالتزام التام بهذه الضوابط حفاظاً على جودة العمل ورضا الزبائن.</p>
                            </footer>
                        </div>
                    </div>
                )}
            </PageState>

            <FormDialog
                open={Boolean(form)}
                title={form && form.id ? "تعديل البند" : "بند جديد"}
                submitLabel={form && form.id ? "حفظ التعديل" : "إضافة البند"}
                saving={saving}
                error={formError}
                onClose={() => setForm(null)}
                onSubmit={submit}
            >
                {form && (
                    <>
                        <Field label="عنوان البند">
                            <input className="fb-input" value={form.title} maxLength={120} onChange={(e) => setForm({ ...form, title: e.target.value })} autoFocus />
                        </Field>
                        <Field
                            label={`التعليمات (${lineCount})`}
                            hint="اكتب كل تعليمة في سطر مستقل. لإظهار عنوان فرعي بارز اكتب: العنوان: ثم النص."
                        >
                            <textarea
                                className="fb-input fb-input-tall"
                                rows={12}
                                value={form.itemsText}
                                onChange={(e) => setForm({ ...form, itemsText: e.target.value })}
                            />
                        </Field>
                    </>
                )}
            </FormDialog>

            <ConfirmDialog
                open={Boolean(toDelete)}
                title="حذف البند؟"
                message={toDelete ? `سيُحذف بند «${toDelete.title}» بكل تعليماته (${toDelete.items.length}) نهائياً.` : ""}
                busy={deleting}
                onConfirm={confirmDelete}
                onClose={() => setToDelete(null)}
            />
        </div>
    );
}
