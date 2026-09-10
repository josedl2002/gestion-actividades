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
import { ComentariosModule } from './comentarios/comentarios.module';
import { EventsModule } from './events/events.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    UsuariosModule,
    ActividadesModule,
    AsignacionesModule,
    ResultadosModule,
    ImagenesModule,
    HistorialModule,
    ComentariosModule,
    EventsModule,
  ],
})
export class AppModule {}
