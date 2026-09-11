import React, { useState, useCallback } from 'react';
import { webForm } from '../../lib/webStyles';
import { COLORS } from '../../lib/constants';

interface FormFieldProps {
  label: string;
  required?: boolean;
  error?: string;
  children: (props: {
    style: React.CSSProperties;
    onFocus: () => void;
    onBlur: () => void;
    focused: boolean;
  }) => React.ReactNode;
}

export function FormField({ label, required, error, children }: FormFieldProps) {
  const [focused, setFocused] = useState(false);

  return (
    <div style={webForm.group}>
      <label style={webForm.label}>
        {label}
        {required && <span style={webForm.requiredStar}>*</span>}
      </label>
      {children({
        style: {
          ...(error ? webForm.errorInput : webForm.input),
          ...(focused && !error ? webForm.inputFocus : {}),
        },
        onFocus: () => setFocused(true),
        onBlur: () => setFocused(false),
        focused,
      })}
      {error && <div style={webForm.errorText}>{error}</div>}
    </div>
  );
}

interface UseFormValidation<T extends Record<string, any>> {
  values: T;
  errors: Partial<Record<keyof T, string>>;
  touched: Partial<Record<keyof T, boolean>>;
  handleChange: (field: keyof T) => (value: any) => void;
  handleBlur: (field: keyof T) => () => void;
  setFieldError: (field: keyof T, error: string) => void;
  resetErrors: () => void;
  hasErrors: boolean;
}

export function useFormValidation<T extends Record<string, any>>(
  initialValues: T,
  validate: (values: T) => Partial<Record<keyof T, string>>
): UseFormValidation<T> {
  const [values, setValues] = useState<T>(initialValues);
  const [errors, setErrors] = useState<Partial<Record<keyof T, string>>>({});
  const [touched, setTouched] = useState<Partial<Record<keyof T, boolean>>>({});

  const handleChange = useCallback(
    (field: keyof T) => (value: any) => {
      setValues((prev) => ({ ...prev, [field]: value }));
      if (touched[field]) {
        const newValues = { ...values, [field]: value };
        const newErrors = validate(newValues);
        setErrors((prev) => ({ ...prev, [field]: newErrors[field] }));
      }
    },
    [touched, values, validate]
  );

  const handleBlur = useCallback(
    (field: keyof T) => () => {
      setTouched((prev) => ({ ...prev, [field]: true }));
      const newErrors = validate(values);
      setErrors((prev) => ({ ...prev, [field]: newErrors[field] }));
    },
    [values, validate]
  );

  const setFieldError = useCallback((field: keyof T, error: string) => {
    setErrors((prev) => ({ ...prev, [field]: error }));
    setTouched((prev) => ({ ...prev, [field]: true }));
  }, []);

  const resetErrors = useCallback(() => {
    setErrors({});
    setTouched({});
  }, []);

  const hasErrors = Object.values(errors).some(Boolean);

  return { values, errors, touched, handleChange, handleBlur, setFieldError, resetErrors, hasErrors };
}
