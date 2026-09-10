import { IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateComentarioDto {
  @ApiProperty({ example: 'Se necesita revisar antes del viernes' })
  @IsString()
  contenido: string;
}
