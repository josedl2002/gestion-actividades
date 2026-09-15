import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class ActividadInvolvedGuard implements CanActivate {
  constructor(private prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const user = req.user;
    const actividadId = req.params?.id || req.params?.actividadId;

    if (!user || !actividadId) {
      throw new ForbiddenException('Acceso denegado');
    }

    if (user.rol === 'ADMINISTRADOR') {
      return true;
    }

    const actividad = await this.prisma.actividades.findUnique({
      where: { id: BigInt(actividadId) },
      select: { encargado_id: true },
    });

    if (!actividad) {
      throw new ForbiddenException('Actividad no encontrada');
    }

    if (user.rol === 'ENCARGADO') {
      if (Number(actividad.encargado_id) !== user.id) {
        throw new ForbiddenException('No eres el encargado de esta actividad');
      }
      return true;
    }

    if (user.rol === 'TRABAJADOR') {
      const trabajador = await this.prisma.trabajadores.findUnique({
        where: { usuario_id: BigInt(user.id) },
        select: { id: true },
      });

      if (!trabajador) {
        throw new ForbiddenException('No tienes perfil de trabajador');
      }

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
