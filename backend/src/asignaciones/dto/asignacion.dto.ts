import { IsNumber } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AsignarTrabajadorDto {
  @ApiProperty({ example: 1 })
  @IsNumber()
  trabajador_id: number;
}
