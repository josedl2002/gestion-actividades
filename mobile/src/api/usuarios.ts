import { api } from './client';
import type { User, Trabajador, PaginatedResponse } from '../types';

export const usuariosApi = {
  list: (params?: { rol?: string; search?: string; page?: number; limit?: number }) =>
    api.get<PaginatedResponse<User>>('/usuarios', { params }),

  getOne: (id: number) => api.get<User>(`/usuarios/${id}`),

  create: (data: {
    nombre: string;
    apellido: string;
    email: string;
    password: string;
    rol: string;
  }) => api.post<User>('/usuarios', data),

  update: (id: number, data: Partial<{
    nombre: string;
    apellido: string;
    email: string;
    password: string;
    rol: string;
    activo: boolean;
  }>) => api.patch<User>(`/usuarios/${id}`, data),

  remove: (id: number) => api.delete(`/usuarios/${id}`),

  trabajadores: {
    assign: (actividadId: number, trabajadorId: number) =>
      api.post(`/actividades/${actividadId}/trabajadores`, { trabajador_id: trabajadorId }),

    assignBulk: (actividadId: number, trabajadorIds: number[]) =>
      api.post(`/actividades/${actividadId}/trabajadores`, { trabajador_ids: trabajadorIds }),

    remove: (actividadId: number, trabajadorId: number) =>
      api.delete(`/actividades/${actividadId}/trabajadores/${trabajadorId}`),
  },
};
