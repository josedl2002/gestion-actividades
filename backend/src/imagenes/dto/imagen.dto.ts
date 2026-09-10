import { IsString, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class CreateImagenDto {
  @ApiPropertyOptional({ example: 'Foto del avance' })
  @IsOptional()
  @IsString()
  descripcion?: string;
}
