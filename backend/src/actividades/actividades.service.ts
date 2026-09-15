import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { HistorialService } from '../historial/historial.service';
import { ActivitiesGateway } from '../events/activities.gateway';
import { CreateActividadDto, UpdateActividadDto, UpdateEstadoDto } from './dto/actividad.dto';

const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  PENDIENTE: ['EN_PROCESO', 'COMPLETADA', 'CANCELADA'],
  EN_PROCESO: ['PENDIENTE', 'COMPLETADA', 'CANCELADA'],
  COMPLETADA: ['PENDIENTE', 'EN_PROCESO', 'CANCELADA'],
  CANCELADA: ['PENDIENTE', 'EN_PROCESO', 'COMPLETADA'],
};

const WORKER_TRANSITIONS: Record<string, string[]> = {
  PENDIENTE: ['EN_PROCESO'],
  EN_PROCESO: ['COMPLETADA'],
  COMPLETADA: [],
  CANCELADA: [],
};

@Injectable()
export class ActividadesService {
  constructor(
    private prisma: PrismaService,
    private historialService: HistorialService,
    private gateway: ActivitiesGateway,
  ) {}

  private async resolveTrabajadorId(usuarioId: number): Promise<bigint | null> {
    const trabajador = await this.prisma.trabajadores.findUnique({
      where: { usuario_id: BigInt(usuarioId) },
      select: { id: true },
    });
    return trabajador?.id ?? null;
  }

