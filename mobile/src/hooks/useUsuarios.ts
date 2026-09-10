import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { usuariosApi } from '../api/usuarios';
import type { User } from '../types';

export function useUsuarios(params?: { rol?: string }) {
  const queryClient = useQueryClient();

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['usuarios', params],
    queryFn: () => usuariosApi.list(params).then((r) => r.data),
  });

  const createMutation = useMutation({
    mutationFn: (data: { nombre: string; apellido: string; email: string; password: string; rol: string }) =>
      usuariosApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['usuarios'] });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<User> & { password?: string } }) =>
      usuariosApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['usuarios'] });
    },
  });

  const removeMutation = useMutation({
    mutationFn: (id: number) => usuariosApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['usuarios'] });
    },
  });

  const create = (data: { nombre: string; apellido: string; email: string; password: string; rol: string }) =>
    createMutation.mutateAsync(data);

  const update = (id: number, data: Partial<User> & { password?: string }) =>
    updateMutation.mutateAsync({ id, data });

  const remove = (id: number) =>
    removeMutation.mutateAsync(id);

  return {
    users,
    isLoading,
    create,
    isCreating: createMutation.isPending,
    update,
    isUpdating: updateMutation.isPending,
    remove,
    isRemoving: removeMutation.isPending,
    error: createMutation.error || updateMutation.error || removeMutation.error,
  };
}
