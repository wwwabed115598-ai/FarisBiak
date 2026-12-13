import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Alert, Snackbar } from '@mui/material';
import { api, getToken, setToken, setUnauthorizedHandler } from '../services/api';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [isAdmin, setIsAdmin] = useState(Boolean(getToken()));
  const [toast, setToast] = useState(null);
  const [installEvent, setInstallEvent] = useState(null);

  const notify = useCallback((message, severity = 'success') => {
    setToast({ message, severity, key: Date.now() });
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setIsAdmin(false);
    notify('تم تسجيل الخروج من وضع الإدارة', 'info');
  }, [notify]);

  const login = useCallback(
    async (password) => {
      const { token } = await api.login(password);
      setToken(token);
      setIsAdmin(true);
      notify('تم تفعيل وضع الإدارة');
    },
    [notify]
  );

  useEffect(() => {
    // إذا انتهت الجلسة يرجع الموقع لوضع القراءة تلقائياً
    setUnauthorizedHandler(() => {
      setToken(null);
      setIsAdmin(false);
      notify('انتهت جلسة الإدارة، سجّل الدخول من جديد', 'warning');
    });
    if (getToken()) api.me().catch(() => {});
  }, [notify]);

  // المتصفح يرسل هذا الحدث عندما يصبح الموقع قابلاً للتثبيت كتطبيق
  useEffect(() => {
    const onPrompt = (e) => {
      e.preventDefault();
      setInstallEvent(e);
    };
    const onInstalled = () => setInstallEvent(null);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const installApp = useCallback(async () => {
    if (!installEvent) return;
    installEvent.prompt();
    await installEvent.userChoice.catch(() => {});
    setInstallEvent(null);
  }, [installEvent]);

  const value = useMemo(
    () => ({ isAdmin, login, logout, notify, canInstall: Boolean(installEvent), installApp }),
    [isAdmin, login, logout, notify, installEvent, installApp]
  );

  return (
    <AppContext.Provider value={value}>
      {children}
      <Snackbar
        key={toast ? toast.key : 'none'}
        open={Boolean(toast)}
        autoHideDuration={3500}
        onClose={(_, reason) => reason !== 'clickaway' && setToast(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        {toast ? (
          <Alert severity={toast.severity} variant="filled" onClose={() => setToast(null)} sx={{ direction: 'rtl' }}>
            {toast.message}
          </Alert>
        ) : undefined}
      </Snackbar>
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside <AppProvider>');
  return ctx;
}
