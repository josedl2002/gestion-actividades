import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { COLORS, TYPOGRAPHY, SPACE, RADIUS, TRANSITION } from '../../lib/constants';
import { webForm } from '../../lib/webStyles';
import { extractError } from '../../lib/errorHandler';
import { useToast } from '../web/Toast';
import Icon from '../Icon';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginForm() {
  const { login } = useAuth();
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [serverError, setServerError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState({ email: false, password: false });

  const validateEmail = (value: string) => {
    if (!value.trim()) return 'El email es obligatorio';
    if (!EMAIL_REGEX.test(value)) return 'Formato de email inválido';
    return '';
  };

  const isFormValid =
    email.trim() !== '' &&
    password !== '' &&
    EMAIL_REGEX.test(email);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const eErr = validateEmail(email);
    setEmailError(eErr);
    setTouched({ email: true, password: true });
    if (eErr) return;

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
    padding: `${SPACE[2] + 2}px ${SPACE[3]}px`,
    border: `1px solid ${hasError ? COLORS.error : COLORS.border}`,
    borderRadius: RADIUS.lg,
    fontSize: TYPOGRAPHY.md,
    color: COLORS.text,
    background: COLORS.surface,
    outline: 'none',
    boxSizing: 'border-box' as const,
    marginBottom: SPACE[1],
    transition: `border-color ${TRANSITION.fast}, box-shadow ${TRANSITION.fast}`,
  });

  return (
    <form onSubmit={handleLogin}>
      <label style={{ fontSize: TYPOGRAPHY.base, fontWeight: 500, color: COLORS.textDark, marginBottom: SPACE[1] + 2, display: 'block' }}>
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
        autoFocus
      />
      {touched.email && emailError && (
        <div style={{ color: COLORS.error, fontSize: TYPOGRAPHY.sm, marginBottom: SPACE[2] }}>{emailError}</div>
      )}

      <label style={{ fontSize: TYPOGRAPHY.base, fontWeight: 500, color: COLORS.textDark, marginBottom: SPACE[1] + 2, marginTop: SPACE[3] + 2, display: 'block' }}>
        Contraseña
      </label>
      <div style={{ position: 'relative' }}>
        <input
          type={showPassword ? 'text' : 'password'}
          placeholder="Tu contraseña"
          value={password}
          onChange={(e) => { setPassword(e.target.value); setServerError(''); }}
          style={{ ...inputStyle(false), paddingRight: 44 }}
          autoComplete="current-password"
        />
        <button
          type="button"
          onClick={() => setShowPassword(!showPassword)}
          aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          style={{
            position: 'absolute',
            right: 8,
            top: '50%',
            transform: 'translateY(-50%)',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            padding: 4,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon
            name={showPassword ? 'eye-off-outline' : 'eye-outline'}
            size={18}
            color={COLORS.textSecondary}
          />
        </button>
      </div>
      {serverError && (
        <div style={{
          background: COLORS.errorLight, border: `1px solid ${COLORS.errorBorder}`,
          borderRadius: RADIUS.lg, padding: SPACE[3], marginBottom: SPACE[4],
          color: COLORS.error, fontSize: TYPOGRAPHY.base, textAlign: 'center',
        }} role="alert" aria-live="polite">
          {serverError}
        </div>
      )}

      <button
        type="submit"
        disabled={!isFormValid || loading}
        style={{
          width: '100%', padding: `${SPACE[3] + 2}px`,
          background: isFormValid && !loading ? COLORS.primary : COLORS.disabled,
          color: COLORS.surface, border: 'none', borderRadius: RADIUS.lg,
          fontSize: TYPOGRAPHY.md, fontWeight: 500,
          cursor: isFormValid && !loading ? 'pointer' : 'not-allowed',
          marginTop: SPACE[2], transition: `all ${TRANSITION.normal}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: SPACE[2],
        }}
        aria-disabled={!isFormValid || loading}
      >
        {loading && (
          <span style={{
            width: 16, height: 16, border: '2px solid rgba(255,255,255,0.3)',
            borderTopColor: COLORS.surface, borderRadius: '50%',
            animation: 'spin 0.6s linear infinite',
          }} />
        )}
        {loading ? 'Iniciando sesión...' : 'Iniciar Sesión'}
      </button>

      <div style={{
        marginTop: SPACE[6], padding: SPACE[3] + 2, background: COLORS.background,
        borderRadius: RADIUS.lg, fontSize: TYPOGRAPHY.sm, border: `1px solid ${COLORS.border}`,
      }}>
        <div style={{ fontWeight: 500, color: COLORS.textSecondary }}>
          Contacta al administrador para obtener credenciales de acceso.
        </div>
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </form>
  );
}
