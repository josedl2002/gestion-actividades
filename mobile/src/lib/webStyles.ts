import { COLORS, TYPOGRAPHY, SPACE, SHADOWS, RADIUS, TRANSITION } from './constants';

export const webLayout = {
  container: {
    display: 'flex' as const,
    height: '100vh' as const,
    overflow: 'hidden' as const,
    fontFamily: '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif',
  },
  sidebar: {
    width: 240,
    minWidth: 240,
    background: COLORS.primary,
    color: COLORS.background,
    display: 'flex' as const,
    flexDirection: 'column' as const,
    transition: `width ${TRANSITION.normal} ease, min-width ${TRANSITION.normal} ease`,
    overflow: 'hidden' as const,
    borderRight: `1px solid ${COLORS.primaryDark}`,
  },
  sidebarCollapsed: {
    width: 64,
    minWidth: 64,
  },
  main: {
    flex: 1,
    display: 'flex' as const,
    flexDirection: 'column' as const,
    overflow: 'hidden' as const,
    background: COLORS.background,
  },
  header: {
    height: 52,
    background: COLORS.surface,
    color: COLORS.text,
    display: 'flex' as const,
    alignItems: 'center' as const,
    padding: `0 ${SPACE[6]}px`,
    gap: SPACE[4],
    borderBottom: `1px solid ${COLORS.border}`,
    zIndex: 10,
  },
  content: {
    flex: 1,
    overflow: 'auto' as const,
    padding: SPACE[4],
  },
};

export const webSidebarItem = {
  base: {
    display: 'flex' as const,
    alignItems: 'center' as const,
    gap: SPACE[3],
    padding: `${SPACE[2] + 2}px ${SPACE[4]}px`,
    color: COLORS.textMuted,
    textDecoration: 'none',
    transition: `all ${TRANSITION.fast} ease`,
    cursor: 'pointer' as const,
    border: 'none',
    background: 'transparent',
    width: 'calc(100% - 16px)',
    textAlign: 'left' as const,
    fontSize: TYPOGRAPHY.md,
    borderRadius: RADIUS.lg,
    margin: `${SPACE[1] / 2}px ${SPACE[2]}px`,
    minHeight: 44,
  },
  active: {
    background: COLORS.info,
    color: COLORS.background,
    fontWeight: 500,
  },
  icon: {
    fontSize: TYPOGRAPHY.xl,
    width: 24,
    textAlign: 'center' as const,
    flexShrink: 0,
  },
  label: {
    whiteSpace: 'nowrap' as const,
    overflow: 'hidden' as const,
    textOverflow: 'ellipsis' as const,
  },
};

export const webCard = {
  container: {
    background: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACE[4],
    boxShadow: SHADOWS.sm,
    transition: `box-shadow ${TRANSITION.fast} ease, transform ${TRANSITION.fast} ease`,
    cursor: 'pointer' as const,
    border: `1px solid ${COLORS.border}`,
    outline: 'none',
  },
  containerHover: {
    boxShadow: SHADOWS.md,
    transform: 'translateY(-2px)',
  },
  containerFocus: {
    boxShadow: `0 0 0 3px rgba(17,24,39,0.12)`,
  },
  header: {
    display: 'flex' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'flex-start' as const,
    marginBottom: SPACE[2],
  },
  title: {
    fontSize: TYPOGRAPHY.md,
    fontWeight: 500,
    color: COLORS.text,
    lineHeight: 1.4,
  },
  badge: {
    padding: `2px ${SPACE[2]}px`,
    borderRadius: RADIUS.full,
    fontSize: TYPOGRAPHY.xs,
    fontWeight: 500,
    color: COLORS.surface,
    flexShrink: 0,
  },
  description: {
    fontSize: TYPOGRAPHY.sm,
    color: COLORS.textSecondary,
    lineHeight: 1.5,
    display: '-webkit-box' as const,
    WebkitLineClamp: 2,
    WebkitBoxOrient: 'vertical' as const,
    overflow: 'hidden' as const,
    marginBottom: SPACE[2],
  },
  meta: {
    fontSize: TYPOGRAPHY.sm,
    color: COLORS.textMuted,
    lineHeight: 1.4,
  },
  avatars: {
    display: 'flex' as const,
    alignItems: 'center' as const,
    gap: SPACE[1],
    marginTop: SPACE[2] + 2,
  },
  avatar: {
    width: 26,
    height: 26,
    borderRadius: 13,
    background: COLORS.primaryLight,
    color: COLORS.text,
    display: 'flex' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    fontSize: TYPOGRAPHY.xs,
    fontWeight: 500,
  },
  leftBorder: (color: string) => ({
    borderLeft: `3px solid ${color}`,
  }),
};

