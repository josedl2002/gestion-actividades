/**
 * Servicio de actividades — El corazón del sistema Kanban.
 *
 * Este servicio contiene TODA la lógica de negocio para gestionar actividades:
 * - Crear, leer, actualizar y eliminar actividades
 * - Cambiar estados con validación de transiciones
 * - Filtrar actividades según el rol del usuario
 * - Enviar notificaciones en tiempo real por WebSocket
 *
 * ¿Qué es una actividad?
 * Es una tarea que se asigna a trabajadores. Cada actividad tiene:
 * - Un título y descripción
 * - Un estado (PENDIENTE → EN_PROCESO → COMPLETADA, o CANCELADA)
 * - Un encargado que la creó
 * - Trabajadores asignados
 * - Resultados e imágenes (evidencia fotográfica)
 *
 * ¿Qué es el tablero Kanban?
 * Es una visualización de actividades organizadas por estado:
 * ```
 * | PENDIENTE | EN_PROCESO | COMPLETADA | CANCELADA |
 * |-----------|------------|------------|-----------|
 * | Actividad1| Actividad3 | Actividad5 | Actividad2|
 * | Actividad4|            |            |           |
 * ```
 *
 * La máquina de estados controla qué transiciones son válidas.
 * Los trabajadores solo pueden avanzar (PENDIENTE → EN_PROCESO → COMPLETADA).
 * Los encargados y admins pueden mover entre cualquier estado.
 *
 * @see ALLOWED_TRANSITIONS - Transiciones permitidas para encargados/admins
 * @see WORKER_TRANSITIONS - Transiciones permitidas solo para trabajadores
 */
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

/**
 * Transiciones de estado permitidas para ADMINISTRADOR y ENCARGADO.
 *
 * Cada estado puede transitar a cualquiera de los estados listados.
 * Los admins y encargados pueden mover actividades libremente
 * entre cualquier par de estados.
 *
 * Ejemplo: Si una actividad está en PENDIENTE, la puede mover a:
 * - EN_PROCESO (empezar a trabajar)
 * - COMPLETADA (marcar como terminada directamente)
 * - CANCELADA (cancelar la actividad)
 */
const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  PENDIENTE: ['EN_PROCESO', 'COMPLETADA', 'CANCELADA'],
  EN_PROCESO: ['PENDIENTE', 'COMPLETADA', 'CANCELADA'],
  COMPLETADA: ['PENDIENTE', 'EN_PROCESO', 'CANCELADA'],
  CANCELADA: ['PENDIENTE', 'EN_PROCESO', 'COMPLETADA'],
};

/**
 * Transiciones de estado permitidas solo para TRABAJADOR.
 *
 * Los trabajadores tienen restricciones más estrictas:
 * - Solo pueden AVANZAR, no retroceder
 * - PENDIENTE → EN_PROCESO (empezar a trabajar)
 * - EN_PROCESO → COMPLETADA (terminar el trabajo)
 * - COMPLETADA y CANCELADA son estados TERMINALES para trabajadores
 *   (no pueden hacer nada más desde ahí)
 *
 * ¿Por qué esta restricción?
 * Porque el trabajador no gestiona la actividad, solo ejecuta.
 * El encargado es quien decide reabrir, cancelar o modificar.
 */
const WORKER_TRANSITIONS: Record<string, string[]> = {
  PENDIENTE: ['EN_PROCESO'],
  EN_PROCESO: ['COMPLETADA'],
  COMPLETADA: [],  // Estado terminal: el trabajador no puede hacer nada
  CANCELADA: [],   // Estado terminal: el trabajador no puede hacer nada
};

@Injectable()
export class ActividadesService {
  constructor(
    private prisma: PrismaService,
    private historialService: HistorialService,
    private gateway: ActivitiesGateway,
  ) {}

  /**
   * Convierte un usuario en trabajador (resuelve usuario_id → trabajador_id).
   *
   * Los trabajadores tienen una tabla separada (trabajadores) que se auto-crea
   * cuando se les asigna una actividad. Esta función busca el ID del trabajador
   * a partir del ID del usuario.
   *
   * @param usuarioId - ID del usuario en la tabla usuarios
   * @returns ID del trabajador en la tabla trabajadores, o null si no existe perfil
   */
  private async resolveTrabajadorId(usuarioId: number): Promise<bigint | null> {
    const trabajador = await this.prisma.trabajadores.findUnique({
      where: { usuario_id: BigInt(usuarioId) },
      select: { id: true },
    });
    return trabajador?.id ?? null;
  }

