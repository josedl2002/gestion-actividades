import React, { createContext, useContext, useCallback } from 'react';
import { alert as nativeAlert, confirm as nativeConfirm } from './SweetAlertNative';

type AlertType = 'success' | 'error' | 'warning' | 'info';

interface SweetAlertAPI {
  alert: (opts: { type?: AlertType; title: string; message?: string }) => Promise<void>;
  confirm: (opts: { type?: AlertType; title: string; message?: string; confirmText?: string; cancelText?: string }) => Promise<boolean>;
}

const SweetAlertContext = createContext<SweetAlertAPI>({
  alert: () => Promise.resolve(),
  confirm: () => Promise.resolve(false),
});

export function SweetAlertWrapper({ children }: { children: React.ReactNode }) {
  const contextValue: SweetAlertAPI = {
    alert: async (opts) => {
      await nativeAlert({ type: opts.type as any, title: opts.title, message: opts.message });
    },
    confirm: async (opts) => {
      return nativeConfirm({ type: opts.type as any, title: opts.title, message: opts.message, confirmText: opts.confirmText, cancelText: opts.cancelText });
    },
  };

  return (
    <SweetAlertContext.Provider value={contextValue}>
      {children}
    </SweetAlertContext.Provider>
  );
}

export const useSweetAlert = () => useContext(SweetAlertContext);
