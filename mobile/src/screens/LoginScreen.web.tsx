import React from 'react';
import Logo from '../components/Logo';
import Icon from '../components/Icon';
import LoginForm from '../components/web/LoginForm';
import { COLORS, TYPOGRAPHY, SPACE, RADIUS } from '../lib/constants';
import { useResponsive } from '../hooks/useResponsive';

const features = [
  { icon: 'clipboard-outline' as const, text: 'Crear y gestionar actividades' },
  { icon: 'people-outline' as const, text: 'Asignar trabajadores' },
  { icon: 'stats-chart' as const, text: 'Registrar resultados' },
  { icon: 'camera' as const, text: 'Evidencia fotográfica' },
];

export default function LoginScreen() {
  const { isMobile } = useResponsive();

  if (isMobile) {
    return (
      <div style={{
        minHeight: '100vh', background: COLORS.surface,
        display: 'flex', flexDirection: 'column', justifyContent: 'center',
        padding: SPACE[6], fontFamily: '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif',
      }}>
        <div style={{ textAlign: 'center', marginBottom: SPACE[8] }}>
          <Logo size={56} />
          <h1 style={{ fontSize: TYPOGRAPHY['2xl'], fontWeight: 600, color: COLORS.text, marginTop: SPACE[3], marginBottom: SPACE[1] }}>
            Gestión de Actividades
          </h1>
          <p style={{ fontSize: TYPOGRAPHY.base, color: COLORS.textSecondary }}>Inicia sesión para continuar</p>
        </div>
        <LoginForm />
      </div>
    );
  }

  return (
    <div style={{
      display: 'flex', height: '100vh',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif',
    }}>
      <div style={{
        flex: 1, background: COLORS.primary,
        display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center',
        padding: SPACE[7], color: COLORS.background,
      }}>
        <div style={{ maxWidth: 400, textAlign: 'center' }}>
          <div style={{ marginBottom: SPACE[6] }}>
            <Logo size={72} style={{ filter: 'drop-shadow(0 4px 12px rgba(0,0,0,0.3))' }} />
          </div>
          <h1 style={{ fontSize: 32, fontWeight: 600, marginBottom: SPACE[3], lineHeight: 1.2 }}>
            Gestión de Actividades
          </h1>
          <p style={{ fontSize: 15, opacity: 0.7, lineHeight: 1.5, marginBottom: SPACE[6] }}>
            Sistema de gestión de actividades para tu equipo de trabajo.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: SPACE[3] + 2, textAlign: 'left' }}>
            {features.map((feature, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: SPACE[3], fontSize: TYPOGRAPHY.md }}>
                <div style={{
                  width: 36, height: 36, borderRadius: RADIUS.lg,
                  background: COLORS.surfaceDark,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Icon name={feature.icon} size={18} color={COLORS.textMuted} />
                </div>
                <span style={{ opacity: 0.8 }}>{feature.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={{
        width: 480, display: 'flex', flexDirection: 'column',
        justifyContent: 'center', alignItems: 'center', padding: SPACE[7], background: COLORS.surface,
      }}>
        <div style={{ width: '100%', maxWidth: 360 }}>
          <h2 style={{ fontSize: TYPOGRAPHY['2xl'], fontWeight: 600, color: COLORS.text, marginBottom: SPACE[2] }}>
            Iniciar Sesión
          </h2>
          <p style={{ fontSize: TYPOGRAPHY.md, color: COLORS.textSecondary, marginBottom: SPACE[8] }}>
            Ingresa tus credenciales para continuar
          </p>
          <LoginForm />
        </div>
      </div>
    </div>
  );
}
