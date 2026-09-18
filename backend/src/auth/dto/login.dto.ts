/**
 * DTO para el inicio de sesión.
 *
 * Define los datos que el cliente debe enviar para autenticarse.
 *
 * Ejemplo de body para POST /auth/login:
 * {
 *   "email": "admin@example.com",
 *   "password": "MiContraseña123"
 * }
 *
 * ¿Qué validaciones se aplican?
 * - email: Debe ser un email válido (decorador @IsEmail)
 * - password: Mínimo 6 caracteres (decorador @MinLength)
 *
 * Nota: La validación de complejidad de contraseña (mayúscula, número, etc.)
 * se aplica en el frontend y en el DTO de creación de usuario, pero NO aquí.
 * Esto es intencional: si un usuario ya tiene una contraseña creada con reglas
 * anteriores, no queremos bloquear su inicio de sesión.
 *
 * @property email - Email del usuario (obligatorio, formato válido)
 * @property password - Contraseña del usuario (obligatorio, mínimo 6 caracteres)
 */
import { IsEmail, IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({ example: 'admin@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'password123' })
  @IsString()
  @MinLength(6)
  password: string;
}
