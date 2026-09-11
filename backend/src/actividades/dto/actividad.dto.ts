import { IsString, IsOptional, IsDateString, IsIn, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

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

export class UpdateEstadoDto {
  @ApiProperty({ enum: ['PENDIENTE', 'EN_PROCESO', 'COMPLETADA', 'CANCELADA'] })
  @IsIn(['PENDIENTE', 'EN_PROCESO', 'COMPLETADA', 'CANCELADA'])
  estado: string;

  @ApiPropertyOptional({ example: 'Se completó satisfactoriamente' })
  @IsOptional()
  @IsString()
  motivo?: string;
}
