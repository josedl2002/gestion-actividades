import { Platform } from 'react-native';
import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

function getSocketUrl(): string {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return `http://${window.location.hostname}:3000`;
  }
  return 'http://localhost:3000';
}

export function getSocket(): Socket {
  if (!socket) {
    socket = io(getSocketUrl(), {
      autoConnect: false,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });
  }
  return socket;
}

export function connectSocket(): void {
  const s = getSocket();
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

export interface CommentChangedEvent {
  activityId: number;
  action: 'created' | 'deleted';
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
export function onActivityCreated(callback: (data: ActivityCreatedEvent) => void): void {
  getSocket().on('activity:created', callback);
}

export function onActivityUpdated(callback: (data: ActivityUpdatedEvent) => void): void {
  getSocket().on('activity:updated', callback);
}

export function onActivityStateChanged(callback: (data: ActivityStateChangedEvent) => void): void {
  getSocket().on('activity:stateChanged', callback);
}

export function onActivityDeleted(callback: (data: ActivityDeletedEvent) => void): void {
  getSocket().on('activity:deleted', callback);
}

export function onResultChanged(callback: (data: ResultChangedEvent) => void): void {
  getSocket().on('result:changed', callback);
}

export function onCommentChanged(callback: (data: CommentChangedEvent) => void): void {
  getSocket().on('comment:changed', callback);
}

export function onWorkerChanged(callback: (data: WorkerChangedEvent) => void): void {
  getSocket().on('worker:changed', callback);
}

export function onImageChanged(callback: (data: ImageChangedEvent) => void): void {
  getSocket().on('image:changed', callback);
}

// Remove all listeners
export function removeAllListeners(): void {
  getSocket().removeAllListeners();
}

// Remove specific listener
export function removeListener(event: string): void {
  getSocket().removeListener(event);
}
