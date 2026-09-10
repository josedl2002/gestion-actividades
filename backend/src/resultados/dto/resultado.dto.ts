import { IsString, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateResultadoDto {
  @ApiProperty({ example: 'Se completó la reparación de la tubería' })
  @IsString()
  resultado: string;

  @ApiPropertyOptional({ example: 'Se utilizaron materiales de alta calidad' })
  @IsOptional()
  @IsString()
  observacion?: string;
}

export class UpdateResultadoDto {
  @ApiPropertyOptional({ example: 'Resultado actualizado' })
  @IsOptional()
  @IsString()
  resultado?: string;

  @ApiPropertyOptional({ example: 'Observación actualizada' })
  @IsOptional()
  @IsString()
  observacion?: string;
}
