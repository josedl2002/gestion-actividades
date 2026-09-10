import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AsignarTrabajadorDto } from './dto/asignacion.dto';

@Injectable()
export class AsignacionesService {
  constructor(private prisma: PrismaService) {}

  async assign(actividadId: number, dto: AsignarTrabajadorDto, usuarioId: number) {
    const actividad = await this.prisma.actividades.findUnique({
      where: { id: BigInt(actividadId) },
    });
    if (!actividad) throw new NotFoundException(`Actividad #${actividadId} no encontrada`);

    let trabajador = await this.prisma.trabajadores.findUnique({
      where: { id: BigInt(dto.trabajador_id) },
    });
    if (!trabajador) {
      trabajador = await this.prisma.trabajadores.findUnique({
        where: { usuario_id: BigInt(dto.trabajador_id) },
      });
    }

    if (!trabajador) {
      const usuario = await this.prisma.usuarios.findUnique({
        where: { id: BigInt(dto.trabajador_id) },
      });
      if (!usuario) throw new NotFoundException(`Usuario #${dto.trabajador_id} no encontrado`);
      trabajador = await this.prisma.trabajadores.create({
        data: {
          usuario_id: BigInt(usuario.id),
          nombre: usuario.nombre,
          apellido: usuario.apellido,
          email: usuario.email,
        },
      });
    }

    const trabajadorId = Number(trabajador.id);

    const existing = await this.prisma.actividad_trabajador.findUnique({
      where: {
        actividad_id_trabajador_id: {
          actividad_id: BigInt(actividadId),
          trabajador_id: BigInt(trabajadorId),
        },
      },
    });
    if (existing) {
      throw new ConflictException(`El trabajador #${trabajadorId} ya está asignado a esta actividad`);
    }

    const asignacion = await this.prisma.actividad_trabajador.create({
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

    return {
      id: Number(asignacion.id),
      actividad_id: Number(asignacion.actividad_id),
      trabajador: { ...asignacion.trabajadores, id: Number(asignacion.trabajadores.id) },
      asignado_por: Number(asignacion.asignado_por),
      asignado_por_nombre: `${asignacion.usuarios.nombre} ${asignacion.usuarios.apellido}`,
      fecha_asignacion: asignacion.fecha_asignacion,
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

    await this.prisma.actividad_trabajador.delete({
      where: {
        actividad_id_trabajador_id: {
          actividad_id: BigInt(actividadId),
          trabajador_id: BigInt(trabajadorId),
        },
      },
    });

    return { message: 'Trabajador desasignado de la actividad' };
  }
}
