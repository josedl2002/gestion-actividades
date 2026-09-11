export const COLORS = {
  primary: '#111827',
  primaryLight: '#E5E7EB',
  primaryDark: '#030712',
  background: '#F9FAFB',
  surface: '#FFFFFF',
  error: '#DC2626',
  errorLight: '#FEF2F2',
  errorBorder: '#FECACA',
  success: '#059669',
  successLight: '#D1FAE5',
  successBorder: '#A7F3D0',
  warning: '#D97706',
  warningLight: '#FFFBEB',
  info: '#2563EB',
  infoLight: '#EFF6FF',
  text: '#111827',
  textSecondary: '#6B7280',
  textMuted: '#9CA3AF',
  border: '#E5E7EB',
  borderLight: '#F3F4F6',
  inputBg: '#F9FAFB',
  disabled: '#D1D5DB',
  overlay: 'rgba(0,0,0,0.4)',
} as const;

export const ESTADO_CONFIG = {
  PENDIENTE: { label: 'Pendiente', color: '#D97706' },
  EN_PROCESO: { label: 'En Proceso', color: '#2563EB' },
  COMPLETADA: { label: 'Completada', color: '#059669' },
  CANCELADA: { label: 'Cancelada', color: '#DC2626' },
} as const;

export const WORKER_FLOW = {
  PENDIENTE: ['EN_PROCESO'],
  EN_PROCESO: ['COMPLETADA'],
  COMPLETADA: [],
  CANCELADA: [],
} as const;

export const ROL_CONFIG = {
  ADMINISTRADOR: { label: 'Administrador', color: '#DC2626', bg: '#FEF2F2' },
  ENCARGADO: { label: 'Encargado', color: '#D97706', bg: '#FFFBEB' },
  TRABAJADOR: { label: 'Trabajador', color: '#059669', bg: '#D1FAE5' },
} as const;

export const ROL_LABELS = {
  ADMINISTRADOR: 'Administrador',
  ENCARGADO: 'Encargado',
  TRABAJADOR: 'Trabajador',
} as const;
