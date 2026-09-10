import {
  Controller,
  Post,
  Delete,
  Param,
  Body,
  ParseIntPipe,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { AsignacionesService } from './asignaciones.service';
import { AsignarTrabajadorDto } from './dto/asignacion.dto';
import { Request } from 'express';

@ApiTags('Asignaciones')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('actividades/:id/trabajadores')
export class AsignacionesController {
  constructor(private readonly asignacionesService: AsignacionesService) {}

  @Post()
  @Roles('ADMINISTRADOR', 'ENCARGADO')
  @ApiOperation({ summary: 'Asignar trabajador a actividad (solo ENCARGADO/ADMIN)' })
  assign(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AsignarTrabajadorDto,
    @Req() req: Request,
  ) {
    const user = req.user as any;
    return this.asignacionesService.assign(id, dto, user.id);
  }

  @Delete(':trabajadorId')
  @Roles('ADMINISTRADOR', 'ENCARGADO')
  @ApiOperation({ summary: 'Desasignar trabajador de actividad' })
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Param('trabajadorId', ParseIntPipe) trabajadorId: number,
    @Req() req: Request,
  ) {
    const user = req.user as any;
    return this.asignacionesService.remove(id, trabajadorId, user.id, user.rol);
  }
}
