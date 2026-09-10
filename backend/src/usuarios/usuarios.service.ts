import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUsuarioDto, UpdateUsuarioDto } from './dto/usuario.dto';

@Injectable()
export class UsuariosService {
  constructor(private prisma: PrismaService) {}

  async findAll(rol?: string) {
    const where: any = {};
    if (rol) where.rol = rol;
    const users = await this.prisma.usuarios.findMany({
      where,
      select: {
        id: true,
        nombre: true,
        apellido: true,
        email: true,
        rol: true,
        activo: true,
        created_at: true,
        updated_at: true,
        trabajadores: { select: { id: true } },
      },
      orderBy: { created_at: 'desc' },
    });
    return users.map((u) => ({
      id: Number(u.id),
      nombre: u.nombre,
      apellido: u.apellido,
      email: u.email,
      rol: u.rol,
      activo: u.activo,
      created_at: u.created_at,
      updated_at: u.updated_at,
      trabajador_id: u.trabajadores ? Number(u.trabajadores.id) : null,
    })) as any[];
  }

  async findOne(id: number) {
    const user = await this.prisma.usuarios.findUnique({
      where: { id: BigInt(id) },
      select: {
        id: true,
        nombre: true,
        apellido: true,
        email: true,
        rol: true,
        activo: true,
        created_at: true,
        updated_at: true,
      },
    });
    if (!user) throw new NotFoundException(`Usuario #${id} no encontrado`);
    return { ...user, id: Number(user.id) };
  }

  async create(dto: CreateUsuarioDto) {
    const existing = await this.prisma.usuarios.findUnique({
      where: { email: dto.email },
    });
    if (existing) {
      throw new ConflictException(`El email ${dto.email} ya está registrado`);
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.prisma.usuarios.create({
      data: {
        nombre: dto.nombre,
        apellido: dto.apellido,
        email: dto.email,
        password_hash: passwordHash,
        rol: dto.rol,
      },
      select: {
        id: true,
        nombre: true,
        apellido: true,
        email: true,
        rol: true,
        activo: true,
        created_at: true,
        updated_at: true,
      },
    });
    return { ...user, id: Number(user.id) };
  }

  async update(id: number, dto: UpdateUsuarioDto) {
    await this.findOne(id);

    const data: any = { ...dto };
    if (dto.password) {
      data.password_hash = await bcrypt.hash(dto.password, 10);
    }
    delete data.password;

    if (dto.email) {
      const existing = await this.prisma.usuarios.findFirst({
        where: { email: dto.email, id: { not: BigInt(id) } },
      });
      if (existing) {
        throw new ConflictException(`El email ${dto.email} ya está registrado`);
      }
    }

    const user = await this.prisma.usuarios.update({
      where: { id: BigInt(id) },
      data,
      select: {
        id: true,
        nombre: true,
        apellido: true,
        email: true,
        rol: true,
        activo: true,
        created_at: true,
        updated_at: true,
      },
    });
    return { ...user, id: Number(user.id) };
  }

  async remove(id: number) {
    await this.findOne(id);
    const user = await this.prisma.usuarios.update({
      where: { id: BigInt(id) },
      data: { activo: false },
      select: {
        id: true,
        nombre: true,
        apellido: true,
        email: true,
        rol: true,
        activo: true,
      },
    });
    return { ...user, id: Number(user.id), message: 'Usuario desactivado' };
  }
}
