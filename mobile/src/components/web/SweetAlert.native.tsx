import React, { createContext, useContext, useCallback } from 'react';

type AlertType = 'success' | 'error' | 'warning' | 'info';

interface SweetAlertAPI {
  alert: (opts: { type?: AlertType; title: string; message?: string; autoDismiss?: number }) => Promise<void>;
  confirm: (opts: { type?: AlertType; title: string; message?: string; confirmText?: string; cancelText?: string }) => Promise<boolean>;
}

const SweetAlertContext = createContext<SweetAlertAPI>({
  alert: () => Promise.resolve(),
  confirm: () => Promise.resolve(false),
});

export function SweetAlertProvider({ children }: { children: React.ReactNode }) {
  const alert = useCallback(
    (opts: { type?: AlertType; title: string; message?: string; autoDismiss?: number }) => {
      return new Promise<void>((resolve) => {
        resolve();
      });
    },
    []
  );

  const confirm = useCallback(
    (opts: { type?: AlertType; title: string; message?: string; confirmText?: string; cancelText?: string }) => {
      return new Promise<boolean>((resolve) => {
        resolve(false);
      });
    },
    []
  );

  return (
    <SweetAlertContext.Provider value={{ alert, confirm }}>
      {children}
    </SweetAlertContext.Provider>
  );
}

export const useSweetAlert = () => useContext(SweetAlertContext);
