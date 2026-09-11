import { api } from './client';
import type { HistorialEntry } from '../types';

export type { HistorialEntry };

export const historialApi = {
  list: (actividadId: number) =>
    api.get<HistorialEntry[]>(`/actividades/${actividadId}/historial`),
};
