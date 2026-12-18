import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import ForumOutlinedIcon from "@mui/icons-material/ForumOutlined";
import StarIcon from "@mui/icons-material/Star";
import StarBorderIcon from "@mui/icons-material/StarBorder";
import SendIcon from "@mui/icons-material/Send";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import VisibilityOffOutlinedIcon from "@mui/icons-material/VisibilityOffOutlined";

import PageBanner from "./PageBanner";
import { ConfirmDialog, Field } from "./AdminUI";
import { useApp } from "../context/AppContext";
import { api } from "../services/api";
import "./Feedback.css";

const CATEGORIES = ["الخدمة", "الطعام", "النظافة", "الأسعار"];
const HALLS = [
    { id: "family", label: "صالة العائلات" },
    { id: "youth", label: "صالة الشباب" },
];
const RATING_WORDS = { 1: "سيئ جداً", 2: "سيئ", 3: "مقبول", 4: "جيد", 5: "ممتاز" };
const hallLabel = (id) => (HALLS.find((h) => h.id === id) || {}).label;

/* ---------- الوقت: «قبل 3 ساعات» ---------- */
const rtf = new Intl.RelativeTimeFormat("ar-u-nu-latn", { numeric: "auto" });
function timeAgo(iso) {
    const diff = (new Date(iso).getTime() - Date.now()) / 1000;
    const units = [["year", 31536000], ["month", 2592000], ["day", 86400], ["hour", 3600], ["minute", 60]];
    for (const [unit, secs] of units) {
        if (Math.abs(diff) >= secs) return rtf.format(Math.round(diff / secs), unit);
    }
    return "الآن";
}

/* ---------- النجوم ---------- */
function Stars({ value, size = "md" }) {
    return (
        <span className={`fb-fd-stars is-${size}`} role="img" aria-label={`${value} من 5`}>
            {[1, 2, 3, 4, 5].map((n) =>
                n <= value ? <StarIcon key={n} /> : <StarBorderIcon key={n} className="is-empty" />
            )}
        </span>
    );
}

function StarInput({ value, onChange }) {
    return (
        <div className="fb-fd-starinput" role="radiogroup" aria-label="التقييم">
            {[1, 2, 3, 4, 5].map((n) => (
                <button
                    type="button"
                    key={n}
                    role="radio"
                    aria-checked={value === n}
                    aria-label={`${n} من 5`}
                    className={n <= value ? "is-on" : ""}
                    onClick={() => onChange(n)}
                >
                    {n <= value ? <StarIcon /> : <StarBorderIcon />}
                </button>
            ))}
            {value > 0 && <span className="fb-fd-rate-word">{RATING_WORDS[value]}</span>}
        </div>
    );
}

/* ---------- كتابة رأي موظف ---------- */
function StaffComposer({ employees, onPosted }) {
    const { notify } = useApp();
    const meName = useMemo(() => {
        try {
            const id = localStorage.getItem("faris_me");
            return (employees.find((e) => e.id === id) || {}).name || "";
        } catch {
            return "";
        }
    }, [employees]);

    const [text, setText] = useState("");
    const [mode, setMode] = useState("anon"); // anon | named
    const [name, setName] = useState("");
    const [website, setWebsite] = useState(""); // حقل مخفي لصد الروبوتات
    const [sending, setSending] = useState(false);
    const [error, setError] = useState("");

    const author = mode === "named" ? name || meName : "";

    const submit = async (e) => {
        e.preventDefault();
        setError("");
        if (text.trim().length < 3) return setError("اكتب رأياً أطول قليلاً");
        if (mode === "named" && !author) return setError("اختر اسمك من القائمة");

        setSending(true);
        try {
            await api.createFeedback({ kind: "staff", text, authorName: author, website });
            setText("");
            notify("شكراً لمشاركتك، تم إرسال رأيك");
            onPosted();
        } catch (err) {
            setError(err.message);
        } finally {
            setSending(false);
        }
    };

    return (
        <form className="fb-fd-composer" onSubmit={submit}>
            <h2>اكتب رأيك أو اقتراحك</h2>
            <p className="fb-fd-hint">مساحة لتحسين العمل بيننا. اكتب بصراحة واحترام.</p>

            <Field label="رأيك">
                <textarea className="fb-input" rows={5} value={text} maxLength={1500} onChange={(e) => setText(e.target.value)} placeholder="ما الذي يمكن تحسينه؟ ما اقتراحك؟" />
            </Field>

            <div className="fb-fd-field">
                <span className="fb-fd-label">كيف تريد أن يظهر رأيك؟</span>
                <div className="fb-fd-seg" role="group" aria-label="طريقة الظهور">
                    <button type="button" className={mode === "anon" ? "is-on" : ""} onClick={() => setMode("anon")}>
                        <VisibilityOffOutlinedIcon /> مجهول
                    </button>
                    <button type="button" className={mode === "named" ? "is-on" : ""} onClick={() => setMode("named")} disabled={!employees.length}>
                        باسمي
                    </button>
                </div>
                {mode === "anon" && <small className="fb-fd-hint">لا يُحفظ اسمك ولا أي معلومة عنك مع الرأي المجهول.</small>}
            </div>

            {mode === "named" && (
                <Field label="اختر اسمك">
                    <select className="fb-input" value={name || meName} onChange={(e) => setName(e.target.value)}>
                        <option value="" disabled>اختر اسمك…</option>
                        {employees.map((e) => <option key={e.id} value={e.name}>{e.name}</option>)}
                    </select>
                </Field>
            )}

            <input className="fb-fd-hp" tabIndex={-1} autoComplete="off" aria-hidden="true" value={website} onChange={(e) => setWebsite(e.target.value)} name="website" />

            {error && <p className="fb-form-error" role="alert">{error}</p>}

            <button type="submit" className="fb-btn fb-btn-primary fb-fd-send" disabled={sending}>
                <SendIcon /> {sending ? "جارٍ الإرسال…" : "إرسال الرأي"}
            </button>
        </form>
    );
}

