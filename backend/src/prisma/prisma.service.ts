/**
 * Servicio de conexión a la base de datos PostgreSQL.
 *
 * PrismaService es un "singleton" (solo existe una instancia en toda la app)
 * que extiende PrismaClient para agregar ciclo de vida de NestJS.
 *
 * ¿Por qué existe este archivo?
 * - PrismaClient maneja la conexión a PostgreSQL
 * - NestJS necesita saber cuándo conectar y desconectar
 * - OnModuleInit: se ejecuta cuando arranca la app → conecta a la DB
 * - OnModuleDestroy: se ejecuta cuando se apaga la app → desconecta de la DB
 *
 * Uso en otros servicios:
 * ```typescript
 * constructor(private prisma: PrismaService) {}
 * // Ahora puedes usar: this.prisma.usuarios.findMany(), etc.
 * ```
 *
 * @see https://www.prisma.io/docs/orm/more/help-and-troubleshooting/nextjs-prisma-app-development
 */
import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  /**
   * Se ejecuta automáticamente cuando el módulo Prisma se inicializa.
   * Establece la conexión con PostgreSQL usando la URL de DATABASE_URL en .env
   */
  async onModuleInit() {
    await this.$connect();
  }

  /**
   * Se ejecuta automáticamente cuando el módulo Prisma se destruye.
   * Cierra la conexión a PostgreSQL de forma limpia.
   */
  async onModuleDestroy() {
    await this.$disconnect();
  }
}
