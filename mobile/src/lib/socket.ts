import { io, Socket } from 'socket.io-client';
import { storage } from './storage';
import { API_URL } from '../config/api';

let socket: Socket | null = null;

export async function getSocket(): Promise<Socket> {
  if (!socket) {
    const token = await storage.getItem('token');
    socket = io(API_URL, {
      autoConnect: false,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      auth: { token },
    });
  }
  return socket;
}

export async function connectSocket(): Promise<void> {
  const token = await storage.getItem('token');
  if (!token) return;

  const s = await getSocket();
  if (!s.connected) {
    s.connect();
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

// Socket event listeners
export async function onActivityCreated(callback: (data: ActivityCreatedEvent) => void): Promise<void> {
  (await getSocket()).on('activity:created', callback);
}

export async function onActivityUpdated(callback: (data: ActivityUpdatedEvent) => void): Promise<void> {
  (await getSocket()).on('activity:updated', callback);
}

export async function onActivityStateChanged(callback: (data: ActivityStateChangedEvent) => void): Promise<void> {
  (await getSocket()).on('activity:stateChanged', callback);
}

export async function onActivityDeleted(callback: (data: ActivityDeletedEvent) => void): Promise<void> {
  (await getSocket()).on('activity:deleted', callback);
}

export async function onResultChanged(callback: (data: ResultChangedEvent) => void): Promise<void> {
  (await getSocket()).on('result:changed', callback);
}

export async function onWorkerChanged(callback: (data: WorkerChangedEvent) => void): Promise<void> {
  (await getSocket()).on('worker:changed', callback);
}

export async function onImageChanged(callback: (data: ImageChangedEvent) => void): Promise<void> {
  (await getSocket()).on('image:changed', callback);
}

// Remove all listeners
export async function removeAllListeners(): Promise<void> {
  (await getSocket()).removeAllListeners();
}

// Remove specific listener
export async function removeListener(event: string): Promise<void> {
  (await getSocket()).removeListener(event);
}