  async findAll(
    usuarioId: number,
    rol: string,
    filters?: {
      estado?: string;
      ubicacion?: string;
      fecha_inicio?: string;
      search?: string;
      page?: number;
      limit?: number;
    },
  ) {
    const where: any = { activo: true };
    const page = filters?.page || 1;
    const limit = filters?.limit || 50;
    const skip = (page - 1) * limit;

    if (filters?.estado) where.estado = filters.estado;
    if (filters?.ubicacion) where.ubicacion = { contains: filters.ubicacion, mode: 'insensitive' };
    if (filters?.fecha_inicio) where.fecha_inicio = new Date(filters.fecha_inicio);

    if (filters?.search) {
      where.OR = [
        { titulo: { contains: filters.search, mode: 'insensitive' } },
        { descripcion: { contains: filters.search, mode: 'insensitive' } },
        { ubicacion: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    if (rol === 'ENCARGADO') {
      where.encargado_id = BigInt(usuarioId);
    } else if (rol === 'TRABAJADOR') {
      const trabajadorId = await this.resolveTrabajadorId(usuarioId);
      if (!trabajadorId) {
        return { data: [], total: 0, page, limit, totalPages: 0 };
      }
      where.actividad_trabajador = { some: { trabajador_id: trabajadorId } };
    }

    const [actividades, total] = await Promise.all([
      this.prisma.actividades.findMany({
        where,
        include: {
          actividad_trabajador: {
            include: {
              trabajadores: {
                select: { id: true, nombre: true, apellido: true, email: true },
              },
            },
          },
          usuarios: {
            select: { id: true, nombre: true, apellido: true, email: true },
          },
        },
        orderBy: { created_at: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.actividades.count({ where }),
    ]);

    return {
      data: actividades.map((a: any) => ({
        ...a,
        id: Number(a.id),
        encargado_id: Number(a.encargado_id),
        encargado: { ...a.usuarios, id: Number(a.usuarios.id) },
        trabajadores: a.actividad_trabajador.map((at: any) => ({
          ...at.trabajadores,
          id: Number(at.trabajadores.id),
          asignado_por: Number(at.asignado_por),
          fecha_asignacion: at.fecha_asignacion,
        })),
        actividad_trabajador: undefined,
        usuarios: undefined,
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: number, usuarioId?: number, rol?: string) {
    const actividad = await this.prisma.actividades.findUnique({
      where: { id: BigInt(id) },
      include: {
        actividad_trabajador: {
          include: {
            trabajadores: true,
            usuarios: { select: { id: true, nombre: true, apellido: true } },
          },
        },
        usuarios: {
          select: { id: true, nombre: true, apellido: true, email: true },
        },
        resultados: {
          include: {
            usuarios: { select: { id: true, nombre: true, apellido: true } },
          },
          orderBy: { fecha_resultado: 'desc' },
        },
        imagenes: {
          include: {
            usuarios: { select: { id: true, nombre: true, apellido: true } },
          },
          orderBy: { created_at: 'desc' },
        },
      },
    });

    if (!actividad) {
      throw new NotFoundException(`Actividad #${id} no encontrada`);
    }

    if (usuarioId !== undefined && rol !== undefined && rol !== 'ADMINISTRADOR') {
      if (rol === 'ENCARGADO' && Number(actividad.encargado_id) !== usuarioId) {
        throw new ForbiddenException('No tienes acceso a esta actividad');
      }
      if (rol === 'TRABAJADOR') {
        const trabajadorId = await this.resolveTrabajadorId(usuarioId);
        if (!trabajadorId) {
          throw new ForbiddenException('No estás asignado a esta actividad');
        }
        const isAssigned = await this.prisma.actividad_trabajador.findUnique({
          where: {
            actividad_id_trabajador_id: {
              actividad_id: BigInt(id),
              trabajador_id: trabajadorId,
            },
          },
        });
        if (!isAssigned) {
          throw new ForbiddenException('No estás asignado a esta actividad');
        }
      }
    }

    return {
      ...actividad,
      id: Number(actividad.id),
      encargado_id: Number(actividad.encargado_id),
      encargado: { ...actividad.usuarios, id: Number(actividad.usuarios.id) },
      trabajadores: actividad.actividad_trabajador.map((at: any) => ({
        id: Number(at.trabajadores.id),
        nombre: at.trabajadores.nombre,
        apellido: at.trabajadores.apellido,
        email: at.trabajadores.email,
        asignado_por: Number(at.asignado_por),
        asignado_por_nombre: `${at.usuarios.nombre} ${at.usuarios.apellido}`,
        fecha_asignacion: at.fecha_asignacion,
      })),
      resultados: actividad.resultados.map((r: any) => ({
        ...r,
        id: Number(r.id),
        actividad_id: Number(r.actividad_id),
        registrado_por: Number(r.registrado_por),
        registrado_por_nombre: `${r.usuarios.nombre} ${r.usuarios.apellido}`,
        usuarios: undefined,
      })),
      imagenes: actividad.imagenes.map((img: any) => ({
        ...img,
        id: Number(img.id),
        actividad_id: Number(img.actividad_id),
        subido_por: Number(img.subido_por),
        subido_por_nombre: `${img.usuarios.nombre} ${img.usuarios.apellido}`,
        usuarios: undefined,
      })),
      actividad_trabajador: undefined,
      usuarios: undefined,
    };
  }

  async create(dto: CreateActividadDto, usuarioId: number) {
    const actividad = await this.prisma.actividades.create({
      data: {
        titulo: dto.titulo,
        descripcion: dto.descripcion,
        ubicacion: dto.ubicacion,
        fecha_inicio: new Date(dto.fecha_inicio),
        fecha_fin: dto.fecha_fin ? new Date(dto.fecha_fin) : null,
        encargado_id: BigInt(usuarioId),
      },
    });

    await this.historialService.create(
      Number(actividad.id),
      usuarioId,
      'PENDIENTE',
      'PENDIENTE',
      'Actividad creada',
    );

    const result = { ...actividad, id: Number(actividad.id), encargado_id: Number(actividad.encargado_id) };
    this.gateway.activityCreated(result);
    return result;
  }

  async update(id: number, dto: UpdateActividadDto, usuarioId: number, rol: string) {
    const existing = await this.findOne(id);

    if (rol === 'ENCARGADO' && existing.encargado_id !== usuarioId) {
      throw new ForbiddenException('No tienes permiso para editar esta actividad');
    }

    if (existing.estado === 'COMPLETADA' || existing.estado === 'CANCELADA') {
      throw new ForbiddenException('No se puede editar una actividad en estado terminal. Reabre el estado primero.');
    }

    const data: any = {};
    if (dto.titulo !== undefined) data.titulo = dto.titulo;
    if (dto.descripcion !== undefined) data.descripcion = dto.descripcion;
    if (dto.ubicacion !== undefined) data.ubicacion = dto.ubicacion;
    if (dto.fecha_inicio !== undefined) data.fecha_inicio = new Date(dto.fecha_inicio);
    if (dto.fecha_fin !== undefined) data.fecha_fin = dto.fecha_fin ? new Date(dto.fecha_fin) : null;

    const actividad = await this.prisma.actividades.update({
      where: { id: BigInt(id) },
      data,
    });

    const result = { ...actividad, id: Number(actividad.id), encargado_id: Number(actividad.encargado_id) };
    this.gateway.activityUpdated(result);
    return result;
  }

  async updateEstado(id: number, dto: UpdateEstadoDto, usuarioId: number, rol: string) {
    const existing = await this.findOne(id);
    const currentEstado = existing.estado;

    if (currentEstado === dto.estado) {
      throw new BadRequestException(`La actividad ya está en estado ${dto.estado}`);
    }

    if (rol === 'TRABAJADOR') {
      const trabajadorId = await this.resolveTrabajadorId(usuarioId);
      if (!trabajadorId) {
        throw new ForbiddenException('No estás asignado a esta actividad');
      }
      const isAssigned = await this.prisma.actividad_trabajador.findUnique({
        where: {
          actividad_id_trabajador_id: {
            actividad_id: BigInt(id),
            trabajador_id: trabajadorId,
          },
        },
      });
      if (!isAssigned) {
        throw new ForbiddenException('No estás asignado a esta actividad');
      }
      const allowed = WORKER_TRANSITIONS[currentEstado] || [];
      if (!allowed.includes(dto.estado)) {
        throw new ForbiddenException(
          `Como trabajador solo puedes mover de ${currentEstado} a: ${allowed.join(', ') || 'ninguno'}`,
        );
      }
    } else if (rol === 'ENCARGADO') {
      if (existing.encargado_id !== usuarioId) {
        throw new ForbiddenException('No eres el encargado de esta actividad');
      }
      const allowed = ALLOWED_TRANSITIONS[currentEstado] || [];
      if (!allowed.includes(dto.estado)) {
        throw new ForbiddenException(
          `Transición no permitida de ${currentEstado} a ${dto.estado}`,
        );
      }
    }

    const actividad = await this.prisma.actividades.update({
      where: { id: BigInt(id) },
      data: { estado: dto.estado },
    });

    await this.historialService.create(id, usuarioId, currentEstado, dto.estado, dto.motivo);

    this.gateway.activityStateChanged({
      activityId: id,
      estado: dto.estado,
      usuario: existing.encargado?.nombre || 'Usuario',
      motivo: dto.motivo,
    });

    return { ...actividad, id: Number(actividad.id), encargado_id: Number(actividad.encargado_id) };
  }

  async getEstadisticas(usuarioId: number, rol: string) {
    const where: any = { activo: true };
    if (rol === 'ENCARGADO') where.encargado_id = BigInt(usuarioId);
    else if (rol === 'TRABAJADOR') {
      const trabajadorId = await this.resolveTrabajadorId(usuarioId);
      if (!trabajadorId) {
        return { total: 0, pendientes: 0, enProceso: 0, completadas: 0, canceladas: 0 };
      }
      where.actividad_trabajador = { some: { trabajador_id: trabajadorId } };
    }

    const [total, pendientes, enProceso, completadas, canceladas] = await Promise.all([
      this.prisma.actividades.count({ where }),
      this.prisma.actividades.count({ where: { ...where, estado: 'PENDIENTE' } }),
      this.prisma.actividades.count({ where: { ...where, estado: 'EN_PROCESO' } }),
      this.prisma.actividades.count({ where: { ...where, estado: 'COMPLETADA' } }),
      this.prisma.actividades.count({ where: { ...where, estado: 'CANCELADA' } }),
    ]);

    return { total, pendientes, enProceso, completadas, canceladas };
  }

  async delete(id: number, usuarioId: number, rol: string) {
    const existing = await this.findOne(id);

    if (rol === 'ENCARGADO' && existing.encargado_id !== usuarioId) {
      throw new ForbiddenException('No tienes permiso para eliminar esta actividad');
    }

    await this.prisma.actividades.update({
      where: { id: BigInt(id) },
      data: { activo: false },
    });

    this.gateway.activityDeleted(id);

    return { message: 'Actividad eliminada' };
  }
}
