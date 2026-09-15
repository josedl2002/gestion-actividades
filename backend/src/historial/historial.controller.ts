import { Controller, Get, Param, ParseIntPipe, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { ActividadInvolvedGuard } from '../common/guards/actividad-involved.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { HistorialService } from './historial.service';

@ApiTags('Historial')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, ActividadInvolvedGuard)
@Controller('actividades/:id/historial')
export class HistorialController {
  constructor(private readonly historialService: HistorialService) {}

  @Get()
  @Roles('ADMINISTRADOR', 'ENCARGADO', 'TRABAJADOR')
  @ApiOperation({ summary: 'Obtener historial de cambios de una actividad' })
  findByActividad(@Param('id', ParseIntPipe) id: number) {
    return this.historialService.findByActividad(id);
  }
}
