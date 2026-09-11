import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import { COLORS } from '../../lib/constants';

type AlertType = 'success' | 'error' | 'warning' | 'info';

interface SweetAlertState {
  visible: boolean;
  type: AlertType;
  title: string;
  message: string;
  showCancel: boolean;
  confirmText: string;
  cancelText: string;
  loading: boolean;
  autoDismiss: number | null;
  onConfirm: (() => void) | null;
  onCancel: (() => void) | null;
  resolve: ((value: boolean) => void) | null;
}

interface SweetAlertAPI {
  alert: (opts: { type?: AlertType; title: string; message?: string; autoDismiss?: number }) => Promise<void>;
  confirm: (opts: { type?: AlertType; title: string; message?: string; confirmText?: string; cancelText?: string }) => Promise<boolean>;
}

const SweetAlertContext = createContext<SweetAlertAPI>({
  alert: () => Promise.resolve(),
  confirm: () => Promise.resolve(false),
});

const TYPE_CONFIG: Record<AlertType, { color: string; bg: string; icon: string }> = {
  success: { color: '#4CAF50', bg: '#E8F5E9', icon: '✓' },
  error: { color: '#F44336', bg: '#FFEBEE', icon: '✕' },
  warning: { color: '#FF9800', bg: '#FFF3E0', icon: '!' },
  info: { color: '#2196F3', bg: '#E3F2FD', icon: 'i' },
};

const INITIAL_STATE: SweetAlertState = {
  visible: false,
  type: 'info',
  title: '',
  message: '',
  showCancel: false,
  confirmText: 'Aceptar',
  cancelText: 'Cancelar',
  loading: false,
  autoDismiss: null,
  onConfirm: null,
  onCancel: null,
  resolve: null,
};

export function SweetAlertProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<SweetAlertState>(INITIAL_STATE);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, []);

  const close = useCallback(() => {
    if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null; }
    setState(INITIAL_STATE);
  }, []);

  const alert = useCallback(
    (opts: { type?: AlertType; title: string; message?: string; autoDismiss?: number }) => {
      return new Promise<void>((resolve) => {
        const autoDismiss = opts.autoDismiss ?? 3000;
        setState({
          visible: true,
          type: opts.type ?? 'info',
          title: opts.title,
          message: opts.message ?? '',
          showCancel: false,
          confirmText: 'Aceptar',
          cancelText: 'Cancelar',
          loading: false,
          autoDismiss,
          onConfirm: null,
          onCancel: null,
          resolve: null,
        });
        if (autoDismiss > 0) {
          if (timerRef.current) clearTimeout(timerRef.current);
          timerRef.current = setTimeout(() => { close(); resolve(); }, autoDismiss);
        }
      });
    },
    [close]
  );

  const confirm = useCallback(
    (opts: { type?: AlertType; title: string; message?: string; confirmText?: string; cancelText?: string }) => {
      return new Promise<boolean>((resolve) => {
        if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null; }
        setState({
          visible: true,
          type: opts.type ?? 'warning',
          title: opts.title,
          message: opts.message ?? '',
          showCancel: true,
          confirmText: opts.confirmText ?? 'Confirmar',
          cancelText: opts.cancelText ?? 'Cancelar',
          loading: false,
          autoDismiss: null,
          onConfirm: null,
          onCancel: null,
          resolve,
        });
      });
    },
    []
  );

  const handleConfirm = useCallback(() => {
    setState((prev) => ({ ...prev, loading: true }));
    setTimeout(() => {
      const resolve = state.resolve;
      close();
      if (resolve) resolve(true);
    }, 150);
  }, [state.resolve, close]);

  const handleCancel = useCallback(() => {
    const resolve = state.resolve;
    close();
    if (resolve) resolve(false);
  }, [state.resolve, close]);

  const handleOverlayClick = useCallback(() => {
    if (!state.showCancel) { close(); }
  }, [state.showCancel, close]);

  return (
    <SweetAlertContext.Provider value={{ alert, confirm }}>
      {children}
      {state.visible && (
        <div style={styles.overlay} onClick={handleOverlayClick}>
          <div style={styles.popup} onClick={(e) => e.stopPropagation()}>
            <div style={{
              ...styles.iconCircle,
              background: TYPE_CONFIG[state.type].bg,
              color: TYPE_CONFIG[state.type].color,
            }}>
              <span style={styles.iconText}>{TYPE_CONFIG[state.type].icon}</span>
            </div>
            <h3 style={styles.title}>{state.title}</h3>
            {state.message && <p style={styles.message}>{state.message}</p>}
            {state.showCancel && (
              <div style={styles.progressContainer}>
                <div style={styles.progressBar} />
              </div>
            )}
            <div style={styles.buttonRow}>
              {state.showCancel && (
                <button
                  style={styles.cancelBtn}
                  onClick={handleCancel}
                  disabled={state.loading}
                >
                  {state.cancelText}
                </button>
              )}
              <button
                style={{
                  ...styles.confirmBtn,
                  background: TYPE_CONFIG[state.type].color,
                  opacity: state.loading ? 0.7 : 1,
                }}
                onClick={handleConfirm}
                disabled={state.loading}
              >
                {state.loading ? (
                  <span style={styles.spinner} />
                ) : (
                  state.confirmText
                )}
              </button>
            </div>
          </div>
          <style>{`
            @keyframes saFadeIn { from { opacity: 0; } to { opacity: 1; } }
            @keyframes saPopIn { from { opacity: 0; transform: scale(0.8) translateY(20px); } to { opacity: 1; transform: scale(1) translateY(0); } }
            @keyframes saProgress { from { width: 100%; } to { width: 0%; } }
            @keyframes saSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
          `}</style>
        </div>
      )}
    </SweetAlertContext.Provider>
  );
}

