/**
 * Guard de negocio: verifica si el usuario está involucrado en una actividad.
 *
 * Este guard implementa una regla de negocio específica del sistema:
 * "Solo puedes ver/editar una actividad si estás involucrado en ella".
 *
 * ¿Quién está "involucrado"?
 * - ADMINISTRADOR: Siempre puede ver CUALQUIER actividad (acceso total)
 * - ENCARGADO: Solo puede ver las actividades que ÉL creó
 * - TRABAJADOR: Solo puede ver las actividades donde está ASIGNADO
 *
 * ¿Cuándo se usa?
 * En endpoints como GET /actividades/:id, PATCH /actividades/:id, etc.
 * que acceden a una actividad específica.
 *
 * ¿Cómo funciona?
 * 1. Extrae el ID de la actividad de los parámetros de la URL
 * 2. Si es ADMIN → permitir acceso inmediatamente
 * 3. Si es ENCARGADO → verificar que encargado_id === usuario.id
 * 4. Si es TRABAJADOR → verificar que esté en la tabla actividad_trabajador
 *
 * Diferencia con RolesGuard:
 * - RolesGuard: "¿Tienes el rol correcto?" (general)
 * - ActividadInvolvedGuard: "¿Estás relacionado con ESTA actividad específica?" (particular)
 *
 * @see https://docs.nestjs.com/guards
 */
import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class ActividadInvolvedGuard implements CanActivate {
  constructor(private prisma: PrismaService) {}

  /**
   * Verifica si el usuario tiene acceso a la actividad específica.
   *
   * @param context - Contexto de ejecución con la petición HTTP
   * @returns true si el usuario tiene acceso
   * @throws {ForbiddenException} Si el usuario no tiene acceso a la actividad
   */
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const user = req.user;
    // El ID puede estar en :id o :actividadId dependiendo de la ruta
    const actividadId = req.params?.id || req.params?.actividadId;

    if (!user || !actividadId) {
      throw new ForbiddenException('Acceso denegado');
    }

    // Los admins tienen acceso total a todas las actividades
    if (user.rol === 'ADMINISTRADOR') {
      return true;
    }

    // Buscar la actividad para verificar quién es el encargado
    const actividad = await this.prisma.actividades.findUnique({
      where: { id: BigInt(actividadId) },
      select: { encargado_id: true },
    });

    if (!actividad) {
      throw new ForbiddenException('Actividad no encontrada');
    }

    // Los encargados solo pueden ver sus propias actividades
    if (user.rol === 'ENCARGADO') {
      if (Number(actividad.encargado_id) !== user.id) {
        throw new ForbiddenException('No eres el encargado de esta actividad');
      }
      return true;
    }

    // Los trabajadores solo pueden ver actividades donde están asignados
    if (user.rol === 'TRABAJADOR') {
      // Primero obtener el perfil de trabajador del usuario
      const trabajador = await this.prisma.trabajadores.findUnique({
        where: { usuario_id: BigInt(user.id) },
        select: { id: true },
      });

      if (!trabajador) {
        throw new ForbiddenException('No tienes perfil de trabajador');
      }

      // Verificar si está asignado a esta actividad
      const asignacion = await this.prisma.actividad_trabajador.findUnique({
        where: {
          actividad_id_trabajador_id: {
            actividad_id: BigInt(actividadId),
            trabajador_id: trabajador.id,
          },
        },
      });

      if (!asignacion) {
        throw new ForbiddenException('No estás asignado a esta actividad');
      }

      return true;
    }

    throw new ForbiddenException('Rol no reconocido');
  }
}
