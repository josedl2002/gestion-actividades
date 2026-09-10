import { api } from './client';
import type { Actividad, ActividadDetail } from '../types';

interface ActividadesFilters {
  estado?: string;
  ubicacion?: string;
  fecha_inicio?: string;
}

export const actividadesApi = {
  list: (filters?: ActividadesFilters) =>
    api.get<Actividad[]>('/actividades', { params: filters }),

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

  updateEstado: (id: number, estado: string) =>
    api.patch<Actividad>(`/actividades/${id}/estado`, { estado }),
};
