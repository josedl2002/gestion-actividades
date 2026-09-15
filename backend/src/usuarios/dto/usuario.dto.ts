import { IsString, IsEmail, IsOptional, IsBoolean, MinLength, IsIn, MaxLength, Matches } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateUsuarioDto {
  @ApiProperty({ example: 'Juan' })
  @IsString()
  @MaxLength(100)
  nombre: string;

  @ApiProperty({ example: 'Pérez' })
  @IsString()
  @MaxLength(100)
  apellido: string;

  @ApiProperty({ example: 'juan@example.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'MyP@ssw0rd' })
  @IsString()
  @MinLength(10, { message: 'La contraseña debe tener al menos 10 caracteres' })
  @MaxLength(128)
  @Matches(/^(?=.*[A-Z]).*$/, { message: 'La contraseña debe contener al menos una mayúscula' })
  @Matches(/^(?=.*\d).*$/, { message: 'La contraseña debe contener al menos un número' })
  password: string;

  @ApiProperty({ enum: ['ADMINISTRADOR', 'ENCARGADO', 'TRABAJADOR'] })
  @IsIn(['ADMINISTRADOR', 'ENCARGADO', 'TRABAJADOR'])
  rol: string;
}

export class UpdateUsuarioDto {
  @ApiPropertyOptional({ example: 'Juan' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  nombre?: string;

  @ApiPropertyOptional({ example: 'Pérez' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  apellido?: string;

  @ApiPropertyOptional({ example: 'juan@example.com' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ example: 'NewP@ssw0rd' })
  @IsOptional()
  @IsString()
  @MinLength(10, { message: 'La contraseña debe tener al menos 10 caracteres' })
  @MaxLength(128)
  @Matches(/^(?=.*[A-Z]).*$/, { message: 'La contraseña debe contener al menos una mayúscula' })
  @Matches(/^(?=.*\d).*$/, { message: 'La contraseña debe contener al menos un número' })
  password?: string;

  @ApiPropertyOptional({ enum: ['ADMINISTRADOR', 'ENCARGADO', 'TRABAJADOR'] })
  @IsOptional()
  @IsIn(['ADMINISTRADOR', 'ENCARGADO', 'TRABAJADOR'])
  rol?: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}