  /**
   * Lista todas las actividades visibles para el usuario según su rol.
   *
   * Cada rol ve diferentes actividades:
   * - ADMINISTRADOR: ve TODAS las actividades del sistema
   * - ENCARGADO: solo ve las actividades que ÉL creó
   * - TRABAJADOR: solo ve las actividades donde está asignado
   *
   * @param usuarioId - ID del usuario que hace la petición
   * @param rol - Rol del usuario ('ADMINISTRADOR', 'ENCARGADO', 'TRABAJADOR')
   * @param filters - Filtros opcionales de búsqueda
   * @param filters.estado - Filtrar por estado específico
   * @param filters.ubicacion - Filtrar por ubicación (búsqueda parcial)
   * @param filters.fecha_inicio - Filtrar por fecha de inicio
   * @param filters.search - Búsqueda por título, descripción o ubicación
   * @param filters.page - Número de página (default: 1)
   * @param filters.limit - Resultados por página (default: 50)
   * @returns Objeto con data (array de actividades), total, page, limit, totalPages
   *
   * @example
   * // ADMINISTRADOR ve todo:
   * const result = await service.findAll(1, 'ADMINISTRADOR', { page: 1 });
   * // result.data = [actividad1, actividad2, ...]
   * // result.totalPages = 5
   */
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
    // Construir filtros dinámicos
    const where: any = { activo: true };
    const page = filters?.page || 1;
    const limit = filters?.limit || 50;
    const skip = (page - 1) * limit;

    if (filters?.estado) where.estado = filters.estado;
    if (filters?.ubicacion) where.ubicacion = { contains: filters.ubicacion, mode: 'insensitive' };
    if (filters?.fecha_inicio) where.fecha_inicio = new Date(filters.fecha_inicio);

