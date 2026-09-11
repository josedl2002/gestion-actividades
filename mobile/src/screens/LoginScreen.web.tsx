import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import Logo from '../components/Logo';
import Icon from '../components/Icon';
import { COLORS } from '../lib/constants';
import { useResponsive } from '../hooks/useResponsive';
import { extractError } from '../lib/errorHandler';
import { useToast } from '../components/web/Toast';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const features = [
  { icon: 'clipboard-outline' as const, text: 'Crear y gestionar actividades' },
  { icon: 'people-outline' as const, text: 'Asignar trabajadores' },
  { icon: 'stats-chart' as const, text: 'Registrar resultados' },
  { icon: 'camera' as const, text: 'Evidencia fotográfica' },
];

export default function LoginScreen() {
  const { login } = useAuth();
  const { isMobile } = useResponsive();
  const toast = useToast();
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
      const parsed = extractError(err);
      setServerError(parsed.message);
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = (hasError: boolean): React.CSSProperties => ({
    width: '100%',
    padding: '10px 12px',
    border: `1px solid ${hasError ? '#DC2626' : '#E5E7EB'}`,
    borderRadius: 8,
    fontSize: 14,
    color: '#111827',
    background: '#fff',
    outline: 'none',
    boxSizing: 'border-box' as const,
    marginBottom: 4,
    transition: 'border-color 0.15s, box-shadow 0.15s',
  });

  if (isMobile) {
    return (
      <div style={{
        minHeight: '100vh', background: '#fff',
        display: 'flex', flexDirection: 'column', justifyContent: 'center',
        padding: 24, fontFamily: '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif',
      }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <Logo size={56} />
          <h1 style={{ fontSize: 22, fontWeight: 600, color: '#111827', marginTop: 12, marginBottom: 4 }}>
            Gestión de Actividades
          </h1>
          <p style={{ fontSize: 13, color: '#6B7280' }}>Inicia sesión para continuar</p>
        </div>

        <form onSubmit={handleLogin}>
          <div style={{ marginBottom: 14 }}>
            <label style={{ fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 6, display: 'block' }}>Email</label>
            <input
              type="email"
              placeholder="tu@email.com"
              value={email}
              onChange={(e) => { setEmail(e.target.value); setServerError(''); }}
              onBlur={() => { setTouched(t => ({ ...t, email: true })); setEmailError(validateEmail(email)); }}
              style={inputStyle(touched.email && !!emailError)}
              autoComplete="email"
            />
            {touched.email && emailError && (
              <div style={{ color: '#DC2626', fontSize: 12, marginBottom: 8 }}>{emailError}</div>
            )}
          </div>

          <div style={{ marginBottom: 14 }}>
            <label style={{ fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 6, display: 'block' }}>Contraseña</label>
            <input
              type="password"
              placeholder="Mínimo 6 caracteres"
              value={password}
              onChange={(e) => { setPassword(e.target.value); setServerError(''); }}
              onBlur={() => { setTouched(t => ({ ...t, password: true })); setPasswordError(validatePassword(password)); }}
              style={inputStyle(touched.password && !!passwordError)}
              autoComplete="current-password"
            />
            {touched.password && passwordError && (
              <div style={{ color: '#DC2626', fontSize: 12, marginBottom: 8 }}>{passwordError}</div>
            )}
          </div>

          {serverError && (
            <div style={{
              background: '#FEF2F2', border: '1px solid #FECACA',
              borderRadius: 8, padding: 12, marginBottom: 16,
              color: '#991B1B', fontSize: 13, textAlign: 'center',
            }}>
              {serverError}
            </div>
          )}

          <button
            type="submit"
            disabled={!isFormValid || loading}
            style={{
              width: '100%', padding: 14,
              background: isFormValid && !loading ? '#111827' : '#D1D5DB',
              color: '#fff', border: 'none', borderRadius: 8,
              fontSize: 14, fontWeight: 500,
              cursor: isFormValid && !loading ? 'pointer' : 'not-allowed',
              marginTop: 8, transition: 'all 0.2s',
            }}
          >
            {loading ? 'Iniciando sesión...' : 'Iniciar Sesión'}
          </button>
        </form>

        <div style={{
          marginTop: 24, padding: 14, background: '#F9FAFB',
          borderRadius: 8, fontSize: 12, border: '1px solid #E5E7EB',
        }}>
          <div style={{ fontWeight: 500, color: '#6B7280', marginBottom: 6 }}>
            Contacta al administrador para obtener credenciales de acceso.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      display: 'flex', height: '100vh',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif',
    }}>
      <div style={{
        flex: 1, background: '#111827',
        display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center',
        padding: 48, color: '#F9FAFB',
      }}>
        <div style={{ maxWidth: 400, textAlign: 'center' }}>
          <div style={{ marginBottom: 24 }}>
            <Logo size={72} style={{ filter: 'drop-shadow(0 4px 12px rgba(0,0,0,0.3))' }} />
          </div>
          <h1 style={{ fontSize: 32, fontWeight: 600, marginBottom: 12, lineHeight: 1.2 }}>
            Gestión de Actividades
          </h1>
          <p style={{ fontSize: 15, opacity: 0.7, lineHeight: 1.5, marginBottom: 40 }}>
            Sistema de gestión de actividades para tu equipo de trabajo.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, textAlign: 'left' }}>
            {features.map((feature, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 14 }}>
                <div style={{
                  width: 36, height: 36, borderRadius: 8,
                  background: '#1F2937',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Icon name={feature.icon} size={18} color="#D1D5DB" />
                </div>
                <span style={{ opacity: 0.8 }}>{feature.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={{
        width: 480, display: 'flex', flexDirection: 'column',
        justifyContent: 'center', alignItems: 'center', padding: 48, background: '#fff',
      }}>
        <form onSubmit={handleLogin} style={{ width: '100%', maxWidth: 360 }}>
          <h2 style={{ fontSize: 22, fontWeight: 600, color: '#111827', marginBottom: 8 }}>
            Iniciar Sesión
          </h2>
          <p style={{ fontSize: 14, color: '#6B7280', marginBottom: 32 }}>
            Ingresa tus credenciales para continuar
          </p>

          <label style={{ fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 6, display: 'block' }}>
            Email
          </label>
          <input
            type="email"
            placeholder="tu@email.com"
            value={email}
            onChange={(e) => { setEmail(e.target.value); setServerError(''); }}
            onBlur={() => { setTouched(t => ({ ...t, email: true })); setEmailError(validateEmail(email)); }}
            style={inputStyle(touched.email && !!emailError)}
            autoComplete="email"
          />
          {touched.email && emailError && (
            <div style={{ color: '#DC2626', fontSize: 12, marginBottom: 8 }}>{emailError}</div>
          )}

          <label style={{ fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 6, marginTop: 12, display: 'block' }}>
            Contraseña
          </label>
          <input
            type="password"
            placeholder="Mínimo 6 caracteres"
            value={password}
            onChange={(e) => { setPassword(e.target.value); setServerError(''); }}
            onBlur={() => { setTouched(t => ({ ...t, password: true })); setPasswordError(validatePassword(password)); }}
            style={inputStyle(touched.password && !!passwordError)}
            autoComplete="current-password"
          />
          {touched.password && passwordError && (
            <div style={{ color: '#DC2626', fontSize: 12, marginBottom: 8 }}>{passwordError}</div>
          )}

          {serverError && (
            <div style={{
              background: '#FEF2F2', border: '1px solid #FECACA',
              borderRadius: 8, padding: 12, marginBottom: 16,
              color: '#991B1B', fontSize: 13, textAlign: 'center',
            }}>
              {serverError}
            </div>
          )}

          <button
            type="submit"
            disabled={!isFormValid || loading}
            style={{
              width: '100%', padding: 14,
              background: isFormValid && !loading ? '#111827' : '#D1D5DB',
              color: '#fff', border: 'none', borderRadius: 8,
              fontSize: 14, fontWeight: 500,
              cursor: isFormValid && !loading ? 'pointer' : 'not-allowed',
              marginTop: 8, transition: 'all 0.2s',
            }}
          >
            {loading ? 'Iniciando sesión...' : 'Iniciar Sesión'}
          </button>

          <div style={{
            marginTop: 24, padding: 14, background: '#F9FAFB',
            borderRadius: 8, fontSize: 12, border: '1px solid #E5E7EB',
          }}>
            <div style={{ fontWeight: 500, color: '#6B7280', marginBottom: 6 }}>
              Contacta al administrador para obtener credenciales de acceso.
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