/* ---------- كتابة رأي/انتقاد زبون ---------- */
function CustomerComposer({ onPosted }) {
    const { notify } = useApp();
    const [rating, setRating] = useState(0);
    const [category, setCategory] = useState("");
    const [text, setText] = useState("");
    const [customerName, setCustomerName] = useState("");
    const [hall, setHall] = useState("");
    const [table, setTable] = useState("");
    const [website, setWebsite] = useState("");
    const [sending, setSending] = useState(false);
    const [error, setError] = useState("");

    const submit = async (e) => {
        e.preventDefault();
        setError("");
        if (!rating) return setError("اختر التقييم بالنجوم");
        if (!category) return setError("اختر تصنيف الملاحظة");
        if (text.trim().length < 3) return setError("اكتب ما قاله الزبون");

        setSending(true);
        try {
            await api.createFeedback({ kind: "customer", rating, category, text, customerName, hall, table, website });
            setRating(0);
            setCategory("");
            setText("");
            setCustomerName("");
            setHall("");
            setTable("");
            notify("تم تسجيل ملاحظة الزبون، شكراً لك");
            onPosted();
        } catch (err) {
            setError(err.message);
        } finally {
            setSending(false);
        }
    };

    return (
        <form className="fb-fd-composer" onSubmit={submit}>
            <h2>سجّل رأي زبون</h2>
            <p className="fb-fd-hint">اكتب ما قاله الزبون كما هو، سواء كان شكراً أو انتقاداً.</p>

            <div className="fb-fd-field">
                <span className="fb-fd-label">التقييم</span>
                <StarInput value={rating} onChange={setRating} />
            </div>

            <div className="fb-fd-field">
                <span className="fb-fd-label">عن ماذا؟</span>
                <div className="fb-fd-chipset" role="group" aria-label="التصنيف">
                    {CATEGORIES.map((c) => (
                        <button type="button" key={c} className={category === c ? "is-on" : ""} onClick={() => setCategory(c)}>
                            {c}
                        </button>
                    ))}
                </div>
            </div>

            <Field label="ما قاله الزبون">
                <textarea className="fb-input" rows={4} value={text} maxLength={1500} onChange={(e) => setText(e.target.value)} />
            </Field>

            <Field label="اسم الزبون (اختياري)">
                <input className="fb-input" value={customerName} maxLength={60} onChange={(e) => setCustomerName(e.target.value)} />
            </Field>

            <div className="fb-fd-field">
                <span className="fb-fd-label">المكان (اختياري)</span>
                <div className="fb-fd-place">
                    <div className="fb-fd-seg" role="group" aria-label="الصالة">
                        {HALLS.map((h) => (
                            <button type="button" key={h.id} className={hall === h.id ? "is-on" : ""} onClick={() => setHall(hall === h.id ? "" : h.id)}>
                                {h.label}
                            </button>
                        ))}
                    </div>
                    <input className="fb-input fb-fd-table" value={table} maxLength={10} onChange={(e) => setTable(e.target.value)} placeholder="رقم الطاولة" inputMode="numeric" aria-label="رقم الطاولة" />
                </div>
            </div>

            <input className="fb-fd-hp" tabIndex={-1} autoComplete="off" aria-hidden="true" value={website} onChange={(e) => setWebsite(e.target.value)} name="website" />

            {error && <p className="fb-form-error" role="alert">{error}</p>}

            <button type="submit" className="fb-btn fb-btn-primary fb-fd-send" disabled={sending}>
                <SendIcon /> {sending ? "جارٍ الإرسال…" : "تسجيل الملاحظة"}
            </button>
        </form>
    );
}

