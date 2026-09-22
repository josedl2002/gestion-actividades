import { io, Socket } from 'socket.io-client';
import { storage } from './storage';
import { API_URL } from '../config/api';

let socket: Socket | null = null;

export async function getSocket(): Promise<Socket | null> {
  try {
    if (!socket) {
      const token = await storage.getItem('token');
      socket = io(API_URL, {
        autoConnect: false,
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
        timeout: 5000,
        auth: { token },
      });
      // Fallback silencioso: el backend puede no exponer WS en serverless
      socket.on('connect_error', () => {
        /* sin log ni toast: la app sigue con React Query */
      });
    }
    return socket;
  } catch {
    return null;
  }
}

export async function connectSocket(): Promise<void> {
  try {
    const token = await storage.getItem('token');
    if (!token) return;

    const s = await getSocket();
    if (s && !s.connected) {
      s.connect();
    }
  } catch {
    // WS no disponible: no romper la app
  }
}

export function disconnectSocket(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

// Event types
export interface ActivityCreatedEvent {
  id: number;
  titulo: string;
  estado: string;
  encargado_id: number;
}

export interface ActivityUpdatedEvent {
  id: number;
  titulo: string;
  estado: string;
}

export interface ActivityStateChangedEvent {
  activityId: number;
  estado: string;
  usuario: string;
  motivo?: string;
}

export interface ActivityDeletedEvent {
  activityId: number;
}

export interface ResultChangedEvent {
  activityId: number;
  action: 'created' | 'updated' | 'deleted';
}

export interface WorkerChangedEvent {
  activityId: number;
  action: 'assigned' | 'removed';
  workerName: string;
}

export interface ImageChangedEvent {
  activityId: number;
  action: 'uploaded' | 'deleted';
}

async function on(
  event: string,
  callback: (data: any) => void,
): Promise<void> {
  const s = await getSocket();
  if (s) s.on(event, callback);
}

export async function onActivityCreated(
  callback: (data: ActivityCreatedEvent) => void,
): Promise<void> {
  await on('activity:created', callback);
}

export async function onActivityUpdated(
  callback: (data: ActivityUpdatedEvent) => void,
): Promise<void> {
  await on('activity:updated', callback);
}

export async function onActivityStateChanged(
  callback: (data: ActivityStateChangedEvent) => void,
): Promise<void> {
  await on('activity:stateChanged', callback);
}

export async function onActivityDeleted(
  callback: (data: ActivityDeletedEvent) => void,
): Promise<void> {
  await on('activity:deleted', callback);
}

export async function onResultChanged(
  callback: (data: ResultChangedEvent) => void,
): Promise<void> {
  await on('result:changed', callback);
}

export async function onWorkerChanged(
  callback: (data: WorkerChangedEvent) => void,
): Promise<void> {
  await on('worker:changed', callback);
}

export async function onImageChanged(
  callback: (data: ImageChangedEvent) => void,
): Promise<void> {
  await on('image:changed', callback);
}

export async function removeAllListeners(): Promise<void> {
  const s = await getSocket();
  if (s) s.removeAllListeners();
}

export async function removeListener(event: string): Promise<void> {
  const s = await getSocket();
  if (s) s.removeListener(event);
}
