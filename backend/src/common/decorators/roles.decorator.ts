/**
 * Decorador personalizado para definir roles permitidos en un endpoint.
 *
 * ¿Qué es un decorador?
 * Es una función que se pone antes de un método o clase para agregar
 * comportamiento extra. En este caso, guarda los roles requeridos como metadatos.
 *
 * ¿Cómo se usa?
 * ```typescript
 * @Post('usuarios')
 * @Roles('ADMINISTRADOR')  // Solo admins pueden crear usuarios
 * create(@Body() dto) { ... }
 *
 * @Get('actividades')
 * @Roles('ADMINISTRADOR', 'ENCARGADO')  // Admins y encargados pueden ver
 * findAll() { ... }
 * ```
 *
 * ¿Cómo funciona por dentro?
 * 1. @Roles('ADMINISTRADOR') ejecuta SetMetadata('roles', ['ADMINISTRADOR'])
 * 2. Guarda esa información como "metadatos" en el método
 * 3. RolesGuard lee esos metadatos con Reflector
 * 4. RolesGuard compara los roles del usuario con los roles requeridos
 *
 * Sin este decorador, RolesGuard no sabría qué roles son necesarios.
 *
 * @see https://docs.nestjs.com/security/roles#declarating-roles
 */
import { SetMetadata } from '@nestjs/common';

/** Clave usada para almacenar y recuperar los metadatos de roles */
export const ROLES_KEY = 'roles';

/**
 * Decorador que marca los roles permitidos para un endpoint.
 *
 * @param roles - Lista de roles que pueden acceder (ej: 'ADMINISTRADOR', 'ENCARGADO')
 */
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);
