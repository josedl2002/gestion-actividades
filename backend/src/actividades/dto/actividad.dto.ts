/**
 * DTOs (Data Transfer Objects) de actividades.
 *
 * ¿Qué es un DTO?
 * Es una clase que define la estructura de los datos que el cliente
 * debe enviar al backend. NestJS usa estos DTOs para:
 * 1. Validar que los datos cumplan las reglas (decoradores de class-validator)
 * 2. Documentar la API automáticamente (decoradores de Swagger)
 *
 * ¿Por qué no usar interfaces de TypeScript?
 * Las interfaces de TypeScript desaparecen en tiempo de ejecución (compilación).
 * Los DTOs usan decoradores que se ejecutan en runtime, permitiendo validación
 * automática y generación de documentación Swagger.
 *
 * Este archivo define 3 DTOs:
 * - CreateActividadDto: Para crear nuevas actividades
 * - UpdateActividadDto: Para actualizar actividades existentes
 * - UpdateEstadoDto: Para cambiar el estado de una actividad
 */
import { IsString, IsOptional, IsDateString, IsIn, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * DTO para crear una nueva actividad.
 *
 * Campos obligatorios: titulo y fecha_inicio
 * Campos opcionales: descripcion, ubicacion, fecha_fin
 *
 * Ejemplo de body para POST /actividades:
 * {
 *   "titulo": "Reparación de tubería",
 *   "fecha_inicio": "2024-01-15",
 *   "ubicacion": "Edificio A, Piso 3",
 *   "descripcion": "Reparar fuga en tubería principal"
 * }
 *
 * @property titulo - Nombre de la actividad (máx. 200 caracteres, obligatorio)
 * @property descripcion - Descripción detallada (opcional, sin límite)
 * @property ubicacion - Ubicación física (máx. 255 caracteres, opcional)
 * @property fecha_inicio - Fecha de inicio en formato YYYY-MM-DD (obligatorio)
 * @property fecha_fin - Fecha de finalización en formato YYYY-MM-DD (opcional)
 */
export class CreateActividadDto {
  @ApiProperty({ example: 'Reparación de tubería' })
  @IsString()
  @MaxLength(200)
  titulo: string;

  @ApiPropertyOptional({ example: 'Reparar fuga en tubería principal' })
  @IsOptional()
  @IsString()
  descripcion?: string;

  @ApiPropertyOptional({ example: 'Edificio A, Piso 3' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  ubicacion?: string;

  @ApiProperty({ example: '2024-01-15' })
  @IsDateString()
  fecha_inicio: string;

  @ApiPropertyOptional({ example: '2024-01-20' })
  @IsOptional()
  @IsDateString()
  fecha_fin?: string;
}

/**
 * DTO para actualizar una actividad existente.
 *
 * Todos los campos son opcionales (PATCH).
 * Solo se actualizan los campos enviados.
 *
 * Nota: El estado NO se actualiza con este DTO. Para eso existe UpdateEstadoDto.
 * Esto es porque cambiar de estado tiene reglas de negocio diferentes
 * (solo ciertas transiciones son válidas según el rol del usuario).
 *
 * @property titulo - Nombre actualizado (máx. 200 caracteres)
 * @property descripcion - Descripción actualizada
 * @property ubicacion - Ubicación actualizada (máx. 255 caracteres)
 * @property fecha_inicio - Fecha de inicio actualizada
 * @property fecha_fin - Fecha de finalización actualizada
 */
export class UpdateActividadDto {
  @ApiPropertyOptional({ example: 'Reparación de tubería actualizada' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  titulo?: string;

  @ApiPropertyOptional({ example: 'Descripción actualizada' })
  @IsOptional()
  @IsString()
  descripcion?: string;

  @ApiPropertyOptional({ example: 'Edificio B, Piso 1' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  ubicacion?: string;

  @ApiPropertyOptional({ example: '2024-01-16' })
  @IsOptional()
  @IsDateString()
  fecha_inicio?: string;

  @ApiPropertyOptional({ example: '2024-01-25' })
  @IsOptional()
  @IsDateString()
  fecha_fin?: string;
}

/**
 * DTO para cambiar el estado de una actividad.
 *
 * Este DTO se usa en el endpoint PATCH /actividades/:id/estado.
 * A diferencia de UpdateActividadDto, este solo acepta un nuevo estado.
 *
 * Estados válidos: PENDIENTE, EN_PROCESO, COMPLETADA, CANCELADA
 *
 * Reglas de negocio (en actividades.service.ts):
 * - TRABAJADOR: Solo puede avanzar (PENDIENTE → EN_PROCESO → COMPLETADA)
 * - ENCARGADO: Puede mover a cualquier estado (excepto reactivar CANCELADA)
 * - ADMINISTRADOR: Puede mover a cualquier estado sin restricciones
 *
 * @property estado - Nuevo estado de la actividad (obligatorio, uno de los 4 valores válidos)
 * @property motivo - Razón del cambio de estado (opcional, útil para auditoría)
 */
export class UpdateEstadoDto {
  @ApiProperty({ enum: ['PENDIENTE', 'EN_PROCESO', 'COMPLETADA', 'CANCELADA'] })
  @IsIn(['PENDIENTE', 'EN_PROCESO', 'COMPLETADA', 'CANCELADA'])
  estado: string;

  @ApiPropertyOptional({ example: 'Se completó satisfactoriamente' })
  @IsOptional()
  @IsString()
  motivo?: string;
}
