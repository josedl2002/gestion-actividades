/**
 * DTO para crear una imagen asociada a una actividad.
 *
 * Este DTO es muy simple porque la imagen real se sube como archivo
 * (multipart/form-data), no como JSON. Este DTO solo captura la
 * descripción opcional de la imagen.
 *
 * Ejemplo de body para POST /actividades/:id/imagenes:
 * multipart/form-data:
 *   - imagen: archivo.jpg (campo "file" en el controller)
 *   - descripcion: "Foto del avance" (campo "body" en el controller)
 *
 * @property descripcion - Descripción de la imagen (opcional, ej: "Foto del avance")
 */
import { IsString, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class CreateImagenDto {
  @ApiPropertyOptional({ example: 'Foto del avance' })
  @IsOptional()
  @IsString()
  descripcion?: string;
}
