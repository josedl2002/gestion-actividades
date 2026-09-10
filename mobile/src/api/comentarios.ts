import { api } from './client';

export interface Comentario {
  id: number;
  actividad_id: number;
  usuario_id: number;
  usuario_nombre: string;
  contenido: string;
  created_at: string;
}

export const comentariosApi = {
  list: (actividadId: number) =>
    api.get<Comentario[]>(`/actividades/${actividadId}/comentarios`),

  create: (actividadId: number, data: { contenido: string }) =>
    api.post<Comentario>(`/actividades/${actividadId}/comentarios`, data),

  delete: (actividadId: number, comentarioId: number) =>
    api.delete(`/actividades/${actividadId}/comentarios/${comentarioId}`),
};