export const webModal = {
  overlay: {
    position: 'fixed' as const,
    inset: 0,
    background: COLORS.overlay,
    backdropFilter: 'blur(4px)',
    display: 'flex' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    zIndex: 1000,
    padding: SPACE[4],
  },
  content: {
    background: COLORS.surface,
    borderRadius: RADIUS.xl,
    width: '100%',
    maxWidth: 500,
    maxHeight: 'calc(100vh - 32px)',
    overflow: 'auto' as const,
    boxShadow: SHADOWS.xl,
  },
  header: {
    display: 'flex' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    padding: `${SPACE[4]}px ${SPACE[5]}px`,
    borderBottom: `1px solid ${COLORS.border}`,
  },
  title: {
    fontSize: TYPOGRAPHY.lg,
    fontWeight: 600,
    color: COLORS.text,
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    color: COLORS.textMuted,
    cursor: 'pointer' as const,
    padding: SPACE[1],
    borderRadius: RADIUS.md,
    display: 'flex' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    transition: `color ${TRANSITION.fast}, background ${TRANSITION.fast}`,
    minHeight: 32,
    minWidth: 32,
  },
  body: {
    padding: SPACE[5],
  },
  footer: {
    display: 'flex' as const,
    justifyContent: 'flex-end' as const,
    gap: SPACE[2] + 2,
    padding: `${SPACE[3]}px ${SPACE[5]}px`,
    borderTop: `1px solid ${COLORS.border}`,
  },
};

export const webForm = {
  group: {
    marginBottom: SPACE[4],
  },
  label: {
    fontSize: TYPOGRAPHY.base,
    fontWeight: 500,
    color: COLORS.text,
    marginBottom: SPACE[1] + 2,
    display: 'block' as const,
  },
  input: {
    width: '100%',
    padding: `${SPACE[2] + 1}px ${SPACE[3]}px`,
    border: `1px solid ${COLORS.border}`,
    borderRadius: RADIUS.lg,
    fontSize: TYPOGRAPHY.md,
    color: COLORS.text,
    background: COLORS.surface,
    outline: 'none',
    boxSizing: 'border-box' as const,
    transition: `border-color ${TRANSITION.fast}, box-shadow ${TRANSITION.fast}`,
  },
  inputFocus: {
    borderColor: COLORS.primary,
    boxShadow: '0 0 0 3px rgba(17,24,39,0.08)',
  },
  textarea: {
    width: '100%',
    padding: `${SPACE[2] + 1}px ${SPACE[3]}px`,
    border: `1px solid ${COLORS.border}`,
    borderRadius: RADIUS.lg,
    fontSize: TYPOGRAPHY.md,
    color: COLORS.text,
    background: COLORS.surface,
    outline: 'none',
    resize: 'vertical' as const,
    minHeight: 80,
    fontFamily: 'inherit',
    boxSizing: 'border-box' as const,
    transition: `border-color ${TRANSITION.fast}, box-shadow ${TRANSITION.fast}`,
  },
  errorInput: {
    borderColor: COLORS.error,
    background: COLORS.errorLight,
    boxShadow: '0 0 0 3px rgba(220,38,38,0.06)',
  },
  errorText: {
    color: COLORS.error,
    fontSize: TYPOGRAPHY.sm,
    marginTop: SPACE[1],
    marginBottom: SPACE[1],
  },
  select: {
    width: '100%',
    padding: `${SPACE[2] + 1}px ${SPACE[3]}px`,
    border: `1px solid ${COLORS.border}`,
    borderRadius: RADIUS.lg,
    fontSize: TYPOGRAPHY.md,
    color: COLORS.text,
    background: COLORS.surface,
    outline: 'none',
    cursor: 'pointer' as const,
    boxSizing: 'border-box' as const,
    transition: `border-color ${TRANSITION.fast}, box-shadow ${TRANSITION.fast}`,
  },
  requiredStar: {
    color: COLORS.error,
    marginLeft: 2,
  },
};

