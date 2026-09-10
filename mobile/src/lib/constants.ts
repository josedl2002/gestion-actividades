export const COLORS = {
  primary: '#1565C0',
  primaryLight: '#BBDEFB',
  primaryDark: '#0D47A1',
  background: '#F5F5F5',
  surface: '#FFFFFF',
  error: '#F44336',
  errorLight: '#FFEBEE',
  errorBorder: '#FFCDD2',
  success: '#4CAF50',
  warning: '#FF9800',
  info: '#2196F3',
  text: '#212121',
  textSecondary: '#757575',
  textMuted: '#9E9E9E',
  border: '#E0E0E0',
  borderLight: '#EEEEEE',
  inputBg: '#FAFAFA',
  disabled: '#BBDEFB',
  overlay: 'rgba(0,0,0,0.5)',
} as const;

export const ESTADO_CONFIG = {
  PENDIENTE: { label: 'Pendiente', color: '#FF9800' },
  EN_PROCESO: { label: 'En Proceso', color: '#2196F3' },
  COMPLETADA: { label: 'Completada', color: '#4CAF50' },
  CANCELADA: { label: 'Cancelada', color: '#F44336' },
} as const;

export const WORKER_FLOW = {
  PENDIENTE: ['EN_PROCESO'],
  EN_PROCESO: ['COMPLETADA'],
  COMPLETADA: [],
  CANCELADA: [],
} as const;

export const ROL_CONFIG = {
  ADMINISTRADOR: { label: 'Administrador', color: '#F44336' },
  ENCARGADO: { label: 'Encargado', color: '#FF9800' },
  TRABAJADOR: { label: 'Trabajador', color: '#4CAF50' },
} as const;

export const ROL_LABELS = {
  ADMINISTRADOR: 'Administrador',
  ENCARGADO: 'Encargado',
  TRABAJADOR: 'Trabajador',
} as const;
