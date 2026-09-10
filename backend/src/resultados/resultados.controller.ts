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
import { ResultadosService } from './resultados.service';
import { CreateResultadoDto, UpdateResultadoDto } from './dto/resultado.dto';
import { Request } from 'express';

@ApiTags('Resultados')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('actividades/:id/resultados')
export class ResultadosController {
  constructor(private readonly resultadosService: ResultadosService) {}

  @Get()
  @ApiOperation({ summary: 'Listar resultados de una actividad' })
  findAll(@Param('id', ParseIntPipe) id: number) {
    return this.resultadosService.findAll(id);
  }

  @Get(':resultadoId')
  @ApiOperation({ summary: 'Obtener un resultado específico' })
  findOne(@Param('resultadoId', ParseIntPipe) resultadoId: number) {
    return this.resultadosService.findOne(resultadoId);
  }

  @Post()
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
