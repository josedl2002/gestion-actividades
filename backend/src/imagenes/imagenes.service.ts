import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { extname } from 'path';
import { v4 as uuidv4 } from 'uuid';

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/gif': '.gif',
  'image/webp': '.webp',
};

/** Bucket de Supabase Storage para evidencias fotográficas. */
const BUCKET = 'evidencias';

@Injectable()
export class ImagenesService {
  private supabase: SupabaseClient | null = null;

  constructor(private prisma: PrismaService) {}

  /**
   * Cliente Supabase con init perezoso: el módulo no truena al arrancar
   * si faltan las env vars, solo al subir/borrar imágenes.
   */
  private getStorage(): SupabaseClient {
    if (!this.supabase) {
      const url = process.env.SUPABASE_URL;
      const key = process.env.SUPABASE_SERVICE_KEY;
      if (!url || !key) {
        throw new BadRequestException('SUPABASE_URL y SUPABASE_SERVICE_KEY no configuradas');
      }
      this.supabase = createClient(url, key);
    }
    return this.supabase;
  }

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
      throw new NotFoundException(`Actividad #${actividadId} no encontrada`);
    }

    if (!file.buffer?.length) {
      throw new BadRequestException('Se requiere un archivo de imagen');
    }

    const ext = MIME_TO_EXT[file.mimetype] || extname(file.originalname) || '.jpg';
    const nombreArchivo = `${uuidv4()}${ext}`;

    const { error: uploadError } = await this.getStorage().storage
      .from(BUCKET)
      .upload(nombreArchivo, file.buffer, {
        contentType: file.mimetype,
        upsert: false,
      });
    if (uploadError) {
      throw new BadRequestException(`Error al subir la imagen: ${uploadError.message}`);
    }

    const { data: publicData } = this.getStorage().storage.from(BUCKET).getPublicUrl(nombreArchivo);
    const ruta = publicData.publicUrl;

    try {
      const imagen = await this.prisma.imagenes.create({
        data: {
          actividad_id: BigInt(actividadId),
          nombre_archivo: nombreArchivo,
          ruta,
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
    } catch (dbError) {
      // Rollback: si falla el INSERT, eliminar el objeto subido
      await this.getStorage().storage.from(BUCKET).remove([nombreArchivo]);
      throw dbError;
    }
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

    await this.getStorage().storage.from(BUCKET).remove([imagen.nombre_archivo]);
    await this.prisma.imagenes.delete({ where: { id: BigInt(id) } });
    return { message: 'Imagen eliminada' };
  }
}
