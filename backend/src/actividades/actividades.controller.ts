import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { ActividadesService } from './actividades.service';
import { CreateActividadDto, UpdateActividadDto, UpdateEstadoDto } from './dto/actividad.dto';
import { Request } from 'express';

@ApiTags('Actividades')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('actividades')
export class ActividadesController {
  constructor(private readonly actividadesService: ActividadesService) {}

  @Get()
  @Roles('ADMINISTRADOR', 'ENCARGADO', 'TRABAJADOR')
  @ApiOperation({ summary: 'Listar actividades (filtrado por rol)' })
  @ApiQuery({ name: 'estado', required: false })
  @ApiQuery({ name: 'ubicacion', required: false })
  @ApiQuery({ name: 'fecha_inicio', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  findAll(
    @Req() req: Request,
    @Query('estado') estado?: string,
    @Query('ubicacion') ubicacion?: string,
    @Query('fecha_inicio') fecha_inicio?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const user = req.user as any;
    return this.actividadesService.findAll(user.id, user.rol, {
      estado,
      ubicacion,
      fecha_inicio,
      search,
      page: page ? parseInt(page) : undefined,
      limit: limit ? parseInt(limit) : undefined,
    });
  }

  @Get('estadisticas')
  @Roles('ADMINISTRADOR', 'ENCARGADO', 'TRABAJADOR')
  @ApiOperation({ summary: 'Obtener estadísticas de actividades' })
  getEstadisticas(@Req() req: Request) {
    const user = req.user as any;
    return this.actividadesService.getEstadisticas(user.id, user.rol);
  }

  @Get(':id')
  @Roles('ADMINISTRADOR', 'ENCARGADO', 'TRABAJADOR')
  @ApiOperation({ summary: 'Obtener actividad con trabajadores, resultados e imágenes' })
  findOne(@Param('id', ParseIntPipe) id: number, @Req() req: Request) {
    const user = req.user as any;
    return this.actividadesService.findOne(id, user.id, user.rol);
  }

  @Post()
  @Roles('ADMINISTRADOR', 'ENCARGADO')
  @ApiOperation({ summary: 'Crear actividad (solo ENCARGADO/ADMIN)' })
  create(@Body() dto: CreateActividadDto, @Req() req: Request) {
    const user = req.user as any;
    return this.actividadesService.create(dto, user.id);
  }

  @Patch(':id')
  @Roles('ADMINISTRADOR', 'ENCARGADO')
  @ApiOperation({ summary: 'Actualizar actividad (solo ENCARGADO dueño o ADMIN)' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateActividadDto,
    @Req() req: Request,
  ) {
    const user = req.user as any;
    return this.actividadesService.update(id, dto, user.id, user.rol);
  }

  @Patch(':id/estado')
  @Roles('ADMINISTRADOR', 'ENCARGADO', 'TRABAJADOR')
  @ApiOperation({ summary: 'Cambiar estado de actividad (valida transiciones por rol)' })
  updateEstado(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateEstadoDto,
    @Req() req: Request,
  ) {
    const user = req.user as any;
    return this.actividadesService.updateEstado(id, dto, user.id, user.rol);
  }

  @Delete(':id')
  @Roles('ADMINISTRADOR', 'ENCARGADO')
  @ApiOperation({ summary: 'Eliminar actividad (solo ADMIN o ENCARGADO dueño)' })
  delete(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: Request,
  ) {
    const user = req.user as any;
    return this.actividadesService.delete(id, user.id, user.rol);
  }
}
