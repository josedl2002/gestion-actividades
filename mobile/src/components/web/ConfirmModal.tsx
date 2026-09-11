import React from 'react';
import WebModal from './WebModal';
import { COLORS } from '../../lib/constants';

type ConfirmVariant = 'danger' | 'warning' | 'info';

interface ConfirmModalProps {
  visible: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: ConfirmVariant;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

const VARIANT_CONFIG: Record<ConfirmVariant, { color: string; bg: string; hoverBg: string; icon: string }> = {
  danger: { color: COLORS.error, bg: COLORS.error, hoverBg: '#B71C1C', icon: '⚠' },
  warning: { color: '#E65100', bg: COLORS.warning, hoverBg: '#F57C00', icon: '!' },
  info: { color: COLORS.primary, bg: COLORS.primary, hoverBg: COLORS.primaryDark, icon: 'i' },
};

export default function ConfirmModal({
  visible,
  title,
  message,
  confirmText = 'Confirmar',
  cancelText = 'Cancelar',
  variant = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  const config = VARIANT_CONFIG[variant];

  return (
    <WebModal
      visible={visible}
      title={title}
      onClose={onCancel}
      size="sm"
      loading={loading}
      footer={
        <>
          <button
            onClick={onCancel}
            disabled={loading}
            style={{
              padding: '8px 16px',
              background: COLORS.background,
              border: 'none',
              borderRadius: 6,
              fontSize: 13,
              fontWeight: 500,
              color: COLORS.textSecondary,
              cursor: loading ? 'not-allowed' : 'pointer',
              transition: 'background 0.15s',
            }}
          >
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            style={{
              padding: '8px 16px',
              background: loading ? COLORS.disabled : config.bg,
              border: 'none',
              borderRadius: 6,
              fontSize: 13,
              fontWeight: 600,
              color: COLORS.surface,
              cursor: loading ? 'not-allowed' : 'pointer',
              transition: 'background 0.15s',
            }}
          >
            {loading ? 'Procesando...' : confirmText}
          </button>
        </>
      }
    >
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
        <div style={{
          width: 36,
          height: 36,
          borderRadius: 18,
          background: `${config.color}15`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 16,
          fontWeight: 700,
          color: config.color,
          flexShrink: 0,
        }}>
          {config.icon}
        </div>
        <p style={{ margin: 0, fontSize: 14, color: COLORS.textSecondary, lineHeight: 1.5 }}>
          {message}
        </p>
      </div>
    </WebModal>
  );
}
