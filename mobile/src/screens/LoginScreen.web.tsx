import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { COLORS } from '../lib/constants';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginScreen() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [serverError, setServerError] = useState('');
  const [touched, setTouched] = useState({ email: false, password: false });

  const validateEmail = (value: string) => {
    if (!value.trim()) return 'El email es obligatorio';
    if (!EMAIL_REGEX.test(value)) return 'Formato de email inválido';
    return '';
  };

  const validatePassword = (value: string) => {
    if (!value) return 'La contraseña es obligatoria';
    if (value.length < 6) return 'Mínimo 6 caracteres';
    return '';
  };

  const isFormValid =
    email.trim() !== '' &&
    password !== '' &&
    EMAIL_REGEX.test(email) &&
    password.length >= 6;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const eErr = validateEmail(email);
    const pErr = validatePassword(password);
    setEmailError(eErr);
    setPasswordError(pErr);
    setTouched({ email: true, password: true });
    if (eErr || pErr) return;

    setLoading(true);
    setServerError('');
    try {
      await login(email, password);
    } catch (err: any) {
      const msg =
        err.response?.data?.message?.[0] ||
        err.response?.data?.message ||
        'Credenciales inválidas';
      setServerError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      display: 'flex',
      height: '100vh',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    }}>
      <div style={{
        flex: 1,
        background: `linear-gradient(135deg, ${COLORS.primary} 0%, #0D47A1 100%)`,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 48,
        color: '#fff',
      }}>
        <div style={{ maxWidth: 400 }}>
          <h1 style={{ fontSize: 40, fontWeight: 800, marginBottom: 16, lineHeight: 1.1 }}>
            Gestión de Actividades
          </h1>
          <p style={{ fontSize: 18, opacity: 0.85, lineHeight: 1.5, marginBottom: 40 }}>
            Sistema de gestión de actividades estilo Jira para tu equipo de trabajo.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {[
              { icon: '📋', text: 'Crear y gestionar actividades' },
              { icon: '👥', text: 'Asignar trabajadores' },
              { icon: '📊', text: 'Registrar resultados' },
              { icon: '📷', text: 'Evidencia fotográfica' },
            ].map((feature, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 15 }}>
                <span style={{ fontSize: 20 }}>{feature.icon}</span>
                <span style={{ opacity: 0.9 }}>{feature.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={{
        width: 480,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 48,
        background: '#fff',
      }}>
        <form onSubmit={handleLogin} style={{ width: '100%', maxWidth: 360 }}>
          <h2 style={{ fontSize: 24, fontWeight: 700, color: COLORS.text, marginBottom: 8 }}>
            Iniciar Sesión
          </h2>
          <p style={{ fontSize: 14, color: COLORS.textSecondary, marginBottom: 32 }}>
            Ingresa tus credenciales para continuar
          </p>

          <label style={{ fontSize: 13, fontWeight: 600, color: '#424242', marginBottom: 6, display: 'block' }}>
            Email
          </label>
          <input
            type="email"
            placeholder="tu@email.com"
            value={email}
            onChange={(e) => { setEmail(e.target.value); setServerError(''); }}
            onBlur={() => { setTouched(t => ({ ...t, email: true })); setEmailError(validateEmail(email)); }}
            style={{
              width: '100%',
              padding: '12px 14px',
              border: `1.5px solid ${touched.email && emailError ? COLORS.error : COLORS.border}`,
              borderRadius: 8,
              fontSize: 15,
              color: COLORS.text,
              background: COLORS.inputBg,
              outline: 'none',
              boxSizing: 'border-box',
              marginBottom: 4,
            }}
          />
          {touched.email && emailError && (
            <div style={{ color: COLORS.error, fontSize: 12, marginBottom: 8 }}>{emailError}</div>
          )}

          <label style={{ fontSize: 13, fontWeight: 600, color: '#424242', marginBottom: 6, marginTop: 12, display: 'block' }}>
            Contraseña
          </label>
          <input
            type="password"
            placeholder="Mínimo 6 caracteres"
            value={password}
            onChange={(e) => { setPassword(e.target.value); setServerError(''); }}
            onBlur={() => { setTouched(t => ({ ...t, password: true })); setPasswordError(validatePassword(password)); }}
            style={{
              width: '100%',
              padding: '12px 14px',
              border: `1.5px solid ${touched.password && passwordError ? COLORS.error : COLORS.border}`,
              borderRadius: 8,
              fontSize: 15,
              color: COLORS.text,
              background: COLORS.inputBg,
              outline: 'none',
              boxSizing: 'border-box',
              marginBottom: 4,
            }}
          />
          {touched.password && passwordError && (
            <div style={{ color: COLORS.error, fontSize: 12, marginBottom: 8 }}>{passwordError}</div>
          )}

          {serverError && (
            <div style={{
              background: COLORS.errorLight,
              border: `1px solid ${COLORS.errorBorder}`,
              borderRadius: 8,
              padding: 12,
              marginBottom: 16,
              color: '#C62828',
              fontSize: 13,
              textAlign: 'center',
            }}>
              {serverError}
            </div>
          )}

          <button
            type="submit"
            disabled={!isFormValid || loading}
            style={{
              width: '100%',
              padding: 14,
              background: isFormValid && !loading ? COLORS.primary : COLORS.disabled,
              color: '#fff',
              border: 'none',
              borderRadius: 8,
              fontSize: 16,
              fontWeight: 600,
              cursor: isFormValid && !loading ? 'pointer' : 'not-allowed',
              marginTop: 8,
              transition: 'background 0.15s',
            }}
          >
            {loading ? 'Iniciando sesión...' : 'Iniciar Sesión'}
          </button>

          <div style={{
            marginTop: 24,
            padding: 14,
            background: '#F5F5F5',
            borderRadius: 8,
            fontSize: 12,
          }}>
            <div style={{ fontWeight: 600, color: COLORS.textSecondary, marginBottom: 6 }}>
              Credenciales de prueba:
            </div>
            <div style={{ color: COLORS.textMuted, lineHeight: 1.6 }}>
              Admin: admin@sistema.com / admin123<br />
              Encargado: encargado@sistema.com / encargado123<br />
              Trabajador: trabajador@sistema.com / trabajador123
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
