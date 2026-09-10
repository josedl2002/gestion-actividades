import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class ActivitiesGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  handleConnection(client: Socket) {
    console.log(`[WS] Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    console.log(`[WS] Client disconnected: ${client.id}`);
  }

  // Emit when an activity is created
  activityCreated(activity: any) {
    this.server.emit('activity:created', activity);
  }

  // Emit when an activity is updated
  activityUpdated(activity: any) {
    this.server.emit('activity:updated', activity);
  }

  // Emit when an activity state changes
  activityStateChanged(data: { activityId: number; estado: string; usuario: string; motivo?: string }) {
    this.server.emit('activity:stateChanged', data);
  }

  // Emit when an activity is deleted
  activityDeleted(activityId: number) {
    this.server.emit('activity:deleted', { activityId });
  }

  // Emit when a result is added/updated/deleted
  resultChanged(data: { activityId: number; action: 'created' | 'updated' | 'deleted' }) {
    this.server.emit('result:changed', data);
  }

  // Emit when a comment is added/deleted
  commentChanged(data: { activityId: number; action: 'created' | 'deleted' }) {
    this.server.emit('comment:changed', data);
  }

  // Emit when workers are assigned/removed
  workerChanged(data: { activityId: number; action: 'assigned' | 'removed'; workerName: string }) {
    this.server.emit('worker:changed', data);
  }

  // Emit when an image is uploaded/deleted
  imageChanged(data: { activityId: number; action: 'uploaded' | 'deleted' }) {
    this.server.emit('image:changed', data);
  }
}
