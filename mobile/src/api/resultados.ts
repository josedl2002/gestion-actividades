import { api } from './client';
import type { Resultado } from '../types';

export const resultadosApi = {
  list: (actividadId: number) =>
    api.get<Resultado[]>(`/actividades/${actividadId}/resultados`),

  create: (actividadId: number, data: { resultado: string; observacion?: string }) =>
    api.post<Resultado>(`/actividades/${actividadId}/resultados`, data),
};