/* ---------- ملخص تقييمات الزبائن ---------- */
function CustomerSummary({ summary }) {
    if (!summary || !summary.customer) return null;
    const total = summary.customer;
    return (
        <div className="fb-fd-summary">
            <div className="fb-fd-avg">
                <strong>{summary.average}</strong>
                <Stars value={Math.round(summary.average)} />
                <span>{total} {total === 1 ? "رأي" : "رأياً"}</span>
            </div>
            <div className="fb-fd-bars">
                {[5, 4, 3, 2, 1].map((n) => (
                    <div className="fb-fd-bar" key={n}>
                        <span>{n}</span>
                        <div><i style={{ width: `${(summary.distribution[n] / total) * 100}%` }} /></div>
                        <em>{summary.distribution[n]}</em>
                    </div>
                ))}
            </div>
        </div>
    );
}

/* ---------- بطاقة رأي ---------- */
function FeedCard({ item, isAdmin, onDelete }) {
    const deleteBtn = isAdmin && (
        <button type="button" className="fb-icon-btn is-danger fb-fd-del" onClick={() => onDelete(item)} aria-label="حذف الرأي">
            <DeleteOutlinedIcon />
        </button>
    );

    if (item.kind === "staff") {
        return (
            <article className="fb-fd-card is-staff">
                <div className={`fb-fd-avatar ${item.authorName ? "" : "is-anon"}`} aria-hidden="true">
                    {item.authorName ? item.authorName.trim().charAt(0) : <VisibilityOffOutlinedIcon />}
                </div>
                <div className="fb-fd-card-body">
                    <header>
                        <strong>{item.authorName || "موظف مجهول"}</strong>
                        <time dateTime={item.createdAt}>{timeAgo(item.createdAt)}</time>
                    </header>
                    <p>{item.text}</p>
                </div>
                {deleteBtn}
            </article>
        );
    }

    const tone = item.rating >= 4 ? "is-good" : item.rating === 3 ? "is-mid" : "is-bad";
    const place = [hallLabel(item.hall), item.table && `طاولة ${item.table}`].filter(Boolean).join(" · ");

    return (
        <article className={`fb-fd-card is-customer ${tone}`}>
            <div className="fb-fd-card-body">
                <header>
                    <Stars value={item.rating} />
                    <span className="fb-fd-cat">{item.category}</span>
                    <time dateTime={item.createdAt}>{timeAgo(item.createdAt)}</time>
                </header>
                <p>{item.text}</p>
                {(item.customerName || place) && (
                    <footer>
                        {item.customerName && <span>الزبون: {item.customerName}</span>}
                        {place && <span>{place}</span>}
                    </footer>
                )}
            </div>
            {deleteBtn}
        </article>
    );
}

/* ---------- جلب القائمة مع «عرض المزيد» ---------- */
function useFeed(kind, category, critical) {
    const [state, setState] = useState({ items: [], cursor: null, status: "loading", error: "" });
    const [loadingMore, setLoadingMore] = useState(false);

    const params = useMemo(() => {
        const p = { kind, limit: 20 };
        if (category) p.category = category;
        if (critical) p.critical = "1";
        return p;
    }, [kind, category, critical]);

    const reload = useCallback(async () => {
        setState((s) => ({ ...s, status: "loading" }));
        try {
            const r = await api.getFeedback(params);
            setState({ items: r.items, cursor: r.nextCursor, status: "ready", error: "" });
        } catch (e) {
            setState({ items: [], cursor: null, status: e.status === 401 ? "denied" : "error", error: e.message });
        }
    }, [params]);

    useEffect(() => { reload(); }, [reload]);

    const loadMore = async () => {
        setLoadingMore(true);
        try {
            const r = await api.getFeedback({ ...params, before: state.cursor });
            setState((s) => ({ ...s, items: [...s.items, ...r.items], cursor: r.nextCursor }));
        } catch (e) {
            setState((s) => ({ ...s, error: e.message }));
        } finally {
            setLoadingMore(false);
        }
    };

    return { ...state, loadingMore, loadMore, reload };
}

