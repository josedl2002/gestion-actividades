import { useMutation, useQueryClient } from '@tanstack/react-query';
import { imagenesApi } from '../api/imagenes';

export function useImageUpload(actividadId: number) {
  const queryClient = useQueryClient();

  const uploadMutation = useMutation({
    mutationFn: ({ uri, descripcion }: { uri: string; descripcion?: string }) =>
      imagenesApi.uploadWithFormData(actividadId, uri, descripcion),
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

  const upload = (uri: string, descripcion?: string) =>
    uploadMutation.mutateAsync({ uri, descripcion });
  const remove = (imagenId: number) => removeMutation.mutateAsync(imagenId);

  return {
    upload,
    isUploading: uploadMutation.isPending,
    uploadError: uploadMutation.error,
    remove,
    isRemoving: removeMutation.isPending,
    error: uploadMutation.error || removeMutation.error,
  };
}
