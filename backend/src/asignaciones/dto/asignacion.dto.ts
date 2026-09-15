import { IsNumber, IsArray, ValidateIf, IsNotEmpty } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AsignarTrabajadorDto {
  @ApiPropertyOptional({ example: 1 })
  @ValidateIf((o) => !o.trabajador_ids || o.trabajador_ids.length === 0)
  @IsNotEmpty({ message: 'Debe enviar trabajador_id o trabajador_ids' })
  @IsNumber()
  trabajador_id?: number;

  @ApiPropertyOptional({ example: [1, 2, 3] })
  @ValidateIf((o) => !o.trabajador_id)
  @IsNotEmpty({ message: 'Debe enviar trabajador_id o trabajador_ids' })
  @IsArray()
  @IsNumber({}, { each: true })
  trabajador_ids?: number[];
}
