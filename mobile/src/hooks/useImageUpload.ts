import { useMutation, useQueryClient } from '@tanstack/react-query';
import { imagenesApi } from '../api/imagenes';

export function useImageUpload(actividadId: number) {
  const queryClient = useQueryClient();

  const uploadMutation = useMutation({
    mutationFn: (descripcion?: string) => imagenesApi.upload(actividadId, descripcion),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['actividad', actividadId] });
    },
  });

  const removeMutation = useMutation({
    mutationFn: (imagenId: number) => imagenesApi.remove(imagenId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['actividad', actividadId] });
    },
  });

  const upload = (descripcion?: string) => uploadMutation.mutateAsync(descripcion);
  const remove = (imagenId: number) => removeMutation.mutateAsync(imagenId);

  return {
    upload,
    isUploading: uploadMutation.isPending,
    remove,
    isRemoving: removeMutation.isPending,
    error: uploadMutation.error || removeMutation.error,
  };
}
