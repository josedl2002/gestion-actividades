/**
 * Gateway WebSocket — Notificaciones en tiempo real.
 *
 * Este archivo maneja la comunicación en tiempo real entre el backend
 * y todos los clientes conectados (navegadores, apps móviles).
 *
 * ¿Qué es WebSocket?
 * HTTP es "petición → respuesta": el cliente pregunta y el servidor responde.
 * WebSocket es "conexión abierta": ambos pueden enviar mensajes en cualquier momento.
 * Esto permite notificaciones instantáneas sin que el cliente tenga que refrescar.
 *
 * ¿Cómo funciona?
 * 1. El cliente se conecta enviando su token JWT
 * 2. El gateway verifica el token y lo agrega a una "sala" (room)
 * 3. Cuando algo cambia (actividad creada, estado modificado, etc.)
 * 4. El gateway envía el evento solo a los usuarios relevantes
 *
 * ¿A quién se le envía cada evento?
 * - activity:created → A TODOS (aparece en el tablero de todos)
 * - activity:updated → A TODOS (se actualiza en el tablero de todos)
 * - activity:stateChanged → Solo al encargado + trabajadores asignados
 * - activity:deleted → A TODOS (desaparece del tablero de todos)
 * - result:changed → Solo al encargado + trabajadores asignados
 * - worker:changed → Solo al encargado + trabajadores asignados
 * - image:changed → Solo al encargado + trabajadores asignados
 *
 * ¿Por qué no enviar todo a todos?
 * Para no sobrecargar a los usuarios que no están involucrados.
 * Un trabajador no necesita saber que cambió el estado de una actividad ajena.
 *
 * @see https://docs.nestjs.com/websockets/gateways
 *
 * NOTA Vercel/serverless:
 * En producción (NODE_ENV=production) Socket.IO no puede mantenerse vivo
 * en un entrypoint serverless. Todos los métodos públicos hacen no-op.
 *
 * TODO Supabase Realtime (reemplazo en serverless — sin implementar):
 * - Crear un canal: supabase.channel('actividades')
 * - Escuchar cambios de tablas o usar Broadcast para publicar:
 *     activity:created | activity:updated | activity:stateChanged |
 *     activity:deleted | result:changed | worker:changed | image:changed
 * - El frontend suscribiría ese canal en lugar de socket.io-client,
 *   manteniendo los mismos nombres de evento y payloads.
 */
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

/**
 * true cuando el gateway debe permanecer inactivo:
 * - producción (Vercel/serverless no soporta WS persistente)
 * - o cuando Nest aún no ha adjuntado el servidor Socket.IO
 */
function isGatewayDisabled(): boolean {
  return process.env.NODE_ENV === 'production';
}

/**
 * Extensión de Socket que incluye datos del usuario autenticado.
 *
 * Después de verificar el JWT, se guarda información del usuario
 * en client.data.user para uso posterior en los métodos de envío.
 */
interface AuthenticatedSocket extends Socket {
  data: {
    user?: {
      id: number;    // ID del usuario
      rol: string;   // Rol del usuario
      nombre: string; // Nombre para logs
    };
  };
}

