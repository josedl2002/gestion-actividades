/**
 * DTOs (Data Transfer Objects) de resultados de actividades.
 *
 * ¿Qué es un resultado?
 * Es el informe o resumen que el trabajador escribe cuando completa
 * una actividad. Contiene qué se hizo y observaciones adicionales.
 *
 * Ejemplo de body para POST /actividades/:id/resultados:
 * {
 *   "resultado": "Se completó la reparación de la tubería",
 *   "observacion": "Se utilizaron materiales de alta calidad"
 * }
 *
 * @see resultado.entity.ts - Entidad de Prisma
 */
import { IsString, IsOptional, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * DTO para crear un nuevo resultado.
 *
 * @property resultado - Texto con el resultado de la actividad (obligatorio, máx. 2000 chars)
 * @property observacion - Observación adicional (opcional, máx. 2000 chars)
 */
export class CreateResultadoDto {
  @ApiProperty({ example: 'Se completó la reparación de la tubería' })
  @IsString()
  @MaxLength(2000)
  resultado: string;

  @ApiPropertyOptional({ example: 'Se utilizaron materiales de alta calidad' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  observacion?: string;
}

/**
 * DTO para actualizar un resultado existente.
 *
 * Todos los campos son opcionales (PATCH).
 * Solo se actualizan los campos enviados.
 *
 * @property resultado - Texto actualizado del resultado (máx. 2000 chars)
 * @property observacion - Observación actualizada (máx. 2000 chars)
 */
export class UpdateResultadoDto {
  @ApiPropertyOptional({ example: 'Resultado actualizado' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  resultado?: string;

  @ApiPropertyOptional({ example: 'Observación actualizada' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  observacion?: string;
}
