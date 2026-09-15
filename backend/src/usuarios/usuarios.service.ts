import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUsuarioDto, UpdateUsuarioDto } from './dto/usuario.dto';

@Injectable()
export class UsuariosService {
  constructor(private prisma: PrismaService) {}

  async findAll(filters?: { rol?: string; search?: string; page?: number; limit?: number }) {
    const page = filters?.page || 1;
    const limit = filters?.limit || 20;
    const skip = (page - 1) * limit;
    const where: any = {};

    if (filters?.rol) where.rol = filters.rol;

    if (filters?.search) {
      where.OR = [
        { nombre: { contains: filters.search, mode: 'insensitive' } },
        { apellido: { contains: filters.search, mode: 'insensitive' } },
        { email: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    const [users, total] = await Promise.all([
      this.prisma.usuarios.findMany({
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
        skip,
        take: limit,
      }),
      this.prisma.usuarios.count({ where }),
    ]);

    return {
      data: users.map((u) => ({
        id: Number(u.id),
        nombre: u.nombre,
        apellido: u.apellido,
        email: u.email,
        rol: u.rol,
        activo: u.activo,
        created_at: u.created_at,
        updated_at: u.updated_at,
        trabajador_id: u.trabajadores ? Number(u.trabajadores.id) : null,
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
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

    const passwordHash = await bcrypt.hash(dto.password, 12);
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

    if (dto.rol === 'TRABAJADOR') {
      await this.prisma.trabajadores.create({
        data: {
          usuario_id: BigInt(user.id),
          nombre: user.nombre,
          apellido: user.apellido,
          email: user.email,
        },
      });
    }

    return { ...user, id: Number(user.id) };
  }

  async update(id: number, dto: UpdateUsuarioDto) {
    await this.findOne(id);

    const data: any = { ...dto };
    if (dto.password) {
      data.password_hash = await bcrypt.hash(dto.password, 12);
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

    const user = await this.prisma.$transaction(async (tx) => {
      const updatedUser = await tx.usuarios.update({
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

      if (updatedUser.rol === 'TRABAJADOR') {
        await tx.trabajadores.upsert({
          where: { usuario_id: updatedUser.id },
          update: {
            nombre: updatedUser.nombre,
            apellido: updatedUser.apellido,
            email: updatedUser.email,
            activo: true,
          },
          create: {
            usuario_id: updatedUser.id,
            nombre: updatedUser.nombre,
            apellido: updatedUser.apellido,
            email: updatedUser.email,
          },
        });
      } else {
        await tx.trabajadores.updateMany({
          where: { usuario_id: updatedUser.id },
          data: { activo: false },
        });
      }

      return updatedUser;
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