/* ---------- الصفحة ---------- */
export default function Feedback() {
    const { isAdmin, notify } = useApp();
    const [params, setParams] = useSearchParams();
    const kind = params.get("tab") === "customers" ? "customer" : "staff";
    const setKind = (k) => setParams(k === "customer" ? { tab: "customers" } : {}, { replace: true });

    const [employees, setEmployees] = useState([]);
    const [summary, setSummary] = useState(null);
    const [category, setCategory] = useState("");
    const [critical, setCritical] = useState(false);
    const [toDelete, setToDelete] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const isCustomer = kind === "customer";
    const feed = useFeed(kind, isCustomer ? category : "", isCustomer && critical);

    const loadSummary = useCallback(() => {
        api.getFeedbackSummary().then(setSummary).catch(() => setSummary(null));
    }, []);

    useEffect(() => {
        loadSummary();
        api.getEmployees().then(setEmployees).catch(() => {});
    }, [loadSummary]);

    const afterChange = () => {
        feed.reload();
        loadSummary();
    };

    const confirmDelete = async () => {
        setDeleting(true);
        try {
            await api.deleteFeedback(toDelete.id);
            setToDelete(null);
            notify("تم حذف الرأي");
            afterChange();
        } catch (e) {
            notify(e.message, "error");
        } finally {
            setDeleting(false);
        }
    };

    return (
        <div className="fb-fd" dir="rtl">
            <PageBanner
                icon={<ForumOutlinedIcon />}
                title="آراء وانتقادات"
                description="صوتك يهمنا: آراء فريق العمل وملاحظات الزبائن في مكان واحد."
            />

            <div className="fb-fd-tabs" role="tablist" aria-label="أقسام الآراء">
                <button type="button" role="tab" aria-selected={!isCustomer} className={!isCustomer ? "is-on" : ""} onClick={() => setKind("staff")}>
                    آراء الموظفين {summary && <span>{summary.staff}</span>}
                </button>
                <button type="button" role="tab" aria-selected={isCustomer} className={isCustomer ? "is-on" : ""} onClick={() => setKind("customer")}>
                    آراء الزبائن {summary && <span>{summary.customer}</span>}
                </button>
            </div>

            <div className="fb-fd-layout">
                <aside className="fb-fd-side">
                    {isCustomer ? (
                        <CustomerComposer onPosted={afterChange} />
                    ) : (
                        <StaffComposer employees={employees} onPosted={afterChange} />
                    )}
                </aside>

                <section className="fb-fd-main" aria-live="polite">
                    {isCustomer && <CustomerSummary summary={summary} />}

                    {isCustomer && (
                        <div className="fb-fd-filters">
                            <div className="fb-fd-chipset" role="group" aria-label="تصفية حسب التصنيف">
                                <button type="button" className={!category ? "is-on" : ""} onClick={() => setCategory("")}>الكل</button>
                                {CATEGORIES.map((c) => (
                                    <button type="button" key={c} className={category === c ? "is-on" : ""} onClick={() => setCategory(category === c ? "" : c)}>
                                        {c}
                                    </button>
                                ))}
                            </div>
                            <label className="fb-fd-check">
                                <input type="checkbox" checked={critical} onChange={(e) => setCritical(e.target.checked)} />
                                الانتقادات فقط (نجمة أو نجمتان)
                            </label>
                        </div>
                    )}

                    {feed.status === "loading" && (
                        <div className="fb-state" role="status">
                            <span className="fb-spinner" />
                            <p>جارٍ التحميل…</p>
                        </div>
                    )}

                    {feed.status === "error" && (
                        <div className="fb-state fb-state-error" role="alert">
                            <p>{feed.error}</p>
                            <button type="button" className="fb-btn fb-btn-primary" onClick={feed.reload}>إعادة المحاولة</button>
                        </div>
                    )}

                    {feed.status === "denied" && (
                        <div className="fb-state">
                            <p>تُعرض الآراء للإدارة فقط. شكراً لمشاركتك، وصل رأيك.</p>
                        </div>
                    )}

                    {feed.status === "ready" && feed.items.length === 0 && (
                        <div className="fb-state">
                            <p>{category || critical ? "لا توجد آراء تطابق التصفية." : "لا توجد آراء بعد. كن أول من يكتب."}</p>
                        </div>
                    )}

                    {feed.status === "ready" && feed.items.length > 0 && (
                        <>
                            <div className="fb-fd-feed">
                                {feed.items.map((item) => (
                                    <FeedCard key={item.id} item={item} isAdmin={isAdmin} onDelete={setToDelete} />
                                ))}
                            </div>
                            {feed.cursor && (
                                <button type="button" className="fb-btn fb-btn-ghost fb-fd-more" onClick={feed.loadMore} disabled={feed.loadingMore}>
                                    {feed.loadingMore ? "جارٍ التحميل…" : "عرض المزيد"}
                                </button>
                            )}
                        </>
                    )}
                </section>
            </div>

            <ConfirmDialog
                open={Boolean(toDelete)}
                title="حذف الرأي؟"
                message="سيُحذف هذا الرأي نهائياً ولا يمكن استرجاعه."
                busy={deleting}
                onConfirm={confirmDelete}
                onClose={() => setToDelete(null)}
            />
        </div>
    );
}
