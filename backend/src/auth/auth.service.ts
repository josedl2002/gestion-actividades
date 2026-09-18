/**
 * Servicio de autenticación.
 *
 * Contiene la lógica para validar credenciales y generar tokens JWT.
 *
 * Flujo de login:
 * 1. Buscar usuario por email en la base de datos
 * 2. Verificar que el usuario esté activo (activo: true)
 * 3. Comparar la contraseña ingresada con el hash bcrypt guardado
 * 4. Si todo es correcto, generar un token JWT con el id y rol del usuario
 * 5. Retornar el token + datos del usuario (sin el password_hash)
 *
 * ¿Por qué se usa bcrypt?
 * - bcrypt hashea las contraseñas con un "salt" aleatorio
 * - Incluso si alguien roba la base de datos, no puede ver las contraseñas
 * - bcrypt.compare() compara la contraseña ingresada con el hash de forma segura
 *
 * ¿Por qué se usa JWT?
 * - JWT (JSON Web Token) es un token firmado que contiene datos del usuario
 * - El frontend envía este token en cada petición para autenticarse
 * - El backend verifica la firma sin necesidad de consultar la DB
 *
 * @see https://docs.nestjs.com/security/authentication
 */
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  /**
   * Autentica un usuario con email y contraseña.
   *
   * @param dto - Objeto con email y password del login
   * @returns Objeto con access_token (JWT) y datos del usuario
   * @throws {UnauthorizedException} Si el email no existe, el usuario está inactivo,
   *         o la contraseña es incorrecta
   *
   * @example
   * // Respuesta exitosa:
   * {
   *   "access_token": "eyJhbGciOiJIUzI1NiIs...",
   *   "user": {
   *     "id": 1,
   *     "nombre": "Admin",
   *     "apellido": "Sistema",
   *     "email": "admin@sistema.com",
   *     "rol": "ADMINISTRADOR"
   *   }
   * }
   */
  async login(dto: LoginDto) {
    // Paso 1: Buscar usuario por email
    const user = await this.prisma.usuarios.findUnique({
      where: { email: dto.email },
    });

    // Paso 2: Verificar que exista y esté activo
    // Se usa el mismo mensaje para email y password para no revelar si el email existe
    if (!user || !user.activo) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    // Paso 3: Comparar contraseña con bcrypt
    // bcrypt.compare() compara la contraseña en texto plano con el hash guardado
    const passwordValid = await bcrypt.compare(dto.password, user.password_hash);
    if (!passwordValid) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    // Paso 4: Generar token JWT
    // "sub" (subject) es el id del usuario (estándar JWT)
    // "rol" se usa para control de acceso en los guards
    const payload = { sub: Number(user.id), rol: user.rol };
    const accessToken = this.jwtService.sign(payload);

    // Paso 5: Retornar token y datos del usuario (sin password_hash por seguridad)
    return {
      access_token: accessToken,
      user: {
        id: Number(user.id),
        nombre: user.nombre,
        apellido: user.apellido,
        email: user.email,
        rol: user.rol,
      },
    };
  }
}