@WebSocketGateway({
  cors: {
    // Mismos orígenes permitidos que el backend HTTP
    origin: process.env.CORS_ORIGINS
      ? process.env.CORS_ORIGINS.split(',').map((o) => o.trim())
      : ['http://localhost:3000', 'http://localhost:5173', 'http://localhost:8081'],
    credentials: true,
  },
})
export class ActivitiesGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server; // Instancia del servidor Socket.IO

  constructor(
    private jwtService: JwtService,
    private configService: ConfigService,
    private prisma: PrismaService,
  ) {}

  /**
   * Se ejecuta cuando un cliente se conecta.
   *
   * Flujo:
   * 1. Extraer token del handshake (header Authorization o auth.token)
   * 2. Verificar token con JWT_SECRET
   * 3. Guardar datos del usuario en client.data.user
   * 4. Unir al cliente a su sala personal (user:{id})
   * 5. Si es admin, unir a la sala "admins"
   *
   * @param client - Socket del cliente que se conecta
   */
  handleConnection(client: AuthenticatedSocket) {
    if (isGatewayDisabled() || !this.server) {
      client.disconnect();
      return;
    }
    try {
      // El token puede venir en dos lugares:
      // - client.handshake.auth.token (preferido)
      // - Header Authorization: Bearer <token>
      const token = client.handshake.auth?.token || client.handshake.headers?.authorization?.replace('Bearer ', '');
      if (!token) {
        client.disconnect(); // Sin token → no autenticado → desconectar
        return;
      }

      // Verificar que el token sea válido
      const secret = this.configService.get<string>('JWT_SECRET');
      const payload = this.jwtService.verify(token, { secret }) as any;

      // Guardar datos del usuario para uso posterior
      client.data.user = {
        id: payload.sub,
        rol: payload.rol,
        nombre: payload.nombre || 'Usuario',
      };

      // Unir a sala personal: cada usuario tiene su sala "user:{id}"
      // Esto permite enviar mensajes solo a un usuario específico
      client.join(`user:${payload.sub}`);

      // Los admins también se unen a la sala "admins"
      if (payload.rol === 'ADMINISTRADOR') {
        client.join('admins');
      }

      console.log(`[WS] Client connected: ${client.id} (user:${payload.sub}, rol:${payload.rol})`);
    } catch {
      // Token inválido → desconectar
      client.disconnect();
    }
  }

  /**
   * Se ejecuta cuando un cliente se desconecta.
   * Útil para logs de depuración.
   */
  handleDisconnect(client: AuthenticatedSocket) {
    const user = client.data.user;
    console.log(`[WS] Client disconnected: ${client.id} (user:${user?.id})`);
  }

  /**
   * Obtiene la lista de IDs de usuarios actualmente conectados.
   *
   * @returns Array de IDs de usuarios conectados
   */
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

  /**
   * Envía un evento a una lista específica de usuarios.
   *
   * @param userIds - IDs de los usuarios destinatarios
   * @param event - Nombre del evento (ej: 'activity:stateChanged')
   * @param data - Datos del evento
   */
  private emitToUsers(userIds: number[], event: string, data: any) {
    userIds.forEach((userId) => {
      this.server.to(`user:${userId}`).emit(event, data);
    });
  }

  /**
   * Notifica a TODOS los conectados que se creó una actividad.
   * Se envía a todos porque la nueva actividad aparece en el tablero de todos.
   */
  activityCreated(activity: any) {
    if (isGatewayDisabled() || !this.server) return;
    this.server.emit('activity:created', activity);
  }

  /**
   * Notifica a TODOS los conectados que se actualizó una actividad.
   * Se envía a todos porque los cambios se reflejan en el tablero de todos.
   */
  activityUpdated(activity: any) {
    if (isGatewayDisabled() || !this.server) return;
    this.server.emit('activity:updated', activity);
  }

  /**
   * Notifica solo a los involucrados que cambió el estado de una actividad.
   *
   * ¿Por qué no a todos?
   * Porque el cambio de estado solo le importa al encargado y a los
   * trabajadores asignados. Los demás no necesitan recibir esta notificación.
   *
   * @param data - Datos del cambio: activityId, nuevo estado, usuario que cambió, motivo
   */
  async activityStateChanged(data: { activityId: number; estado: string; usuario: string; motivo?: string }) {
    if (isGatewayDisabled() || !this.server) return;
    // Buscar la actividad para saber quiénes son los involucrados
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
      userIds.add(Number(actividad.encargado_id)); // Encargado siempre recibe
      // Trabajadores asignados también reciben
      actividad.actividad_trabajador.forEach((at) => {
        userIds.add(Number(at.trabajadores.usuario_id));
      });
    }

    this.emitToUsers(Array.from(userIds), 'activity:stateChanged', data);
  }

  /**
   * Notifica a TODOS que se eliminó una actividad.
   * Se envía a todos porque la actividad desaparece del tablero de todos.
   */
  activityDeleted(activityId: number) {
    if (isGatewayDisabled() || !this.server) return;
    this.server.emit('activity:deleted', { activityId });
  }

  /**
   * Notifica a los involucrados sobre cambios en resultados.
   * Solo al encargado + trabajadores asignados.
   */
  async resultChanged(data: { activityId: number; action: 'created' | 'updated' | 'deleted' }) {
    if (isGatewayDisabled() || !this.server) return;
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

  /**
   * Notifica a los involucrados cuando se asigna o desasigna un trabajador.
   * Solo al encargado + trabajadores asignados.
   */
  async workerChanged(data: { activityId: number; action: 'assigned' | 'removed'; workerName: string }) {
    if (isGatewayDisabled() || !this.server) return;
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

  /**
   * Notifica a los involucrados cuando se sube o elimina una imagen.
   * Solo al encargado + trabajadores asignados.
   */
  async imageChanged(data: { activityId: number; action: 'uploaded' | 'deleted' }) {
    if (isGatewayDisabled() || !this.server) return;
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
