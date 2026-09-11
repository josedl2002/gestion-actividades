import { api } from './client';
import type { Actividad, ActividadDetail } from '../types';

interface ActividadesFilters {
  estado?: string;
  ubicacion?: string;
  fecha_inicio?: string;
  search?: string;
  page?: number;
  limit?: number;
}

interface ActividadesResponse {
  data: Actividad[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export const actividadesApi = {
  list: (filters?: ActividadesFilters) =>
    api.get<ActividadesResponse>('/actividades', { params: filters }),

  getOne: (id: number) =>
    api.get<ActividadDetail>(`/actividades/${id}`),

  create: (data: {
    titulo: string;
    descripcion?: string;
    ubicacion?: string;
    fecha_inicio: string;
    fecha_fin?: string;
  }) => api.post<Actividad>('/actividades', data),

  update: (id: number, data: Partial<{
    titulo: string;
    descripcion: string;
    ubicacion: string;
    fecha_inicio: string;
    fecha_fin: string;
  }>) => api.patch<Actividad>(`/actividades/${id}`, data),

  updateEstado: (id: number, estado: string, motivo?: string) =>
    api.patch<Actividad>(`/actividades/${id}/estado`, { estado, motivo }),

  delete: (id: number) =>
    api.delete(`/actividades/${id}`),

  getEstadisticas: () =>
    api.get<{ total: number; pendientes: number; enProceso: number; completadas: number; canceladas: number }>('/actividades/estadisticas'),
};
