import { api } from './client';

export interface HistorialEntry {
  id: number;
  actividad_id: number;
  usuario_id: number;
  usuario_nombre: string;
  estado_anterior: string;
  estado_nuevo: string;
  motivo: string | null;
  created_at: string;
}

export const historialApi = {
  list: (actividadId: number) =>
    api.get<HistorialEntry[]>(`/actividades/${actividadId}/historial`),
};
