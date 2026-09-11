import React, { createContext, useContext, useCallback } from 'react';
import { Alert, Platform } from 'react-native';

type ToastType = 'success' | 'error' | 'warning' | 'info';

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

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const showToast = useCallback((type: ToastType, message: string) => {
    const titles: Record<ToastType, string> = {
      success: 'Éxito',
      error: 'Error',
      warning: 'Advertencia',
      info: 'Información',
    };
    Alert.alert(titles[type], message, [{ text: 'OK' }]);
  }, []);

  const contextValue: ToastContextType = {
    success: (msg) => showToast('success', msg),
    error: (msg) => showToast('error', msg),
    warning: (msg) => showToast('warning', msg),
    info: (msg) => showToast('info', msg),
  };

  return (
    <ToastContext.Provider value={contextValue}>
      {children}
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
