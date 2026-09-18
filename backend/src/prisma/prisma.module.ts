/**
 * Módulo de conexión a la base de datos.
 *
 * Este módulo hace dos cosas importantes:
 * 1. Registra PrismaService como "provider" (servicio disponible para inyección)
 * 2. Lo exporta para que otros módulos puedan usarlo
 *
 * El decorador @Global() hace que PrismaService esté disponible en TODOS
 * los módulos sin necesidad de importar PrismaModule en cada uno.
 *
 * Sin @Global(), cada módulo tendría que importar PrismaModule manualmente:
 * ```typescript
 * @Module({
 *   imports: [PrismaModule],  // Sin @Global, esto sería necesario
 * })
 * ```
 *
 * Con @Global(), solo necesitas inyectar PrismaService en tu servicio:
 * ```typescript
 * constructor(private prisma: PrismaService) {}  // Funciona en cualquier módulo
 * ```
 */
import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Global()  // Hace que PrismaService esté disponible en toda la aplicación
@Module({
  providers: [PrismaService],  // Registra el servicio para inyección de dependencias
  exports: [PrismaService],    // Permite que otros módulos lo usen
})
export class PrismaModule {}
