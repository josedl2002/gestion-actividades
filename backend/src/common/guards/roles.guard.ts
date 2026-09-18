/**
 * Guard de control de acceso por roles (RBAC).
 *
 * RBAC = Role-Based Access Control = Control de Acceso Basado en Roles.
 *
 * Este guard verifica que el usuario tenga el rol necesario para acceder
 * a un endpoint. Funciona junto con el decorador @Roles().
 *
 * ¿Cómo funciona?
 * 1. Lee los roles requeridos del decorador @Roles() que está en el controller
 * 2. Si no hay @Roles(), permite el acceso a todos
 * 3. Si hay @Roles(), verifica que el usuario tenga uno de esos roles
 * 4. Si no tiene el rol → lanza ForbiddenException (403)
 *
 * ¿Cómo se usa en un controller?
 * ```typescript
 * @UseGuards(JwtAuthGuard, RolesGuard)  // Primero JWT, luego roles
 * @Controller('usuarios')
 * export class UsuariosController {
 *   @Post()
 *   @Roles('ADMINISTRADOR')  // Solo admins pueden crear usuarios
 *   create(@Body() dto) { ... }
 *
 *   @Get()
 *   @Roles('ADMINISTRADOR', 'ENCARGADO')  // Admins y encargados pueden ver
 *   findAll() { ... }
 * }
 * ```
 *
 * El orden importa: JwtAuthGuard primero (verifica token), RolesGuard después (verifica rol).
 *
 * @see https://docs.nestjs.com/security/roles
 */
import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  /**
   * Decide si el usuario puede acceder al endpoint.
   *
   * @param context - Contexto de ejecución (contiene la petición HTTP)
   * @returns true si puede acceder, false si no
   */
  canActivate(context: ExecutionContext): boolean {
    // Leer los roles requeridos del decorador @Roles()
    // Si no hay @Roles(), requiredRoles será null/undefined
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),   // Método del controller
      context.getClass(),     // Clase del controller
    ]);

    // Si no se especificaron roles, permitir acceso a todos los autenticados
    if (!requiredRoles) {
      return true;
    }

    // Obtener el usuario del request (viene de JwtAuthGuard → req.user)
    const { user } = context.switchToHttp().getRequest();

    // Verificar que el usuario tenga uno de los roles requeridos
    // Si tiene rol 'ADMINISTRADOR' y se requiere ['ADMINISTRADOR', 'ENCARGADO'], pasa
    return requiredRoles.includes(user.rol);
  }
}
