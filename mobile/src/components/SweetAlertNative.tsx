import React, { useState, useEffect, useCallback } from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { COLORS, ALERT_COLORS } from '../lib/constants';

type AlertType = 'success' | 'error' | 'warning' | 'info' | 'danger';

interface AlertState {
  visible: boolean;
  type: AlertType;
  title: string;
  message: string;
  showCancel: boolean;
  confirmText: string;
  cancelText: string;
  loading: boolean;
  resolve: ((value: boolean) => void) | null;
}

const TYPE_CONFIG: Record<AlertType, { color: string; bg: string; icon: string }> = {
  success: { color: ALERT_COLORS.success.color, bg: ALERT_COLORS.success.bg, icon: ALERT_COLORS.success.icon },
  error: { color: ALERT_COLORS.error.color, bg: ALERT_COLORS.error.bg, icon: ALERT_COLORS.error.icon },
  warning: { color: ALERT_COLORS.warning.color, bg: ALERT_COLORS.warning.bg, icon: ALERT_COLORS.warning.icon },
  info: { color: ALERT_COLORS.info.color, bg: ALERT_COLORS.info.bg, icon: ALERT_COLORS.info.icon },
  danger: { color: ALERT_COLORS.error.color, bg: ALERT_COLORS.error.bg, icon: '⚠' },
};

let globalSetState: ((state: Partial<AlertState> & { visible: boolean }) => void) | null = null;

export function alert(opts: { type?: AlertType; title: string; message?: string }): Promise<void> {
  return new Promise((resolve) => {
    if (globalSetState) {
      globalSetState({
        visible: true,
        type: opts.type ?? 'info',
        title: opts.title,
        message: opts.message ?? '',
        showCancel: false,
        confirmText: 'Aceptar',
        cancelText: 'Cancelar',
        loading: false,
        resolve: () => resolve(),
      });
    } else {
      resolve();
    }
  });
}

export function confirm(opts: { type?: AlertType; title: string; message?: string; confirmText?: string; cancelText?: string }): Promise<boolean> {
  return new Promise((resolve) => {
    if (globalSetState) {
      globalSetState({
        visible: true,
        type: opts.type ?? 'warning',
        title: opts.title,
        message: opts.message ?? '',
        showCancel: true,
        confirmText: opts.confirmText ?? 'Confirmar',
        cancelText: opts.cancelText ?? 'Cancelar',
        loading: false,
        resolve,
      });
    } else {
      resolve(false);
    }
  });
}

const INITIAL: AlertState = {
  visible: false,
  type: 'info',
  title: '',
  message: '',
  showCancel: false,
  confirmText: 'Aceptar',
  cancelText: 'Cancelar',
  loading: false,
  resolve: null,
};

export default function SweetAlertNative() {
  const [state, setState] = useState<AlertState>(INITIAL);

  useEffect(() => {
    globalSetState = (s) => setState((prev) => ({ ...prev, ...s }));
    return () => { globalSetState = null; };
  }, []);

  const close = useCallback(() => {
    const resolve = state.resolve;
    setState(INITIAL);
    if (resolve) resolve(false);
  }, [state.resolve]);

  const handleConfirm = useCallback(() => {
    setState((prev) => ({ ...prev, loading: true }));
    const resolve = state.resolve;
    setTimeout(() => {
      setState(INITIAL);
      if (resolve) resolve(true);
    }, 150);
  }, [state.resolve]);

  if (!state.visible) return null;

  const config = TYPE_CONFIG[state.type];

  return (
    <Modal visible={state.visible} transparent animationType="fade" onRequestClose={close}>
      <View style={styles.overlay}>
        <View style={styles.popup}>
          <View style={[styles.iconCircle, { backgroundColor: config.bg }]}>
            <Text style={[styles.iconText, { color: config.color }]}>{config.icon}</Text>
          </View>
          <Text style={styles.title}>{state.title}</Text>
          {state.message ? <Text style={styles.message}>{state.message}</Text> : null}
          <View style={styles.buttonRow}>
            {state.showCancel && (
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={close}
                disabled={state.loading}
                activeOpacity={0.7}
              >
                <Text style={styles.cancelBtnText}>{state.cancelText}</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={[styles.confirmBtn, { backgroundColor: config.color }, state.loading && { opacity: 0.7 }]}
              onPress={handleConfirm}
              disabled={state.loading}
              activeOpacity={0.7}
            >
              {state.loading ? (
                <ActivityIndicator color={COLORS.surface} size="small" />
              ) : (
                <Text style={styles.confirmBtnText}>{state.confirmText}</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  popup: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    paddingVertical: 32,
    paddingHorizontal: 24,
    width: '100%',
    maxWidth: 340,
    alignItems: 'center',
    elevation: 8,
    shadowColor: COLORS.text,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  iconText: {
    fontSize: 32,
    fontWeight: '700',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  message: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.textSecondary,
  },
  confirmBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  confirmBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.surface,
  },
});