    // Búsqueda de texto en título, descripción y ubicación
    if (filters?.search) {
      where.OR = [
        { titulo: { contains: filters.search, mode: 'insensitive' } },
        { descripcion: { contains: filters.search, mode: 'insensitive' } },
        { ubicacion: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    // Filtrar según el rol del usuario
    if (rol === 'ENCARGADO') {
      // Solo sus propias actividades
      where.encargado_id = BigInt(usuarioId);
    } else if (rol === 'TRABAJADOR') {
      // Solo actividades donde está asignado
      const trabajadorId = await this.resolveTrabajadorId(usuarioId);
      if (!trabajadorId) {
        return { data: [], total: 0, page, limit, totalPages: 0 };
      }
      where.actividad_trabajador = { some: { trabajador_id: trabajadorId } };
    }

    // Ejecutar consultas en paralelo (más rápido)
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

    // Formatear respuesta: convertir BigInt a Number y reorganizar datos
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
        actividad_trabajador: undefined, // Campo auxiliar: se elimina de la respuesta
        usuarios: undefined,             // Campo auxiliar: se elimina de la respuesta
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Obtiene el detalle completo de una actividad.
   *
   * Incluye: trabajadores asignados, resultados, imágenes, encargado.
   * Verifica que el usuario tenga acceso (misma lógica que ActividadInvolvedGuard).
   *
   * @param id - ID de la actividad
   * @param usuarioId - ID del usuario que hace la petición (opcional para bypass)
   * @param rol - Rol del usuario (opcional para bypass)
   * @returns Objeto con la actividad completa formateada
   * @throws {NotFoundException} Si la actividad no existe
   * @throws {ForbiddenException} Si el usuario no tiene acceso
   */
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

    // Verificar acceso del usuario (si se proporcionaron usuarioId y rol)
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

    // Formatear respuesta con IDs como Number (JSON no soporta BigInt)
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

  /**
   * Crea una nueva actividad en estado PENDIENTE.
   *
   * Solo los roles ADMINISTRADOR y ENCARGADO pueden crear actividades.
   * El encargado es automáticamente el usuario que la crea.
   *
   * Después de crear:
   * 1. Registra en el historial que se creó la actividad
   * 2. Emite un evento WebSocket para notificar a todos los conectados
   *
   * @param dto - Datos de la actividad (título, descripción, fechas, ubicación)
   * @param usuarioId - ID del usuario que crea la actividad (será el encargado)
   * @returns La actividad creada con ID y encargado_id como Number
   */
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

    // Registrar en historial (aunque no cambió de estado, queda registro de creación)
    await this.historialService.create(
      Number(actividad.id),
      usuarioId,
      'PENDIENTE',
      'PENDIENTE',
      'Actividad creada',
    );

    // Notificar a todos los conectados via WebSocket
    const result = { ...actividad, id: Number(actividad.id), encargado_id: Number(actividad.encargado_id) };
    this.gateway.activityCreated(result);
    return result;
  }

  /**
   * Actualiza los datos de una actividad (título, descripción, fechas, ubicación).
   *
   * No permite editar actividades en estado terminal (COMPLETADA o CANCELADA).
   * Los encargados solo pueden editar sus propias actividades.
   *
   * @param id - ID de la actividad a editar
   * @param dto - Campos a actualizar (solo los definidos se modifican)
   * @param usuarioId - ID del usuario que edita
   * @param rol - Rol del usuario
   * @returns Actividad actualizada
   * @throws {ForbiddenException} Si no tiene permiso o la actividad está en estado terminal
   */
  async update(id: number, dto: UpdateActividadDto, usuarioId: number, rol: string) {
    const existing = await this.findOne(id);

    // Los encargados solo pueden editar sus propias actividades
    if (rol === 'ENCARGADO' && existing.encargado_id !== usuarioId) {
      throw new ForbiddenException('No tienes permiso para editar esta actividad');
    }

    // No se puede editar una actividad completada o cancelada
    if (existing.estado === 'COMPLETADA' || existing.estado === 'CANCELADA') {
      throw new ForbiddenException('No se puede editar una actividad en estado terminal. Reabre el estado primero.');
    }

    // Construir objeto de actualización solo con campos definidos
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

    // Notificar actualización por WebSocket
    const result = { ...actividad, id: Number(actividad.id), encargado_id: Number(actividad.encargado_id) };
    this.gateway.activityUpdated(result);
    return result;
  }

  /**
   * Cambia el estado de una actividad con validación de transiciones.
   *
   * Este es el método más importante del servicio. Implementa la máquina
   * de estados del Kanban con reglas por rol:
   *
   * - ADMINISTRADOR: puede mover entre cualquier estado
   * - ENCARGADO: puede mover entre cualquier estado (solo sus actividades)
   * - TRABAJADOR: solo puede avanzar (PENDIENTE → EN_PROCESO → COMPLETADA)
   *
   * Después de cambiar el estado:
   * 1. Registra el cambio en el historial de auditoría
   * 2. Emite evento WebSocket para notificar a los involucrados
   *
   * @param id - ID de la actividad
   * @param dto - Nuevo estado y motivo opcional
   * @param usuarioId - ID del usuario que cambia el estado
   * @param rol - Rol del usuario
   * @returns Actividad con el nuevo estado
   * @throws {BadRequestException} Si la actividad ya está en ese estado
   * @throws {ForbiddenException} Si la transición no está permitida para su rol
   */
  async updateEstado(id: number, dto: UpdateEstadoDto, usuarioId: number, rol: string) {
    const existing = await this.findOne(id);
    const currentEstado = existing.estado;

    // No permitir cambiar al mismo estado
    if (currentEstado === dto.estado) {
      throw new BadRequestException(`La actividad ya está en estado ${dto.estado}`);
    }

    // Los trabajadores tienen transiciones restringidas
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
      // Los encargados solo pueden cambiar sus propias actividades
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

    // Actualizar estado en la base de datos
    const actividad = await this.prisma.actividades.update({
      where: { id: BigInt(id) },
      data: { estado: dto.estado },
    });

    // Registrar cambio en historial de auditoría
    await this.historialService.create(id, usuarioId, currentEstado, dto.estado, dto.motivo);

    // Notificar cambio de estado por WebSocket
    this.gateway.activityStateChanged({
      activityId: id,
      estado: dto.estado,
      usuario: existing.encargado?.nombre || 'Usuario',
      motivo: dto.motivo,
    });

    return { ...actividad, id: Number(actividad.id), encargado_id: Number(actividad.encargado_id) };
  }

  /**
   * Obtiene estadísticas de actividades agrupadas por estado.
   *
   * Retorna el conteo de actividades para cada estado:
   * - total: todas las actividades visibles
   * - pendientes: estado PENDIENTE
   * - enProceso: estado EN_PROCESO
   * - completadas: estado COMPLETADA
   * - canceladas: estado CANCELADA
   *
   * Las estadísticas se filtran según el rol del usuario (misma lógica que findAll).
   *
   * @param usuarioId - ID del usuario
   * @param rol - Rol del usuario
   * @returns Objeto con conteos por estado
   */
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

    // Contar actividades por estado en paralelo (más rápido)
    const [total, pendientes, enProceso, completadas, canceladas] = await Promise.all([
      this.prisma.actividades.count({ where }),
      this.prisma.actividades.count({ where: { ...where, estado: 'PENDIENTE' } }),
      this.prisma.actividades.count({ where: { ...where, estado: 'EN_PROCESO' } }),
      this.prisma.actividades.count({ where: { ...where, estado: 'COMPLETADA' } }),
      this.prisma.actividades.count({ where: { ...where, estado: 'CANCELADA' } }),
    ]);

    return { total, pendientes, enProceso, completadas, canceladas };
  }

  /**
   * Elimina una actividad (soft delete: marca activo = false).
   *
   * No elimina físicamente de la base de datos, solo la oculta de las búsquedas.
   * Los encargados solo pueden eliminar sus propias actividades.
   *
   * @param id - ID de la actividad a eliminar
   * @param usuarioId - ID del usuario que elimina
   * @param rol - Rol del usuario
   * @returns Mensaje de confirmación
   * @throws {ForbiddenException} Si no tiene permiso
   */
  async delete(id: number, usuarioId: number, rol: string) {
    const existing = await this.findOne(id);

    if (rol === 'ENCARGADO' && existing.encargado_id !== usuarioId) {
      throw new ForbiddenException('No tienes permiso para eliminar esta actividad');
    }

    // Soft delete: marcar como inactiva en lugar de eliminar
    await this.prisma.actividades.update({
      where: { id: BigInt(id) },
      data: { activo: false },
    });

    // Notificar eliminación por WebSocket
    this.gateway.activityDeleted(id);

    return { message: 'Actividad eliminada' };
  }
}
