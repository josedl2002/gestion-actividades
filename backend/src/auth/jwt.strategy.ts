/**
 * Estrategia JWT para Passport.
 *
 * Passport es un middleware de autenticación que NestJS usa a través de
 * @nestjs/passport. Este archivo define CÓMO se extrae y valida el token JWT.
 *
 * ¿Qué hace esta estrategia?
 * 1. Extrae el token del header "Authorization: Bearer <token>"
 * 2. Verifica que la firma sea válida usando JWT_SECRET
 * 3. Verifica que no haya expirado
 * 4. Extrae los datos del payload (sub=usuarioId, rol)
 * 5. Retorna el usuario para que esté disponible en req.user
 *
 * ¿Dónde se usa?
 * - JwtAuthGuard llama a esta estrategia automáticamente
 * - Cuando pones @UseGuards(JwtAuthGuard) en un controller, Passport ejecuta esta estrategia
 * - Si el token es válido, req.user tendrá { id, rol }
 * - Si no es válido, lanza UnauthorizedException
 *
 * @see https://docs.nestjs.com/security/authentication#implementing-the-jwt-authentication
 */
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';

/**
 * Interfaz del payload del token JWT.
 *
 * Cuando se genera un token con jwtService.sign({ sub: 1, rol: 'ADMINISTRADOR' }),
 * el payload contiene estos campos más iat (issued at) y exp (expiration) automáticos.
 */
export interface JwtPayload {
  /** ID del usuario (subject del token) */
  sub: number;
  /** Rol del usuario: 'ADMINISTRADOR', 'ENCARGADO' o 'TRABAJADOR' */
  rol: string;
  /** Timestamp de creación del token (automático por JWT) */
  iat?: number;
  /** Timestamp de expiración del token (automático por JWT) */
  exp?: number;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(configService: ConfigService) {
    // Obtener JWT_SECRET de las variables de entorno
    // Si no está configurado, la app no puede funcionar (error fatal)
    const secret = configService.get<string>('JWT_SECRET');
    if (!secret) {
      throw new Error('JWT_SECRET no está configurado en las variables de entorno');
    }
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(), // Extrae token del header Authorization
      ignoreExpiration: false, // Rechazar tokens expirados
      secretOrKey: secret,     // Clave para verificar la firma
    });
  }

  /**
   * Se ejecuta después de que Passport verifica el token exitosamente.
   *
   * El valor que retorna se asigna a req.user, disponible en todos
   * los controllers y guards que usen JwtAuthGuard.
   *
   * @param payload - Datos decodificados del token JWT
   * @returns Objeto con id y rol del usuario
   */
  async validate(payload: JwtPayload) {
    return { id: payload.sub, rol: payload.rol };
  }
}
