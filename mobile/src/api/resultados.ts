import { api } from './client';
import type { Resultado } from '../types';

export const resultadosApi = {
  list: (actividadId: number) =>
    api.get<Resultado[]>(`/actividades/${actividadId}/resultados`),

  getOne: (actividadId: number, resultadoId: number) =>
    api.get<Resultado>(`/actividades/${actividadId}/resultados/${resultadoId}`),

  create: (actividadId: number, data: { resultado: string; observacion?: string }) =>
    api.post<Resultado>(`/actividades/${actividadId}/resultados`, data),

  update: (actividadId: number, resultadoId: number, data: Partial<{ resultado: string; observacion: string }>) =>
    api.patch<Resultado>(`/actividades/${actividadId}/resultados/${resultadoId}`, data),

  delete: (actividadId: number, resultadoId: number) =>
    api.delete(`/actividades/${actividadId}/resultados/${resultadoId}`),
};