export const useSweetAlert = () => useContext(SweetAlertContext);

const styles: Record<string, React.CSSProperties> = {
  overlay: {
    position: 'fixed',
    inset: 0,
    background: 'rgba(0,0,0,0.45)',
    backdropFilter: 'blur(4px)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10001,
    padding: 16,
    animation: 'saFadeIn 0.2s ease-out',
  },
  popup: {
    background: '#fff',
    borderRadius: 16,
    padding: '32px 28px 24px',
    maxWidth: 380,
    width: '100%',
    textAlign: 'center',
    boxShadow: '0 8px 40px rgba(0,0,0,0.18)',
    animation: 'saPopIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 16px',
  },
  iconText: {
    fontSize: 32,
    fontWeight: 700,
    lineHeight: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: 700,
    color: COLORS.text,
    margin: '0 0 8px',
    lineHeight: 1.3,
  },
  message: {
    fontSize: 14,
    color: COLORS.textSecondary,
    margin: '0 0 20px',
    lineHeight: 1.5,
  },
  progressContainer: {
    width: '100%',
    height: 3,
    background: COLORS.borderLight,
    borderRadius: 2,
    marginBottom: 20,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    background: COLORS.warning,
    borderRadius: 2,
    animation: 'saProgress 3s linear forwards',
  },
  buttonRow: {
    display: 'flex',
    gap: 10,
    justifyContent: 'center',
  },
  cancelBtn: {
    flex: 1,
    padding: '10px 16px',
    background: '#F5F5F5',
    border: 'none',
    borderRadius: 8,
    fontSize: 14,
    fontWeight: 500,
    color: COLORS.textSecondary,
    cursor: 'pointer',
    transition: 'background 0.15s',
  },
  confirmBtn: {
    flex: 1,
    padding: '10px 16px',
    border: 'none',
    borderRadius: 8,
    fontSize: 14,
    fontWeight: 600,
    color: '#fff',
    cursor: 'pointer',
    transition: 'opacity 0.15s',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 80,
  },
  spinner: {
    width: 18,
    height: 18,
    border: '2px solid rgba(255,255,255,0.3)',
    borderTopColor: '#fff',
    borderRadius: '50%',
    animation: 'saSpin 0.6s linear infinite',
    display: 'inline-block',
  },
};
