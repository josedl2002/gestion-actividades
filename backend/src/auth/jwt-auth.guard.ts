/**
 * Guard de autenticación JWT.
 *
 * Un "guard" en NestJS es un componente que decide si una petición puede
 * acceder a un endpoint o no. Este guard verifica que el token JWT sea válido.
 *
 * ¿Cómo funciona?
 * 1. Extrae el token del header "Authorization: Bearer <token>"
 * 2. Llama a JwtStrategy para que valide el token
 * 3. Si es válido → la petición continúa (el controller recibe el usuario)
 * 4. Si no es válido → lanza UnauthorizedException (401)
 *
 * ¿Cómo se usa?
 * ```typescript
 * @UseGuards(JwtAuthGuard)  // Protege este endpoint
 * @Get('actividades')
 * findAll() { ... }
 * ```
 *
 * Cuando pones @UseGuards(JwtAuthGuard), NestJS:
 * - Ejecuta esta guard antes de llegar al controller
 * - Si el token es válido, agrega req.user = { id, rol }
 * - Si no es válido, retorna 401 Unauthorized
 *
 * @see https://docs.nestjs.com/security/authentication#guards
 */
import { ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  /**
   * Decide si la petición puede continuar.
   * Llama a Passport para que valide el token JWT.
   */
  canActivate(context: ExecutionContext) {
    return super.canActivate(context);
  }

  /**
   * Maneja el resultado de la validación del token.
   *
   * Si el token es inválido o no existe, lanza un error 401
   * con un mensaje claro para el frontend.
   *
   * @param err - Error de Passport (si hubo problema con el token)
   * @param user - Usuario decodificado del token (null si no hay token)
   * @throws {UnauthorizedException} Si no hay token o es inválido
   */
  handleRequest(err: any, user: any) {
    if (err || !user) {
      throw err || new UnauthorizedException('Token inválido o no proporcionado');
    }
    return user;
  }
}
