/**
 * Servicio de gestión de usuarios.
 *
 * Administra las cuentas de todos los usuarios del sistema:
 * crear, consultar, actualizar y desactivar usuarios.
 *
 * ¿Qué es un usuario?
 * Cada persona que usa el sistema tiene una cuenta con:
 * - nombre, apellido, email (identificación)
 * - password_hash (contraseña hasheada con bcrypt)
 * - rol (ADMINISTRADOR, ENCARGADO o TRABAJADOR)
 * - activo (true = puede entrar, false = desactivado)
 *
 * Característica importante: creación automática de trabajador.
 * Cuando se crea un usuario con rol TRABAJADOR, automáticamente se crea
 * un registro en la tabla "trabajadores". Esto es necesario porque los
 * trabajadores tienen una tabla separada que se usa para asignarlos
 * a actividades.
 *
 * ¿Por qué dos tablas (usuarios y trabajadores)?
 * Porque no todos los usuarios son trabajadores. Los admins y encargados
 * no necesitan perfil de trabajador. La tabla trabajadores solo se llena
 * cuando se crea un usuario TRABAJADOR o se le asigna una actividad.
 *
 * @see https://docs.nestjs.com/security/authorization
 */
import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUsuarioDto, UpdateUsuarioDto } from './dto/usuario.dto';

@Injectable()
export class UsuariosService {
  constructor(private prisma: PrismaService) {}

  /**
   * Lista todos los usuarios con paginación y búsqueda.
   *
   * @param filters - Filtros opcionales
   * @param filters.rol - Filtrar por rol específico
   * @param filters.search - Búsqueda por nombre, apellido o email
   * @param filters.page - Número de página (default: 1)
   * @param filters.limit - Resultados por página (default: 20)
   * @returns Objeto con data, total, page, limit, totalPages
   */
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
          trabajadores: { select: { id: true } }, // Incluir ID de trabajador si existe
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

  /**
   * Busca un usuario por ID.
   *
   * @param id - ID del usuario
   * @returns Datos del usuario (sin password_hash)
   * @throws {NotFoundException} Si el usuario no existe
   */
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

  /**
   * Crea un nuevo usuario.
   *
   * Flujo:
   * 1. Verificar que el email no esté registrado (error 409 si ya existe)
   * 2. Hashear la contraseña con bcrypt (12 rondas)
   * 3. Crear el usuario en la tabla usuarios
   * 4. Si el rol es TRABAJADOR, crear automáticamente en la tabla trabajadores
   *
   * @param dto - Datos del usuario (nombre, apellido, email, password, rol)
   * @returns Datos del usuario creado (sin password_hash)
   * @throws {ConflictException} Si el email ya está registrado
   */
  async create(dto: CreateUsuarioDto) {
    // Verificar que el email no esté en uso
    const existing = await this.prisma.usuarios.findUnique({
      where: { email: dto.email },
    });
    if (existing) {
      throw new ConflictException(`El email ${dto.email} ya está registrado`);
    }

    // Hashear contraseña con bcrypt (12 rondas de salt)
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

    // Si es trabajador, crear automáticamente el perfil en la tabla trabajadores
    // Esto es necesario para poder asignarlo a actividades después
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

  /**
   * Actualiza un usuario existente.
   *
   * Si se proporciona una nueva contraseña, la hashea con bcrypt.
   * Si se cambia el email, verifica que no esté en uso por otro usuario.
   * Si el rol cambia a TRABAJADOR, crea/actualiza el perfil de trabajador.
   * Si el rol cambia a otro, desactiva el perfil de trabajador.
   *
   * Usa una transacción de base de datos para asegurar que todas las
   * operaciones se completen o ninguna se aplique.
   *
   * @param id - ID del usuario a actualizar
   * @param dto - Campos a actualizar
   * @returns Datos del usuario actualizado
   * @throws {NotFoundException} Si el usuario no existe
   * @throws {ConflictException} Si el email ya está registrado por otro usuario
   */
  async update(id: number, dto: UpdateUsuarioDto) {
    await this.findOne(id); // Verificar que existe

    const data: any = { ...dto };
    // Si se proporciona contraseña, hashearla
    if (dto.password) {
      data.password_hash = await bcrypt.hash(dto.password, 12);
    }
    delete data.password; // No guardar el campo password en texto plano

    // Verificar que el email no esté en uso por otro usuario
    if (dto.email) {
      const existing = await this.prisma.usuarios.findFirst({
        where: { email: dto.email, id: { not: BigInt(id) } },
      });
      if (existing) {
        throw new ConflictException(`El email ${dto.email} ya está registrado`);
      }
    }

    // Usar transacción para mantener consistencia entre usuarios y trabajadores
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

      // Sincronizar tabla trabajadores según el rol
      if (updatedUser.rol === 'TRABAJADOR') {
        // upsert: crear si no existe, actualizar si existe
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
        // Si ya no es trabajador, desactivar su perfil de trabajador
        await tx.trabajadores.updateMany({
          where: { usuario_id: updatedUser.id },
          data: { activo: false },
        });
      }

      return updatedUser;
    });

    return { ...user, id: Number(user.id) };
  }

  /**
   * Desactiva un usuario (soft delete).
   *
   * No elimina el usuario de la base de datos, solo marca activo = false.
   * El usuario desactivado no puede iniciar sesión.
   *
   * @param id - ID del usuario a desactivar
   * @returns Mensaje de confirmación
   * @throws {NotFoundException} Si el usuario no existe
   */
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
