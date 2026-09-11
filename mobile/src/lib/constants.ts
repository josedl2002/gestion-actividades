export const COLORS = {
  primary: '#312E81',
  primaryLight: '#E0E7FF',
  primaryDark: '#1E1B4B',
  background: '#F8FAFC',
  surface: '#FFFFFF',
  error: '#EF4444',
  errorLight: '#FEF2F2',
  errorBorder: '#FECACA',
  success: '#10B981',
  successLight: '#D1FAE5',
  successBorder: '#A7F3D0',
  warning: '#F59E0B',
  warningLight: '#FFFBEB',
  info: '#4F46E5',
  infoLight: '#EEF2FF',
  text: '#1E293B',
  textDark: '#374151',
  textSecondary: '#64748B',
  textMuted: '#94A3B8',
  border: '#E2E8F0',
  borderLight: '#F1F5F9',
  inputBg: '#F8FAFC',
  disabled: '#CBD5E1',
  overlay: 'rgba(15,23,42,0.4)',
  surfaceDark: '#1F2937',
} as const;

export const ALERT_COLORS = {
  success: { color: COLORS.success, bg: COLORS.successLight, border: COLORS.successBorder, icon: '✓' },
  error: { color: COLORS.error, bg: COLORS.errorLight, border: COLORS.errorBorder, icon: '✕' },
  warning: { color: COLORS.warning, bg: COLORS.warningLight, border: '#FCD34D', icon: '!' },
  info: { color: COLORS.info, bg: COLORS.infoLight, border: '#C7D2FE', icon: 'i' },
} as const;

export const TYPOGRAPHY = {
  xs: 11,
  sm: 12,
  base: 13,
  md: 14,
  lg: 16,
  xl: 18,
  '2xl': 22,
  '3xl': 32,
} as const;

export const SPACE = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  7: 32,
  8: 40,
} as const;

export const SHADOWS = {
  sm: '0 1px 2px rgba(0,0,0,0.05)',
  md: '0 4px 12px rgba(0,0,0,0.08)',
  lg: '0 8px 24px rgba(0,0,0,0.08)',
  xl: '0 20px 60px rgba(0,0,0,0.15)',
} as const;

export const RADIUS = {
  sm: 4,
  md: 6,
  lg: 8,
  xl: 10,
  full: 9999,
} as const;

export const TRANSITION = {
  fast: '0.15s',
  normal: '0.2s',
  slow: '0.3s',
} as const;

export const ESTADO_CONFIG = {
  PENDIENTE: { label: 'Pendiente', color: '#F59E0B', bg: '#FFFBEB', icon: 'clock' as const },
  EN_PROCESO: { label: 'En Proceso', color: '#3B82F6', bg: '#EFF6FF', icon: 'activity' as const },
  COMPLETADA: { label: 'Completada', color: '#10B981', bg: '#D1FAE5', icon: 'check' as const },
  CANCELADA: { label: 'Cancelada', color: '#EF4444', bg: '#FEF2F2', icon: 'x' as const },
} as const;

export const WORKER_FLOW = {
  PENDIENTE: ['EN_PROCESO'],
  EN_PROCESO: ['COMPLETADA'],
  COMPLETADA: [],
  CANCELADA: [],
} as const;

export const ROL_CONFIG = {
  ADMINISTRADOR: { label: 'Administrador', color: '#EF4444', bg: '#FEF2F2' },
  ENCARGADO: { label: 'Encargado', color: '#F59E0B', bg: '#FFFBEB' },
  TRABAJADOR: { label: 'Trabajador', color: '#10B981', bg: '#D1FAE5' },
} as const;
