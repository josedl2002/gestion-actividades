import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import Logo from '../components/Logo';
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

  const handleEmailChange = (value: string) => {
    setEmail(value);
    setServerError('');
    if (touched.email) setEmailError(validateEmail(value));
  };

  const handlePasswordChange = (value: string) => {
    setPassword(value);
    setServerError('');
    if (touched.password) setPasswordError(validatePassword(value));
  };

  const handleBlur = (field: 'email' | 'password') => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    if (field === 'email') setEmailError(validateEmail(email));
    if (field === 'password') setPasswordError(validatePassword(password));
  };

  const isFormValid =
    email.trim() !== '' &&
    password !== '' &&
    EMAIL_REGEX.test(email) &&
    password.length >= 6;

  const handleLogin = async () => {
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
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.card}>
          <View style={{ alignItems: 'center', marginBottom: 16 }}>
            <Logo size={70} />
          </View>
          <Text style={styles.title}>Gestión de Actividades</Text>
          <Text style={styles.subtitle}>Inicia sesión para continuar</Text>

          <Text style={styles.label}>Email</Text>
          <TextInput
            style={[styles.input, touched.email && emailError ? styles.inputError : null]}
            placeholder="tu@email.com"
            placeholderTextColor={COLORS.textMuted}
            value={email}
            onChangeText={handleEmailChange}
            onBlur={() => handleBlur('email')}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!loading}
          />
          {touched.email && emailError ? (
            <Text style={styles.errorText}>{emailError}</Text>
          ) : null}

          <Text style={styles.label}>Contraseña</Text>
          <TextInput
            style={[styles.input, touched.password && passwordError ? styles.inputError : null]}
            placeholder="Mínimo 6 caracteres"
            placeholderTextColor={COLORS.textMuted}
            value={password}
            onChangeText={handlePasswordChange}
            onBlur={() => handleBlur('password')}
            secureTextEntry
            editable={!loading}
          />
          {touched.password && passwordError ? (
            <Text style={styles.errorText}>{passwordError}</Text>
          ) : null}

          {serverError ? (
            <View style={styles.serverErrorBox}>
              <Text style={styles.serverErrorText}>{serverError}</Text>
            </View>
          ) : null}

          <TouchableOpacity
            style={[styles.button, (!isFormValid || loading) && styles.buttonDisabled]}
            onPress={handleLogin}
            disabled={!isFormValid || loading}
          >
            {loading ? (
              <ActivityIndicator color={COLORS.surface} />
            ) : (
              <Text style={styles.buttonText}>Iniciar Sesión</Text>
            )}
          </TouchableOpacity>

          <View style={styles.hintBox}>
            <Text style={styles.hintTitle}>Credenciales de prueba:</Text>
            <Text style={styles.hintText}>Admin: admin@sistema.com / admin123</Text>
            <Text style={styles.hintText}>Encargado: encargado@sistema.com / encargado123</Text>
            <Text style={styles.hintText}>Trabajador: trabajador@sistema.com / trabajador123</Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.primary },
  scrollContent: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 28,
    elevation: 8,
    shadowColor: COLORS.text,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
  },
  title: { fontSize: 26, fontWeight: 'bold', color: COLORS.primary, textAlign: 'center', marginBottom: 6 },
  subtitle: { fontSize: 15, color: COLORS.textSecondary, textAlign: 'center', marginBottom: 28 },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.textDark, marginBottom: 6, marginTop: 4 },
  input: {
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 13,
    fontSize: 16,
    color: COLORS.text,
    backgroundColor: COLORS.background,
  },
  inputError: {
    borderColor: COLORS.error,
    backgroundColor: COLORS.errorLight,
  },
  errorText: { color: COLORS.error, fontSize: 12, marginTop: 4, marginBottom: 4 },
  serverErrorBox: {
    backgroundColor: COLORS.errorLight,
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.errorBorder,
  },
  serverErrorText: { color: COLORS.error, fontSize: 13, textAlign: 'center' },
  button: {
    backgroundColor: COLORS.primary,
    borderRadius: 8,
    padding: 15,
    alignItems: 'center',
    marginTop: 16,
  },
  buttonDisabled: { backgroundColor: COLORS.primaryLight, opacity: 0.8 },
  buttonText: { color: COLORS.surface, fontSize: 16, fontWeight: '600' },
  hintBox: {
    marginTop: 24,
    padding: 12,
    backgroundColor: COLORS.background,
    borderRadius: 8,
  },
  hintTitle: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 4 },
  hintText: { fontSize: 11, color: COLORS.textMuted, lineHeight: 18 },
});
