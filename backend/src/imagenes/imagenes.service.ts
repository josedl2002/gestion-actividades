import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { existsSync, unlinkSync } from 'fs';
import { join } from 'path';

@Injectable()
export class ImagenesService {
  constructor(private prisma: PrismaService) {}

  async findAll(actividadId: number) {
    const actividad = await this.prisma.actividades.findUnique({
      where: { id: BigInt(actividadId) },
    });
    if (!actividad) throw new NotFoundException(`Actividad #${actividadId} no encontrada`);

    const imagenes = await this.prisma.imagenes.findMany({
      where: { actividad_id: BigInt(actividadId) },
      include: {
        usuarios: { select: { id: true, nombre: true, apellido: true } },
      },
      orderBy: { created_at: 'desc' },
    });

    return imagenes.map((img: any) => ({
      ...img,
      id: Number(img.id),
      actividad_id: Number(img.actividad_id),
      subido_por: Number(img.subido_por),
      subido_por_nombre: `${img.usuarios.nombre} ${img.usuarios.apellido}`,
      usuarios: undefined,
    }));
  }

  async create(actividadId: number, file: Express.Multer.File, descripcion: string | undefined, usuarioId: number) {
    const actividad = await this.prisma.actividades.findUnique({
      where: { id: BigInt(actividadId) },
    });
    if (!actividad) {
      this.deleteFile(file.filename);
      throw new NotFoundException(`Actividad #${actividadId} no encontrada`);
    }

    const imagen = await this.prisma.imagenes.create({
      data: {
        actividad_id: BigInt(actividadId),
        nombre_archivo: file.filename,
        ruta: `/uploads/${file.filename}`,
        descripcion,
        subido_por: BigInt(usuarioId),
      },
      include: {
        usuarios: { select: { id: true, nombre: true, apellido: true } },
      },
    });

    return {
      ...imagen,
      id: Number(imagen.id),
      actividad_id: Number(imagen.actividad_id),
      subido_por: Number(imagen.subido_por),
      subido_por_nombre: `${imagen.usuarios.nombre} ${imagen.usuarios.apellido}`,
      usuarios: undefined,
    };
  }

  async update(id: number, descripcion: string, usuarioId: number, rol: string) {
    const imagen = await this.prisma.imagenes.findUnique({
      where: { id: BigInt(id) },
    });
    if (!imagen) throw new NotFoundException(`Imagen #${id} no encontrada`);

    if (rol !== 'ADMINISTRADOR' && Number(imagen.subido_por) !== usuarioId) {
      throw new ForbiddenException('No tienes permiso para editar esta imagen');
    }

    const updated = await this.prisma.imagenes.update({
      where: { id: BigInt(id) },
      data: { descripcion },
      include: {
        usuarios: { select: { id: true, nombre: true, apellido: true } },
      },
    });

    return {
      ...updated,
      id: Number(updated.id),
      actividad_id: Number(updated.actividad_id),
      subido_por: Number(updated.subido_por),
      subido_por_nombre: `${updated.usuarios.nombre} ${updated.usuarios.apellido}`,
      usuarios: undefined,
    };
  }

  async remove(id: number, usuarioId: number, rol: string) {
    const imagen = await this.prisma.imagenes.findUnique({
      where: { id: BigInt(id) },
    });
    if (!imagen) throw new NotFoundException(`Imagen #${id} no encontrada`);

    if (rol !== 'ADMINISTRADOR' && Number(imagen.subido_por) !== usuarioId) {
      throw new ForbiddenException('No tienes permiso para eliminar esta imagen');
    }

    this.deleteFile(imagen.nombre_archivo);
    await this.prisma.imagenes.delete({ where: { id: BigInt(id) } });
    return { message: 'Imagen eliminada' };
  }

  private deleteFile(filename: string) {
    const filePath = join(process.cwd(), 'uploads', filename);
    if (existsSync(filePath)) {
      try {
        unlinkSync(filePath);
      } catch {}
    }
  }
}
