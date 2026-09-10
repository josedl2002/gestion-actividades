import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class HistorialService {
  constructor(private prisma: PrismaService) {}

  async findByActividad(actividadId: number) {
    const historial = await this.prisma.historial_actividad.findMany({
      where: { actividad_id: BigInt(actividadId) },
      include: {
        usuarios: { select: { id: true, nombre: true, apellido: true, email: true } },
      },
      orderBy: { created_at: 'desc' },
    });

    return historial.map((h: any) => ({
      id: Number(h.id),
      actividad_id: Number(h.actividad_id),
      usuario_id: Number(h.usuario_id),
      usuario_nombre: `${h.usuarios.nombre} ${h.usuarios.apellido}`,
      estado_anterior: h.estado_anterior,
      estado_nuevo: h.estado_nuevo,
      motivo: h.motivo,
      created_at: h.created_at,
    }));
  }

  async create(actividadId: number, usuarioId: number, estadoAnterior: string, estadoNuevo: string, motivo?: string) {
    return this.prisma.historial_actividad.create({
      data: {
        actividad_id: BigInt(actividadId),
        usuario_id: BigInt(usuarioId),
        estado_anterior: estadoAnterior,
        estado_nuevo: estadoNuevo,
        motivo: motivo || null,
      },
    });
  }
}
