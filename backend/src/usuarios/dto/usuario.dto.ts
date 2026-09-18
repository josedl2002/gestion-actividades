/**
 * DTOs (Data Transfer Objects) de usuarios.
 *
 * Define las reglas de validación para crear y actualizar usuarios.
 *
 * Reglas de contraseña (alineadas con el frontend):
 * - Mínimo 10 caracteres
 * - Máximo 128 caracteres
 * - Al menos 1 letra mayúscula
 * - Al menos 1 letra minúscula
 * - Al menos 1 carácter especial
 *
 * ¿Por qué 128 caracteres de máximo?
 * Para prevenir ataques de denegación de servicio (DoS) donde un atacante
 * envía contraseñas extremadamente largas que consumen memoria/CPU al hashear.
 *
 * Roles válidos:
 * - ADMINISTRADOR: Acceso total al sistema
 * - ENCARGADO: Puede crear y gestionar actividades
 * - TRABAJADOR: Puede ver y completar actividades asignadas
 *
 * @see passwordValidation.ts (frontend) - Mismas reglas en el cliente
 * @see auth.service.ts - Validación en login (solo MinLength 6, sin complejidad)
 */
import { IsString, IsEmail, IsOptional, IsBoolean, MinLength, IsIn, MaxLength, Matches } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * DTO para crear un nuevo usuario.
 *
 * Todos los campos son obligatorios excepto si se especifica lo contrario.
 *
 * Ejemplo de body para POST /usuarios:
 * {
 *   "nombre": "Juan",
 *   "apellido": "Pérez",
 *   "email": "juan@example.com",
 *   "password": "MyP@ssw0rd",
 *   "rol": "TRABAJADOR"
 * }
 *
 * @property nombre - Nombre del usuario (obligatorio, máx. 100 caracteres)
 * @property apellido - Apellido del usuario (obligatorio, máx. 100 caracteres)
 * @property email - Email único del usuario (obligatorio, formato válido)
 * @property password - Contraseña (obligatorio, 10-128 chars, 1 mayúscula, 1 número)
 * @property rol - Rol del usuario (obligatorio: ADMINISTRADOR, ENCARGADO o TRABAJADOR)
 */
export class CreateUsuarioDto {
  @ApiProperty({ example: 'Juan' })
  @IsString()
  @MaxLength(100)
  nombre: string;

  @ApiProperty({ example: 'Pérez' })
  @IsString()
  @MaxLength(100)
  apellido: string;

  @ApiProperty({ example: 'juan@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'MyP@ssw0rd' })
  @IsString()
  @MinLength(10, { message: 'La contraseña debe tener al menos 10 caracteres' })
  @MaxLength(128)
  @Matches(/^(?=.*[A-Z]).*$/, { message: 'La contraseña debe contener al menos una mayúscula' })
  @Matches(/^(?=.*[a-z]).*$/, { message: 'La contraseña debe contener al menos una minúscula' })
  @Matches(/^(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?`~]).*$/, { message: 'La contraseña debe contener al menos un carácter especial' })
  password: string;

  @ApiProperty({ enum: ['ADMINISTRADOR', 'ENCARGADO', 'TRABAJADOR'] })
  @IsIn(['ADMINISTRADOR', 'ENCARGADO', 'TRABAJADOR'])
  rol: string;
}

/**
 * DTO para actualizar un usuario existente.
 *
 * Todos los campos son opcionales (PATCH).
 * Solo se actualizan los campos enviados.
 *
 * Nota: Si se actualiza la contraseña, se hashea automáticamente con bcrypt.
 * Si se cambia el email, se verifica que no esté en uso por otro usuario.
 *
 * @property nombre - Nombre actualizado (máx. 100 caracteres)
 * @property apellido - Apellido actualizado (máx. 100 caracteres)
 * @property email - Email actualizado (debe ser único)
 * @property password - Nueva contraseña (10-128 chars, 1 mayúscula, 1 número)
 * @property rol - Rol actualizado (ADMINISTRADOR, ENCARGADO o TRABAJADOR)
 * @property activo - Estado del usuario (true = activo, false = desactivado)
 */
export class UpdateUsuarioDto {
  @ApiPropertyOptional({ example: 'Juan' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  nombre?: string;

  @ApiPropertyOptional({ example: 'Pérez' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  apellido?: string;

  @ApiPropertyOptional({ example: 'juan@example.com' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ example: 'NewP@ssw0rd' })
  @IsOptional()
  @IsString()
  @MinLength(10, { message: 'La contraseña debe tener al menos 10 caracteres' })
  @MaxLength(128)
  @Matches(/^(?=.*[A-Z]).*$/, { message: 'La contraseña debe contener al menos una mayúscula' })
  @Matches(/^(?=.*[a-z]).*$/, { message: 'La contraseña debe contener al menos una minúscula' })
  @Matches(/^(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?`~]).*$/, { message: 'La contraseña debe contener al menos un carácter especial' })
  password?: string;

  @ApiPropertyOptional({ enum: ['ADMINISTRADOR', 'ENCARGADO', 'TRABAJADOR'] })
  @IsOptional()
  @IsIn(['ADMINISTRADOR', 'ENCARGADO', 'TRABAJADOR'])
  rol?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}
