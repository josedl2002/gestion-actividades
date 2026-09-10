import { Controller, Get, Post, Body, Param, Query, ParseIntPipe, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { HistorialService } from './historial.service';
import { Request } from 'express';

@ApiTags('Historial')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('actividades/:id/historial')
export class HistorialController {
  constructor(private readonly historialService: HistorialService) {}

  @Get()
  @ApiOperation({ summary: 'Obtener historial de cambios de una actividad' })
  findByActividad(@Param('id', ParseIntPipe) id: number) {
    return this.historialService.findByActividad(id);
  }
}
