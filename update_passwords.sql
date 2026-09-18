-- ============================================================
-- Script SQL: Actualizar contraseñas de usuarios existentes
-- para que cumplan con las reglas de validación:
-- mínimo 10 caracteres, 1 mayúscula, 1 minúscula, 1 carácter especial
-- ============================================================

-- Contraseñas nuevas (plaintext → bcrypt hash)
-- admin@sistema.com      → Admin@12345
-- encargado@sistema.com  → Encargado@12
-- trabajador@sistema.com → Trabajador@1

UPDATE usuarios
SET password_hash = '$2b$12$xc436gKxGDqS/EE9SP63ueh.eVw8PVaF6.oMbt4QtIQniP3N6wrwO'
WHERE email = 'admin@sistema.com';

UPDATE usuarios
SET password_hash = '$2b$12$ZtPYL374l89QMDY0wQ1qJe/bF2k.V0l9qPGa45g5SRU02fLrUhBLO'
WHERE email = 'encargado@sistema.com';

UPDATE usuarios
SET password_hash = '$2b$12$pGG.F6iODfFyXYvgMfx3H.GOEx2e56lGmLLnIlnA7TRQqizuGQlFy'
WHERE email = 'trabajador@sistema.com';
