import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  ParseIntPipe,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { ActividadInvolvedGuard } from '../common/guards/actividad-involved.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { ResultadosService } from './resultados.service';
import { CreateResultadoDto, UpdateResultadoDto } from './dto/resultado.dto';
import { Request } from 'express';

@ApiTags('Resultados')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, ActividadInvolvedGuard)
@Controller('actividades/:id/resultados')
export class ResultadosController {
  constructor(private readonly resultadosService: ResultadosService) {}

  @Get()
  @Roles('ADMINISTRADOR', 'ENCARGADO', 'TRABAJADOR')
  @ApiOperation({ summary: 'Listar resultados de una actividad' })
  findAll(@Param('id', ParseIntPipe) id: number) {
    return this.resultadosService.findAll(id);
  }

  @Get(':resultadoId')
  @Roles('ADMINISTRADOR', 'ENCARGADO', 'TRABAJADOR')
  @ApiOperation({ summary: 'Obtener un resultado específico' })
  findOne(@Param('resultadoId', ParseIntPipe) resultadoId: number) {
    return this.resultadosService.findOne(resultadoId);
  }

  @Post()
  @Roles('ADMINISTRADOR', 'ENCARGADO', 'TRABAJADOR')
  @ApiOperation({ summary: 'Registrar resultado en una actividad' })
  create(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateResultadoDto,
    @Req() req: Request,
  ) {
    const user = req.user as any;
    return this.resultadosService.create(id, dto, user.id);
  }

  @Patch(':resultadoId')
  @Roles('ADMINISTRADOR', 'ENCARGADO', 'TRABAJADOR')
  @ApiOperation({ summary: 'Actualizar resultado (autor o admin)' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Param('resultadoId', ParseIntPipe) resultadoId: number,
    @Body() dto: UpdateResultadoDto,
    @Req() req: Request,
  ) {
    const user = req.user as any;
    return this.resultadosService.update(resultadoId, dto, user.id, user.rol);
  }

  @Delete(':resultadoId')
  @Roles('ADMINISTRADOR', 'ENCARGADO', 'TRABAJADOR')
  @ApiOperation({ summary: 'Eliminar resultado (autor o admin)' })
  delete(
    @Param('id', ParseIntPipe) id: number,
    @Param('resultadoId', ParseIntPipe) resultadoId: number,
    @Req() req: Request,
  ) {
    const user = req.user as any;
    return this.resultadosService.delete(resultadoId, user.id, user.rol);
  }
}
