import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import { COLORS, ALERT_COLORS } from '../../lib/constants';

type ToastType = 'success' | 'error' | 'warning' | 'info';

interface Toast {
  id: number;
  message: string;
  type: ToastType;
}

interface ToastContextType {
  success: (message: string) => void;
  error: (message: string) => void;
  warning: (message: string) => void;
  info: (message: string) => void;
}

const ToastContext = createContext<ToastContextType>({
  success: () => {},
  error: () => {},
  warning: () => {},
  info: () => {},
});

const TYPE_CONFIG: Record<ToastType, { color: string; bg: string; icon: string }> = {
  success: { color: ALERT_COLORS.success.color, bg: ALERT_COLORS.success.bg, icon: ALERT_COLORS.success.icon },
  error: { color: ALERT_COLORS.error.color, bg: ALERT_COLORS.error.bg, icon: ALERT_COLORS.error.icon },
  warning: { color: ALERT_COLORS.warning.color, bg: ALERT_COLORS.warning.bg, icon: ALERT_COLORS.warning.icon },
  info: { color: ALERT_COLORS.info.color, bg: ALERT_COLORS.info.bg, icon: ALERT_COLORS.info.icon },
};

let toastId = 0;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timersRef = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());

  const removeToast = useCallback((id: number) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (message: string, type: ToastType) => {
      const id = ++toastId;
      setToasts((prev) => [...prev.slice(-2), { id, message, type }]);
      const timer = setTimeout(() => removeToast(id), 4000);
      timersRef.current.set(id, timer);
    },
    [removeToast]
  );

  useEffect(() => {
    return () => {
      timersRef.current.forEach((timer) => clearTimeout(timer));
    };
  }, []);

  const api: ToastContextType = {
    success: (msg) => addToast(msg, 'success'),
    error: (msg) => addToast(msg, 'error'),
    warning: (msg) => addToast(msg, 'warning'),
    info: (msg) => addToast(msg, 'info'),
  };

  return (
    <ToastContext.Provider value={api}>
      {children}
      {toasts.length > 0 && (
        <div style={styles.container}>
          {toasts.map((toast) => {
            const config = TYPE_CONFIG[toast.type];
            return (
              <div key={toast.id} style={styles.card}>
                <div style={{ ...styles.iconCircle, background: config.bg, color: config.color }}>
                  <span style={styles.iconText}>{config.icon}</span>
                </div>
                <span style={styles.message}>{toast.message}</span>
                <button
                  onClick={() => removeToast(toast.id)}
                  style={styles.closeBtn}
                  aria-label="Cerrar"
                >
                  ×
                </button>
                <div style={styles.progressTrack}>
                  <div
                    key={`bar-${toast.id}`}
                    style={{ ...styles.progressBar, background: config.color }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
      <style>{`
        @keyframes toastSlideIn {
          from { opacity: 0; transform: translateX(80px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes toastProgress {
          from { width: 100%; }
          to { width: 0%; }
        }
      `}</style>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);

const styles: Record<string, React.CSSProperties> = {
  container: {
    position: 'fixed',
    top: 16,
    right: 16,
    zIndex: 10000,
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
    maxWidth: 380,
    width: '100%',
    pointerEvents: 'none',
  },
  card: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    padding: '12px 36px 12px 12px',
    background: COLORS.surface,
    borderRadius: 10,
    boxShadow: '0 4px 16px rgba(0,0,0,0.1)',
    pointerEvents: 'auto',
    animation: 'toastSlideIn 0.3s ease-out',
    overflow: 'hidden',
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  iconText: {
    fontSize: 16,
    fontWeight: 700,
    lineHeight: 1,
  },
  message: {
    flex: 1,
    fontSize: 13,
    fontWeight: 500,
    color: COLORS.text,
    lineHeight: 1.4,
  },
  closeBtn: {
    position: 'absolute',
    top: 6,
    right: 8,
    background: 'none',
    border: 'none',
    color: COLORS.textMuted,
    cursor: 'pointer',
    padding: '2px 6px',
    fontSize: 16,
    lineHeight: 1,
  },
  progressTrack: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 2,
    background: COLORS.borderLight,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    animation: 'toastProgress 4s linear forwards',
  },
};
