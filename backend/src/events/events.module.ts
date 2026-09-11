import { Module } from '@nestjs/common';
import { ActivitiesGateway } from './activities.gateway';

@Module({
  providers: [ActivitiesGateway],
  exports: [ActivitiesGateway],
})
export class EventsModule {}
