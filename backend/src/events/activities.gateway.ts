import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

@WebSocketGateway({
  cors: {
    origin: process.env.CORS_ORIGINS
      ? process.env.CORS_ORIGINS.split(',').map((o) => o.trim())
      : ['http://localhost:3000', 'http://localhost:5173', 'http://localhost:8081'],
    credentials: true,
  },
})
export class ActivitiesGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  constructor(
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  handleConnection(client: Socket) {
    try {
      const token = client.handshake.auth?.token || client.handshake.headers?.authorization?.replace('Bearer ', '');
      if (!token) {
        client.disconnect();
        return;
      }
      const secret = this.configService.get<string>('JWT_SECRET');
      this.jwtService.verify(token, { secret });
      console.log(`[WS] Client connected: ${client.id}`);
    } catch {
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    console.log(`[WS] Client disconnected: ${client.id}`);
  }

  activityCreated(activity: any) {
    this.server.emit('activity:created', activity);
  }

  activityUpdated(activity: any) {
    this.server.emit('activity:updated', activity);
  }

  activityStateChanged(data: { activityId: number; estado: string; usuario: string; motivo?: string }) {
    this.server.emit('activity:stateChanged', data);
  }

  activityDeleted(activityId: number) {
    this.server.emit('activity:deleted', { activityId });
  }

  resultChanged(data: { activityId: number; action: 'created' | 'updated' | 'deleted' }) {
    this.server.emit('result:changed', data);
  }

  workerChanged(data: { activityId: number; action: 'assigned' | 'removed'; workerName: string }) {
    this.server.emit('worker:changed', data);
  }

  imageChanged(data: { activityId: number; action: 'uploaded' | 'deleted' }) {
    this.server.emit('image:changed', data);
  }
}
