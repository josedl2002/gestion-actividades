/**
 * Módulo raíz de la aplicación.
 *
 * Este es el archivo que NestJS usa como punto de partida. Aquí se
 * importan TODOS los módulos que componen el sistema.
 *
 * Piensa en esto como el "plano de la casa": cada módulo es una habitación
 * con su propia funcionalidad (auth, usuarios, actividades, etc.)
 *
 * Módulos importados:
 * - ConfigModule: Variables de entorno (.env) disponibles en toda la app
 * - PrismaModule: Conexión a la base de datos (disponible globalmente)
 * - AuthModule: Login, JWT, autenticación
 * - UsuariosModule: CRUD de usuarios
 * - ActividadesModule: CRUD de actividades + Kanban
 * - AsignacionesModule: Asignar/quitar trabajadores a actividades
 * - ResultadosModule: Resultados y notas de actividades
 * - ImagenesModule: Upload de evidencia fotográfica
 * - HistorialModule: Log de auditoría de cambios de estado
 * - EventsModule: WebSocket para tiempo real
 */
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsuariosModule } from './usuarios/usuarios.module';
import { ActividadesModule } from './actividades/actividades.module';
import { AsignacionesModule } from './asignaciones/asignaciones.module';
import { ResultadosModule } from './resultados/resultados.module';
import { ImagenesModule } from './imagenes/imagenes.module';
import { HistorialModule } from './historial/historial.module';
import { EventsModule } from './events/events.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }), // Variables de .env accesibles en cualquier módulo
    PrismaModule,       // Conexión a PostgreSQL (global: disponible en todos los módulos)
    AuthModule,         // Login y autenticación JWT
    UsuariosModule,     // CRUD de usuarios (admin, encargado, trabajador)
    ActividadesModule,  // CRUD de actividades del tablero Kanban
    AsignacionesModule, // Asignar trabajadores a actividades
    ResultadosModule,   // Resultados y notas de actividades
    ImagenesModule,     // Upload y gestión de imágenes
    HistorialModule,    // Log de auditoría de cambios de estado
    EventsModule,       // WebSocket para notificaciones en tiempo real
  ],
})
export class AppModule {}
