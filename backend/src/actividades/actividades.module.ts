import { Module } from '@nestjs/common';
import { ActividadesService } from './actividades.service';
import { ActividadesController } from './actividades.controller';
import { HistorialModule } from '../historial/historial.module';
import { EventsModule } from '../events/events.module';

@Module({
  imports: [HistorialModule, EventsModule],
  controllers: [ActividadesController],
  providers: [ActividadesService],
  exports: [ActividadesService],
})
export class ActividadesModule {}
