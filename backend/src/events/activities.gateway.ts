import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';

interface AuthenticatedSocket extends Socket {
  data: {
    user?: {
      id: number;
      rol: string;
      nombre: string;
    };
  };
}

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
    private prisma: PrismaService,
  ) {}

  handleConnection(client: AuthenticatedSocket) {
    try {
      const token = client.handshake.auth?.token || client.handshake.headers?.authorization?.replace('Bearer ', '');
      if (!token) {
        client.disconnect();
        return;
      }
      const secret = this.configService.get<string>('JWT_SECRET');
      const payload = this.jwtService.verify(token, { secret }) as any;

      client.data.user = {
        id: payload.sub,
        rol: payload.rol,
        nombre: payload.nombre || 'Usuario',
      };

      client.join(`user:${payload.sub}`);

      if (payload.rol === 'ADMINISTRADOR') {
        client.join('admins');
      }

      console.log(`[WS] Client connected: ${client.id} (user:${payload.sub}, rol:${payload.rol})`);
    } catch {
      client.disconnect();
    }
  }

  handleDisconnect(client: AuthenticatedSocket) {
    const user = client.data.user;
    console.log(`[WS] Client disconnected: ${client.id} (user:${user?.id})`);
  }

  private getConnectedUserIds(): number[] {
    const userIds = new Set<number>();
    const sockets = this.server.sockets.sockets;
    sockets.forEach((socket: AuthenticatedSocket) => {
      if (socket.data.user?.id) {
        userIds.add(socket.data.user.id);
      }
    });
    return Array.from(userIds);
  }

  private emitToUsers(userIds: number[], event: string, data: any) {
    userIds.forEach((userId) => {
      this.server.to(`user:${userId}`).emit(event, data);
    });
  }

  activityCreated(activity: any) {
    this.server.emit('activity:created', activity);
  }

  activityUpdated(activity: any) {
    this.server.emit('activity:updated', activity);
  }

  async activityStateChanged(data: { activityId: number; estado: string; usuario: string; motivo?: string }) {
    const actividad = await this.prisma.actividades.findUnique({
      where: { id: BigInt(data.activityId) },
      include: {
        actividad_trabajador: {
          include: {
            trabajadores: { select: { usuario_id: true } },
          },
        },
      },
    });

    const userIds = new Set<number>();

    if (actividad) {
      userIds.add(Number(actividad.encargado_id));
      actividad.actividad_trabajador.forEach((at) => {
        userIds.add(Number(at.trabajadores.usuario_id));
      });
    }

    this.emitToUsers(Array.from(userIds), 'activity:stateChanged', data);
  }

  activityDeleted(activityId: number) {
    this.server.emit('activity:deleted', { activityId });
  }

  async resultChanged(data: { activityId: number; action: 'created' | 'updated' | 'deleted' }) {
    const actividad = await this.prisma.actividades.findUnique({
      where: { id: BigInt(data.activityId) },
      include: {
        actividad_trabajador: {
          include: {
            trabajadores: { select: { usuario_id: true } },
          },
        },
      },
    });

    const userIds = new Set<number>();

    if (actividad) {
      userIds.add(Number(actividad.encargado_id));
      actividad.actividad_trabajador.forEach((at) => {
        userIds.add(Number(at.trabajadores.usuario_id));
      });
    }

    this.emitToUsers(Array.from(userIds), 'result:changed', data);
  }

  async workerChanged(data: { activityId: number; action: 'assigned' | 'removed'; workerName: string }) {
    const actividad = await this.prisma.actividades.findUnique({
      where: { id: BigInt(data.activityId) },
      include: {
        actividad_trabajador: {
          include: {
            trabajadores: { select: { usuario_id: true } },
          },
        },
      },
    });

    const userIds = new Set<number>();

    if (actividad) {
      userIds.add(Number(actividad.encargado_id));
      actividad.actividad_trabajador.forEach((at) => {
        userIds.add(Number(at.trabajadores.usuario_id));
      });
    }

    this.emitToUsers(Array.from(userIds), 'worker:changed', data);
  }

  async imageChanged(data: { activityId: number; action: 'uploaded' | 'deleted' }) {
    const actividad = await this.prisma.actividades.findUnique({
      where: { id: BigInt(data.activityId) },
      include: {
        actividad_trabajador: {
          include: {
            trabajadores: { select: { usuario_id: true } },
          },
        },
      },
    });

    const userIds = new Set<number>();

    if (actividad) {
      userIds.add(Number(actividad.encargado_id));
      actividad.actividad_trabajador.forEach((at) => {
        userIds.add(Number(at.trabajadores.usuario_id));
      });
    }

    this.emitToUsers(Array.from(userIds), 'image:changed', data);
  }
}
