const PASSWORD_RULES = {
  minLength: 10,
  maxLength: 128,
} as const;

export function validatePassword(password: string, required = true): string {
  if (!password) {
    return required ? 'La contraseña es obligatoria' : '';
  }
  if (password.length < PASSWORD_RULES.minLength) {
    return `Mínimo ${PASSWORD_RULES.minLength} caracteres`;
  }
  if (password.length > PASSWORD_RULES.maxLength) {
    return `Máximo ${PASSWORD_RULES.maxLength} caracteres`;
  }
  if (!/[A-Z]/.test(password)) {
    return 'Debe contener al menos una mayúscula';
  }
  if (!/[a-z]/.test(password)) {
    return 'Debe contener al menos una minúscula';
  }
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?`~]/.test(password)) {
    return 'Debe contener al menos un carácter especial';
  }
  return '';
}

export function isPasswordValid(password: string): boolean {
  return validatePassword(password) === '';
}
