/**
 * Controller de actividades — Define las rutas HTTP del módulo Kanban.
 *
 * Un controller en NestJS es como un "despachador de rutas": recibe las
 * peticiones HTTP y las dirige al servicio correspondiente.
 *
 * Todas las rutas requieren JWT (autenticación) y verificación de roles.
 *
 * Endpoints disponibles:
 * - GET    /actividades          → Listar actividades (filtrado por rol)
 * - GET    /actividades/estadisticas → Conteo por estado
 * - GET    /actividades/:id      → Detalle completo con trabajadores, resultados, imágenes
 * - POST   /actividades          → Crear actividad (solo ADMIN/ENCARGADO)
 * - PATCH  /actividades/:id      → Actualizar datos (solo ADMIN/ENCARGADO dueño)
 * - PATCH  /actividades/:id/estado → Cambiar estado (con validación por rol)
 * - DELETE /actividades/:id      → Eliminar (soft delete, solo ADMIN/ENCARGADO dueño)
 *
 * ¿Cómo funciona el filtrado por rol?
 * El frontend no necesita filtrar. El backend automáticamente:
 * - ADMIN: retorna todas las actividades
 * - ENCARGADO: retorna solo las que él creó
 * - TRABAJADOR: retorna solo las donde está asignado
 *
 * @see ActividadesService - Lógica de negocio
 */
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

@ApiTags('Actividades')        // Grupo en Swagger UI
@ApiBearerAuth()                // Requiere token JWT (aparece botón "Authorize" en Swagger)
@UseGuards(JwtAuthGuard, RolesGuard) // Todos los endpoints requieren auth + roles
@Controller('actividades')
export class ActividadesController {
  constructor(private readonly actividadesService: ActividadesService) {}

  /**
   * Lista actividades filtradas por rol del usuario.
   *
   * Cada usuario ve diferentes actividades según su rol:
   * - ADMIN: todas
   * - ENCARGADO: las que él creó
   * - TRABAJADOR: las donde está asignado
   *
   * Soporta filtros opcionales: estado, ubicación, fecha, búsqueda de texto, paginación.
   */
  @Get()
  @Roles('ADMINISTRADOR', 'ENCARGADO', 'TRABAJADOR')
  @ApiOperation({ summary: 'Listar actividades (filtrado por rol)' })
  @ApiQuery({ name: 'estado', required: false, description: 'Filtrar por estado: PENDIENTE, EN_PROCESO, COMPLETADA, CANCELADA' })
  @ApiQuery({ name: 'ubicacion', required: false, description: 'Filtrar por ubicación (búsqueda parcial)' })
  @ApiQuery({ name: 'fecha_inicio', required: false, description: 'Filtrar por fecha de inicio' })
  @ApiQuery({ name: 'search', required: false, description: 'Búsqueda por título, descripción o ubicación' })
  @ApiQuery({ name: 'page', required: false, description: 'Número de página (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, description: 'Resultados por página (default: 50)' })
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

  /** Retorna el conteo de actividades por estado (pendientes, en proceso, completadas, canceladas) */
  @Get('estadisticas')
  @Roles('ADMINISTRADOR', 'ENCARGADO', 'TRABAJADOR')
  @ApiOperation({ summary: 'Obtener estadísticas de actividades' })
  getEstadisticas(@Req() req: Request) {
    const user = req.user as any;
    return this.actividadesService.getEstadisticas(user.id, user.rol);
  }

  /** Obtiene el detalle completo: trabajadores asignados, resultados, imágenes */
  @Get(':id')
  @Roles('ADMINISTRADOR', 'ENCARGADO', 'TRABAJADOR')
  @ApiOperation({ summary: 'Obtener actividad con trabajadores, resultados e imágenes' })
  findOne(@Param('id', ParseIntPipe) id: number, @Req() req: Request) {
    const user = req.user as any;
    return this.actividadesService.findOne(id, user.id, user.rol);
  }

  /** Crea una nueva actividad. El encargado es automáticamente el usuario que la crea. */
  @Post()
  @Roles('ADMINISTRADOR', 'ENCARGADO')
  @ApiOperation({ summary: 'Crear actividad (solo ENCARGADO/ADMIN)' })
  create(@Body() dto: CreateActividadDto, @Req() req: Request) {
    const user = req.user as any;
    return this.actividadesService.create(dto, user.id);
  }

  /** Actualiza título, descripción, fechas o ubicación. No permite editar en estado terminal. */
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

  /**
   * Cambia el estado de una actividad con validación de transiciones.
   * Los trabajadores solo pueden avanzar (PENDIENTE → EN_PROCESO → COMPLETADA).
   * Los encargados y admins pueden mover libremente entre estados.
   */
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

  /** Elimina una actividad (soft delete: marca activo = false, no borra de la DB) */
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
