import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ActivitiesGateway } from '../events/activities.gateway';
import { CreateComentarioDto } from './dto/comentario.dto';

@Injectable()
export class ComentariosService {
  constructor(
    private prisma: PrismaService,
    private gateway: ActivitiesGateway,
  ) {}

  async findByActividad(actividadId: number) {
    const comentarios = await this.prisma.comentarios.findMany({
      where: { actividad_id: BigInt(actividadId) },
      include: {
        usuarios: { select: { id: true, nombre: true, apellido: true } },
      },
      orderBy: { created_at: 'desc' },
    });

    return comentarios.map((c: any) => ({
      id: Number(c.id),
      actividad_id: Number(c.actividad_id),
      usuario_id: Number(c.usuario_id),
      usuario_nombre: `${c.usuarios.nombre} ${c.usuarios.apellido}`,
      contenido: c.contenido,
      created_at: c.created_at,
    }));
  }

  async create(actividadId: number, dto: CreateComentarioDto, usuarioId: number) {
    const actividad = await this.prisma.actividades.findUnique({
      where: { id: BigInt(actividadId) },
    });
    if (!actividad) throw new NotFoundException(`Actividad #${actividadId} no encontrada`);

    const comentario = await this.prisma.comentarios.create({
      data: {
        actividad_id: BigInt(actividadId),
        usuario_id: BigInt(usuarioId),
        contenido: dto.contenido,
      },
      include: {
        usuarios: { select: { id: true, nombre: true, apellido: true } },
      },
    });

    this.gateway.commentChanged({ activityId: actividadId, action: 'created' });

    return {
      id: Number(comentario.id),
      actividad_id: Number(comentario.actividad_id),
      usuario_id: Number(comentario.usuario_id),
      usuario_nombre: `${comentario.usuarios.nombre} ${comentario.usuarios.apellido}`,
      contenido: comentario.contenido,
      created_at: comentario.created_at,
    };
  }

  async delete(comentarioId: number, usuarioId: number, rol: string) {
    const comentario = await this.prisma.comentarios.findUnique({
      where: { id: BigInt(comentarioId) },
    });
    if (!comentario) throw new NotFoundException(`Comentario #${comentarioId} no encontrado`);

    if (rol !== 'ADMINISTRADOR' && Number(comentario.usuario_id) !== usuarioId) {
      throw new NotFoundException('No tienes permiso para eliminar este comentario');
    }

    const actividadIdNum = Number(comentario.actividad_id);
    await this.prisma.comentarios.delete({ where: { id: BigInt(comentarioId) } });

    this.gateway.commentChanged({ activityId: actividadIdNum, action: 'deleted' });

    return { message: 'Comentario eliminado' };
  }
}