export const webButton = {
  primary: {
    background: COLORS.primary,
    color: COLORS.surface,
    border: 'none',
    borderRadius: RADIUS.lg,
    padding: `${SPACE[2] + 1}px ${SPACE[4] + 2}px`,
    fontSize: TYPOGRAPHY.base,
    fontWeight: 500,
    cursor: 'pointer' as const,
    transition: `background ${TRANSITION.fast}, transform 0.1s`,
    minHeight: 36,
  },
  secondary: {
    background: COLORS.surface,
    color: COLORS.text,
    border: `1px solid ${COLORS.border}`,
    borderRadius: RADIUS.lg,
    padding: `${SPACE[2] + 1}px ${SPACE[4] + 2}px`,
    fontSize: TYPOGRAPHY.base,
    fontWeight: 500,
    cursor: 'pointer' as const,
    transition: `background ${TRANSITION.fast}, transform 0.1s`,
    minHeight: 36,
  },
  danger: {
    background: COLORS.errorLight,
    color: COLORS.error,
    border: `1px solid ${COLORS.errorBorder}`,
    borderRadius: RADIUS.lg,
    padding: `${SPACE[2] + 1}px ${SPACE[4] + 2}px`,
    fontSize: TYPOGRAPHY.base,
    fontWeight: 500,
    cursor: 'pointer' as const,
    transition: `background ${TRANSITION.fast}, transform 0.1s`,
    minHeight: 36,
  },
  ghost: {
    background: 'transparent',
    color: COLORS.textSecondary,
    border: 'none',
    borderRadius: RADIUS.lg,
    padding: `${SPACE[2] + 1}px ${SPACE[4] + 2}px`,
    fontSize: TYPOGRAPHY.base,
    fontWeight: 500,
    cursor: 'pointer' as const,
    transition: `background ${TRANSITION.fast}, color ${TRANSITION.fast}`,
    minHeight: 36,
  },
  disabled: {
    opacity: 0.5,
    cursor: 'not-allowed' as const,
    transform: 'none',
  },
  icon: {
    background: 'transparent',
    border: 'none',
    color: COLORS.textMuted,
    cursor: 'pointer' as const,
    padding: SPACE[2],
    borderRadius: RADIUS.md,
    display: 'flex' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    transition: `color ${TRANSITION.fast}, background ${TRANSITION.fast}`,
    minHeight: 36,
    minWidth: 36,
  },
};

export const webTable = {
  header: {
    padding: `${SPACE[3]}px ${SPACE[4]}px`,
    textAlign: 'left' as const,
    fontSize: TYPOGRAPHY.xs,
    fontWeight: 500,
    color: COLORS.textSecondary,
    textTransform: 'uppercase' as const,
    letterSpacing: '0.05em',
  },
  cell: {
    padding: `${SPACE[3] + 2}px ${SPACE[4]}px`,
    fontSize: TYPOGRAPHY.base,
    color: COLORS.text,
  },
  row: {
    borderBottom: `1px solid ${COLORS.borderLight}`,
  },
  rowEven: {
    background: COLORS.surface,
  },
  rowOdd: {
    background: COLORS.background,
  },
};

export const webAnimations = {
  fadeIn: {
    animation: 'fadeIn 0.3s ease-out',
  },
  slideUp: {
    animation: 'slideUp 0.3s ease-out',
  },
  slideDown: {
    animation: 'slideDown 0.2s ease-out',
  },
  scaleIn: {
    animation: 'scaleIn 0.2s ease-out',
  },
  pulse: {
    animation: 'pulse 2s ease-in-out infinite',
  },
  keyframes: `
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes slideUp { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes slideDown { from { opacity: 0; transform: translateY(-8px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes scaleIn { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
    @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.6; } }
    @keyframes shimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }
  `,
};
