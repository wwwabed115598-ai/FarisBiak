import React, { cloneElement, useId, useState } from 'react';
import { Dialog } from '@mui/material';
import { useApp } from '../context/AppContext';
import './AdminUI.css';

/* حقل نموذج: تسمية فوق الحقل وربط تلقائي بالـ id */
export function Field({ label, hint, children }) {
  const id = useId();
  return (
    <div className="fb-field">
      <label htmlFor={id}>{label}</label>
      {cloneElement(children, { id })}
      {hint && <small>{hint}</small>}
    </div>
  );
}

/* نافذة نموذج عامة (إضافة / تعديل) */
export function FormDialog({ open, title, submitLabel = 'حفظ', saving, error, onClose, onSubmit, children }) {
  return (
    <Dialog
      open={open}
      onClose={saving ? undefined : onClose}
      fullWidth
      maxWidth="sm"
      dir="rtl"
      PaperProps={{ className: 'fb-dialog' }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
      >
        <h2 className="fb-dialog-title">{title}</h2>
        <div className="fb-dialog-body">
          {children}
          {error && (
            <p className="fb-form-error" role="alert">
              {error}
            </p>
          )}
        </div>
        <div className="fb-dialog-actions">
          <button type="submit" className="fb-btn fb-btn-primary" disabled={saving}>
            {saving ? 'جارٍ الحفظ…' : submitLabel}
          </button>
          <button type="button" className="fb-btn fb-btn-ghost" onClick={onClose} disabled={saving}>
            إلغاء
          </button>
        </div>
      </form>
    </Dialog>
  );
}

/* تأكيد الحذف */
export function ConfirmDialog({ open, title, message, confirmLabel = 'حذف', busy, onConfirm, onClose }) {
  return (
    <Dialog open={open} onClose={busy ? undefined : onClose} dir="rtl" PaperProps={{ className: 'fb-dialog fb-dialog-small' }}>
      <h2 className="fb-dialog-title">{title}</h2>
      <div className="fb-dialog-body">
        <p className="fb-confirm-text">{message}</p>
      </div>
      <div className="fb-dialog-actions">
        <button type="button" className="fb-btn fb-btn-danger" onClick={onConfirm} disabled={busy}>
          {busy ? 'جارٍ الحذف…' : confirmLabel}
        </button>
        <button type="button" className="fb-btn fb-btn-ghost" onClick={onClose} disabled={busy}>
          تراجع
        </button>
      </div>
    </Dialog>
  );
}

/* تسجيل دخول الإدارة */
export function AdminLoginDialog({ open, onClose }) {
  const { login } = useApp();
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const close = () => {
    setPassword('');
    setError('');
    onClose();
  };

  const submit = async () => {
    setSaving(true);
    setError('');
    try {
      await login(password);
      close();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormDialog
      open={open}
      title="دخول الإدارة"
      submitLabel="دخول"
      saving={saving}
      error={error}
      onClose={close}
      onSubmit={submit}
    >
      <p className="fb-dialog-note">وضع الإدارة يتيح تعديل جدول الدوام والإعلانات والوجبات. باقي الموظفين يرون المحتوى فقط.</p>
      <Field label="كلمة السر">
        <input
          className="fb-input"
          type="password"
          autoComplete="current-password"
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </Field>
    </FormDialog>
  );
}

/* حالة التحميل / الخطأ / الفراغ للصفحات */
export function PageState({ status, error, onRetry, children }) {
  if (status === 'loading') {
    return (
      <div className="fb-state" role="status">
        <span className="fb-spinner" />
        <p>جارٍ التحميل…</p>
      </div>
    );
  }
  if (status === 'error') {
    return (
      <div className="fb-state fb-state-error" role="alert">
        <p>{error}</p>
        <button type="button" className="fb-btn fb-btn-primary" onClick={onRetry}>
          إعادة المحاولة
        </button>
      </div>
    );
  }
  return children;
}
