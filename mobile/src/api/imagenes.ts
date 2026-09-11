import { Platform } from 'react-native';
import { api } from './client';
import type { Imagen } from '../types';

const ALLOWED_MIME = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
const ALLOWED_EXT = ['jpg', 'jpeg', 'png', 'gif', 'webp'];

export const imagenesApi = {
  list: (actividadId: number) =>
    api.get<Imagen[]>(`/actividades/${actividadId}/imagenes`),

  uploadWithFormData: async (actividadId: number, uri: string, descripcion?: string) => {
    const formData = new FormData();

    if (Platform.OS === 'web' && (uri.startsWith('blob:') || uri.startsWith('data:'))) {
      const response = await fetch(uri);
      const blob = await response.blob();

      if (!ALLOWED_MIME.includes(blob.type)) {
        throw new Error(`Tipo de archivo no permitido (${blob.type || 'desconocido'}). Solo se aceptan: JPG, PNG, GIF, WEBP`);
      }

      const ext = blob.type.split('/')[1] === 'jpeg' ? 'jpg' : blob.type.split('/')[1];
      const filename = `photo.${ext}`;
      const file = new File([blob], filename, { type: blob.type });
      formData.append('imagen', file, filename);
    } else {
      const filename = uri.split('/').pop() || 'photo.jpg';
      const ext = filename.split('.').pop()?.toLowerCase() || 'jpg';

      if (!ALLOWED_EXT.includes(ext)) {
        throw new Error(`Tipo de archivo no permitido (.${ext}). Solo se aceptan: ${ALLOWED_EXT.join(', ').toUpperCase()}`);
      }

      const type = ext === 'jpg' ? 'image/jpeg' : `image/${ext}`;
      formData.append('imagen', { uri, name: filename, type } as any);
    }

    if (descripcion) formData.append('descripcion', descripcion);

    return api.post<Imagen>(`/actividades/${actividadId}/imagenes`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  update: (id: number, descripcion: string) =>
    api.patch<Imagen>(`/imagenes/${id}`, { descripcion }),

  remove: (id: number) => api.delete(`/imagenes/${id}`),
};
