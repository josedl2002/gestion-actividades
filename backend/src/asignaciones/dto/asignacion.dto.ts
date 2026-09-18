/**
 * DTO para asignar trabajadores a una actividad.
 *
 * Este DTO permite dos formas de asignar trabajadores:
 * 1. Uno por uno: enviando trabajador_id (un solo ID)
 * 2. Varios a la vez: enviando trabajador_ids (array de IDs)
 *
 * ¿Por qué dos formas?
 * - Para asignar un solo trabajador, es más cómodo enviar un solo ID
 * - Para asignar varios, es más eficiente enviar un array
 * - La validación @ValidateIf asegura que se envíe UNO u OTRO, no ambos
 *
 * Ejemplo de body para POST /actividades/:id/trabajadores:
 * Opción A: { "trabajador_id": 1 }
 * Opción B: { "trabajador_ids": [1, 2, 3] }
 *
 * @property trabajador_id - ID de un solo trabajador (opcional si se usa trabajador_ids)
 * @property trabajador_ids - Array de IDs de trabajadores (opcional si se usa trabajador_id)
 */
import { IsNumber, IsArray, ValidateIf, IsNotEmpty } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AsignarTrabajadorDto {
  /**
   * ID de un solo trabajador a asignar.
   * Obligatorio si no se envía trabajador_ids.
   */
  @ApiPropertyOptional({ example: 1 })
  @ValidateIf((o) => !o.trabajador_ids || o.trabajador_ids.length === 0)
  @IsNotEmpty({ message: 'Debe enviar trabajador_id o trabajador_ids' })
  @IsNumber()
  trabajador_id?: number;

  /**
   * Array de IDs de trabajadores a asignar.
   * Obligatorio si no se envía trabajador_id.
   */
  @ApiPropertyOptional({ example: [1, 2, 3] })
  @ValidateIf((o) => !o.trabajador_id)
  @IsNotEmpty({ message: 'Debe enviar trabajador_id o trabajador_ids' })
  @IsArray()
  @IsNumber({}, { each: true })
  trabajador_ids?: number[];
}
