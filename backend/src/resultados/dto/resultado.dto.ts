import { IsString, IsOptional, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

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
