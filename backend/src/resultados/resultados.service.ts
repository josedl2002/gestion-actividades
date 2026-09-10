import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateResultadoDto } from './dto/resultado.dto';

@Injectable()
export class ResultadosService {
  constructor(private prisma: PrismaService) {}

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

    return {
      ...resultado,
      id: Number(resultado.id),
      actividad_id: Number(resultado.actividad_id),
      registrado_por: Number(resultado.registrado_por),
      registrado_por_nombre: `${resultado.usuarios.nombre} ${resultado.usuarios.apellido}`,
      usuarios: undefined,
    };
  }
}
