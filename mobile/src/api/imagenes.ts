import * as ImagePicker from 'expo-image-picker';
import { api } from './client';
import type { Imagen } from '../types';

export const imagenesApi = {
  list: (actividadId: number) =>
    api.get<Imagen[]>(`/actividades/${actividadId}/imagenes`),

  upload: async (actividadId: number, descripcion?: string) => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });
    if (result.canceled) return null;

    const formData = new FormData();
    const uri = result.assets[0].uri;
    const filename = uri.split('/').pop() || 'photo.jpg';
    const match = /\.(\w+)$/.exec(filename);
    const type = match ? `image/${match[1]}` : 'image/jpeg';

    formData.append('imagen', { uri, name: filename, type } as any);
    if (descripcion) formData.append('descripcion', descripcion);

    return api.post<Imagen>(`/actividades/${actividadId}/imagenes`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  remove: (id: number) => api.delete(`/imagenes/${id}`),
};
