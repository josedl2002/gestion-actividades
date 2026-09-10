import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ActivitiesGateway } from '../events/activities.gateway';
import { CreateResultadoDto, UpdateResultadoDto } from './dto/resultado.dto';

@Injectable()
export class ResultadosService {
  constructor(
    private prisma: PrismaService,
    private gateway: ActivitiesGateway,
  ) {}

  async findAll(actividadId: number) {
    const actividad = await this.prisma.actividades.findUnique({
      where: { id: BigInt(actividadId) },
    });
    if (!actividad) throw new NotFoundException(`Actividad #${actividadId} no encontrada`);

    const resultados = await this.prisma.resultados.findMany({
      where: { actividad_id: BigInt(actividadId) },
      include: {
        usuarios: { select: { id: true, nombre: true, apellido: true } },
      },
      orderBy: { fecha_resultado: 'desc' },
    });

    return resultados.map((r: any) => ({
      ...r,
      id: Number(r.id),
      actividad_id: Number(r.actividad_id),
      registrado_por: Number(r.registrado_por),
      registrado_por_nombre: `${r.usuarios.nombre} ${r.usuarios.apellido}`,
      usuarios: undefined,
    }));
  }

  async findOne(resultadoId: number) {
    const resultado = await this.prisma.resultados.findUnique({
      where: { id: BigInt(resultadoId) },
      include: {
        usuarios: { select: { id: true, nombre: true, apellido: true } },
      },
    });

    if (!resultado) throw new NotFoundException(`Resultado #${resultadoId} no encontrado`);

    return {
      ...resultado,
      id: Number(resultado.id),
      actividad_id: Number(resultado.actividad_id),
      registrado_por: Number(resultado.registrado_por),
      registrado_por_nombre: `${resultado.usuarios.nombre} ${resultado.usuarios.apellido}`,
      usuarios: undefined,
    };
  }

  async create(actividadId: number, dto: CreateResultadoDto, usuarioId: number) {
    const actividad = await this.prisma.actividades.findUnique({
      where: { id: BigInt(actividadId) },
    });
    if (!actividad) throw new NotFoundException(`Actividad #${actividadId} no encontrada`);

    const resultado = await this.prisma.resultados.create({
      data: {
        actividad_id: BigInt(actividadId),
        resultado: dto.resultado,
        observacion: dto.observacion,
        registrado_por: BigInt(usuarioId),
      },
      include: {
        usuarios: { select: { id: true, nombre: true, apellido: true } },
      },
    });

    this.gateway.resultChanged({ activityId: actividadId, action: 'created' });

    return {
      ...resultado,
      id: Number(resultado.id),
      actividad_id: Number(resultado.actividad_id),
      registrado_por: Number(resultado.registrado_por),
      registrado_por_nombre: `${resultado.usuarios.nombre} ${resultado.usuarios.apellido}`,
      usuarios: undefined,
    };
  }

  async update(resultadoId: number, dto: UpdateResultadoDto, usuarioId: number, rol: string) {
    const existing = await this.findOne(resultadoId);

    if (rol !== 'ADMINISTRADOR' && existing.registrado_por !== usuarioId) {
      throw new ForbiddenException('No tienes permiso para editar este resultado');
    }

    const data: any = {};
    if (dto.resultado !== undefined) data.resultado = dto.resultado;
    if (dto.observacion !== undefined) data.observacion = dto.observacion;

    const resultado = await this.prisma.resultados.update({
      where: { id: BigInt(resultadoId) },
      data,
      include: {
        usuarios: { select: { id: true, nombre: true, apellido: true } },
      },
    });

    this.gateway.resultChanged({ activityId: existing.actividad_id, action: 'updated' });

    return {
      ...resultado,
      id: Number(resultado.id),
      actividad_id: Number(resultado.actividad_id),
      registrado_por: Number(resultado.registrado_por),
      registrado_por_nombre: `${resultado.usuarios.nombre} ${resultado.usuarios.apellido}`,
      usuarios: undefined,
    };
  }

  async delete(resultadoId: number, usuarioId: number, rol: string) {
    const existing = await this.findOne(resultadoId);

    if (rol !== 'ADMINISTRADOR' && existing.registrado_por !== usuarioId) {
      throw new ForbiddenException('No tienes permiso para eliminar este resultado');
    }

    await this.prisma.resultados.delete({ where: { id: BigInt(resultadoId) } });

    this.gateway.resultChanged({ activityId: existing.actividad_id, action: 'deleted' });

    return { message: 'Resultado eliminado' };
  }
}
