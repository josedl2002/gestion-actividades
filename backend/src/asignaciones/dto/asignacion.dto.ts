import { IsNumber, IsArray, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AsignarTrabajadorDto {
  @ApiPropertyOptional({ example: 1 })
  @IsNumber()
  @IsOptional()
  trabajador_id?: number;

  @ApiPropertyOptional({ example: [1, 2, 3] })
  @IsArray()
  @IsNumber({}, { each: true })
  @IsOptional()
  trabajador_ids?: number[];
}
