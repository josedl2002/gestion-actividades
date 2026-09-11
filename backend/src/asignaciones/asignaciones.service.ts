import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ActivitiesGateway } from '../events/activities.gateway';
import { AsignarTrabajadorDto } from './dto/asignacion.dto';

@Injectable()
export class AsignacionesService {
  constructor(
    private prisma: PrismaService,
    private gateway: ActivitiesGateway,
  ) {}

  private async resolveTrabajador(trabajadorId: number) {
    let trabajador = await this.prisma.trabajadores.findUnique({
      where: { id: BigInt(trabajadorId) },
    });
    if (!trabajador) {
      trabajador = await this.prisma.trabajadores.findUnique({
        where: { usuario_id: BigInt(trabajadorId) },
      });
    }
    if (!trabajador) {
      const usuario = await this.prisma.usuarios.findUnique({
        where: { id: BigInt(trabajadorId) },
      });
      if (!usuario) return null;
      trabajador = await this.prisma.trabajadores.create({
        data: {
          usuario_id: BigInt(usuario.id),
          nombre: usuario.nombre,
          apellido: usuario.apellido,
          email: usuario.email,
        },
      });
    }
    return trabajador;
  }

  async assign(actividadId: number, dto: AsignarTrabajadorDto, usuarioId: number) {
    if (dto.trabajador_ids && dto.trabajador_ids.length > 0) {
      return this.assignBulk(actividadId, dto.trabajador_ids, usuarioId);
    }
    return this.assignSingle(actividadId, dto.trabajador_id!, usuarioId);
  }

  private async assignSingle(actividadId: number, trabajadorId: number, usuarioId: number) {
    const actividad = await this.prisma.actividades.findUnique({
      where: { id: BigInt(actividadId) },
    });
    if (!actividad) throw new NotFoundException(`Actividad #${actividadId} no encontrada`);

    const trabajador = await this.resolveTrabajador(trabajadorId);
    if (!trabajador) throw new NotFoundException(`Usuario #${trabajadorId} no encontrado`);

    const tid = Number(trabajador.id);

    const existing = await this.prisma.actividad_trabajador.findUnique({
      where: {
        actividad_id_trabajador_id: {
          actividad_id: BigInt(actividadId),
          trabajador_id: BigInt(tid),
        },
      },
    });
    if (existing) {
      throw new ConflictException(`El trabajador #${tid} ya está asignado a esta actividad`);
    }

    const asignacion = await this.prisma.actividad_trabajador.create({
      data: {
        actividad_id: BigInt(actividadId),
        trabajador_id: BigInt(tid),
        asignado_por: BigInt(usuarioId),
      },
      include: {
        trabajadores: { select: { id: true, nombre: true, apellido: true, email: true } },
        usuarios: { select: { id: true, nombre: true, apellido: true } },
      },
    });

    this.gateway.workerChanged({
      activityId: actividadId,
      action: 'assigned',
      workerName: `${asignacion.trabajadores.nombre} ${asignacion.trabajadores.apellido}`,
    });

    return {
      id: Number(asignacion.id),
      actividad_id: Number(asignacion.actividad_id),
      trabajador: { ...asignacion.trabajadores, id: Number(asignacion.trabajadores.id) },
      asignado_por: Number(asignacion.asignado_por),
      asignado_por_nombre: `${asignacion.usuarios.nombre} ${asignacion.usuarios.apellido}`,
      fecha_asignacion: asignacion.fecha_asignacion,
    };
  }

  private async assignBulk(actividadId: number, trabajadorIds: number[], usuarioId: number) {
    const actividad = await this.prisma.actividades.findUnique({
      where: { id: BigInt(actividadId) },
    });
    if (!actividad) throw new NotFoundException(`Actividad #${actividadId} no encontrada`);

    const results = await this.prisma.$transaction(async (tx) => {
      const assigned: any[] = [];
      const skipped: number[] = [];
      const errors: string[] = [];

      for (const tid of trabajadorIds) {
        try {
          const trabajador = await this.resolveTrabajador(tid);
          if (!trabajador) {
            errors.push(`Usuario #${tid} no encontrado`);
            continue;
          }

          const trabajadorId = Number(trabajador.id);

          const existing = await tx.actividad_trabajador.findUnique({
            where: {
              actividad_id_trabajador_id: {
                actividad_id: BigInt(actividadId),
                trabajador_id: BigInt(trabajadorId),
              },
            },
          });

          if (existing) {
            skipped.push(trabajadorId);
            continue;
          }

          const asignacion = await tx.actividad_trabajador.create({
            data: {
              actividad_id: BigInt(actividadId),
              trabajador_id: BigInt(trabajadorId),
              asignado_por: BigInt(usuarioId),
            },
            include: {
              trabajadores: { select: { id: true, nombre: true, apellido: true, email: true } },
              usuarios: { select: { id: true, nombre: true, apellido: true } },
            },
          });

          assigned.push({
            id: Number(asignacion.id),
            actividad_id: Number(asignacion.actividad_id),
            trabajador: { ...asignacion.trabajadores, id: Number(asignacion.trabajadores.id) },
            asignado_por: Number(asignacion.asignado_por),
            asignado_por_nombre: `${asignacion.usuarios.nombre} ${asignacion.usuarios.apellido}`,
            fecha_asignacion: asignacion.fecha_asignacion,
          });
        } catch (e: any) {
          errors.push(e.message || `Error al asignar trabajador #${tid}`);
        }
      }

      return { assigned, skipped, errors };
    });

    if (results.assigned.length > 0) {
      this.gateway.workerChanged({
        activityId: actividadId,
        action: 'assigned',
        workerName: `${results.assigned.length} trabajador(es)`,
      });
    }

    return {
      assigned: results.assigned,
      skipped: results.skipped,
      errors: results.errors,
      summary: {
        total: trabajadorIds.length,
        assigned: results.assigned.length,
        skipped: results.skipped.length,
        errors: results.errors.length,
      },
    };
  }

  async remove(actividadId: number, trabajadorId: number, usuarioId: number, rol: string) {
    const existing = await this.prisma.actividad_trabajador.findUnique({
      where: {
        actividad_id_trabajador_id: {
          actividad_id: BigInt(actividadId),
          trabajador_id: BigInt(trabajadorId),
        },
      },
    });
    if (!existing) {
      throw new NotFoundException(`Asignación no encontrada`);
    }

    const trabajador = await this.prisma.trabajadores.findUnique({
      where: { id: BigInt(trabajadorId) },
    });

    await this.prisma.actividad_trabajador.delete({
      where: {
        actividad_id_trabajador_id: {
          actividad_id: BigInt(actividadId),
          trabajador_id: BigInt(trabajadorId),
        },
      },
    });

    this.gateway.workerChanged({
      activityId: actividadId,
      action: 'removed',
      workerName: trabajador ? `${trabajador.nombre} ${trabajador.apellido}` : 'Trabajador',
    });

    return { message: 'Trabajador desasignado de la actividad' };
  }
}
