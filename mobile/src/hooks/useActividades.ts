import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { actividadesApi } from '../api/actividades';
import { resultadosApi } from '../api/resultados';
import { historialApi } from '../api/historial';
import type { Actividad, ActividadDetail, EstadoActividad } from '../types';

interface ActividadesFilters {
  estado?: string;
  ubicacion?: string;
  fecha_inicio?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export function useActividades(filters?: ActividadesFilters) {
  const queryClient = useQueryClient();

  const { data: response, isLoading, refetch } = useQuery({
    queryKey: ['actividades', filters],
    queryFn: () => actividadesApi.list(filters).then((r) => r.data),
  });

  const actividades = response?.data || [];
  const total = response?.total || 0;
  const totalPages = response?.totalPages || 0;

  const estadoMutation = useMutation({
    mutationFn: ({ id, estado, motivo }: { id: number; estado: string; motivo?: string }) =>
      actividadesApi.updateEstado(id, estado, motivo),
    onMutate: async ({ id, estado }) => {
      await queryClient.cancelQueries({ queryKey: ['actividades'] });
      const previous = queryClient.getQueryData(['actividades', filters]);
      queryClient.setQueryData(['actividades', filters], (old: any) => {
        if (!old) return old;
        return {
          ...old,
          data: old.data?.map((a: Actividad) =>
            a.id === id ? { ...a, estado } : a
          ) || [],
        };
      });
      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['actividades', filters], context.previous);
      }
    },
    onSettled: (_data, _error, variables) => {
      queryClient.invalidateQueries({ queryKey: ['actividades'] });
      queryClient.invalidateQueries({ queryKey: ['actividad', variables.id] });
    },
  });

  const updateEstado = (id: number, estado: EstadoActividad, motivo?: string) => {
    estadoMutation.mutate({ id, estado, motivo });
  };

  return {
    actividades,
    total,
    totalPages,
    isLoading,
    refetch,
    updateEstado,
    isUpdatingEstado: estadoMutation.isPending,
    estadoError: estadoMutation.error,
  };
}

export function useActividadDetail(id: number) {
  const queryClient = useQueryClient();

  const { data: actividad, isLoading, refetch } = useQuery({
    queryKey: ['actividad', id],
    queryFn: () => actividadesApi.getOne(id).then((r) => r.data),
    refetchOnMount: true,
    refetchOnWindowFocus: true,
  });

  const resultMutation = useMutation({
    mutationFn: (data: { resultado: string; observacion?: string }) =>
      resultadosApi.create(id, data),
    onMutate: async (newResult) => {
      await queryClient.cancelQueries({ queryKey: ['actividad', id] });
      const previous = queryClient.getQueryData(['actividad', id]);
      queryClient.setQueryData(['actividad', id], (old: any) => {
        if (!old) return old;
        const tempResult = {
          id: Date.now(),
          resultado: newResult.resultado,
          observacion: newResult.observacion || '',
          created_at: new Date().toISOString(),
          registrado_por: 0,
          registrado_por_nombre: 'Tú',
          fecha_resultado: new Date().toISOString(),
        };
        return { ...old, resultados: [...(old.resultados || []), tempResult] };
      });
      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['actividad', id], context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['actividad', id] });
    },
  });

  const addResult = (resultado: string, observacion?: string) => {
    resultMutation.mutate({ resultado, observacion });
  };

  const updateResultMutation = useMutation({
    mutationFn: ({ resultadoId, data }: { resultadoId: number; data: Partial<{ resultado: string; observacion: string }> }) =>
      resultadosApi.update(id, resultadoId, data),
    onMutate: async ({ resultadoId, data }) => {
      await queryClient.cancelQueries({ queryKey: ['actividad', id] });
      const previous = queryClient.getQueryData(['actividad', id]);
      queryClient.setQueryData(['actividad', id], (old: any) => {
        if (!old) return old;
        return {
          ...old,
          resultados: old.resultados?.map((r: any) =>
            r.id === resultadoId ? { ...r, ...data } : r
          ) || [],
        };
      });
      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['actividad', id], context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['actividad', id] });
    },
  });

  const updateResult = (resultadoId: number, data: Partial<{ resultado: string; observacion: string }>) => {
    updateResultMutation.mutate({ resultadoId, data });
  };

  const deleteResultMutation = useMutation({
    mutationFn: (resultadoId: number) =>
      resultadosApi.delete(id, resultadoId),
    onMutate: async (resultadoId) => {
      await queryClient.cancelQueries({ queryKey: ['actividad', id] });
      const previous = queryClient.getQueryData(['actividad', id]);
      queryClient.setQueryData(['actividad', id], (old: any) => {
        if (!old) return old;
        return {
          ...old,
          resultados: old.resultados?.filter((r: any) => r.id !== resultadoId) || [],
        };
      });
      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['actividad', id], context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['actividad', id] });
    },
  });

  const deleteResult = (resultadoId: number) => {
    deleteResultMutation.mutate(resultadoId);
  };

  const addWorkerMutation = useMutation({
    mutationFn: (trabajadorId: number) =>
      import('../api/usuarios').then((m) =>
        m.usuariosApi.trabajadores.assign(id, trabajadorId)
      ),
    onMutate: async (trabajadorId) => {
      await queryClient.cancelQueries({ queryKey: ['actividad', id] });
      const previous = queryClient.getQueryData(['actividad', id]);
      queryClient.setQueryData(['actividad', id], (old: any) => {
        if (!old) return old;
        const exists = old.trabajadores?.some((t: any) => t.id === trabajadorId);
        if (exists) return old;
        return {
          ...old,
          trabajadores: [...(old.trabajadores || []), { id: trabajadorId, nombre: '', apellido: '' }],
        };
      });
      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['actividad', id], context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['actividad', id] });
      queryClient.invalidateQueries({ queryKey: ['actividades'] });
    },
  });

  const removeWorkerMutation = useMutation({
    mutationFn: (trabajadorId: number) =>
      import('../api/usuarios').then((m) =>
        m.usuariosApi.trabajadores.remove(id, trabajadorId)
      ),
    onMutate: async (trabajadorId) => {
      await queryClient.cancelQueries({ queryKey: ['actividad', id] });
      const previous = queryClient.getQueryData(['actividad', id]);
      queryClient.setQueryData(['actividad', id], (old: any) => {
        if (!old) return old;
        return {
          ...old,
          trabajadores: old.trabajadores?.filter((t: any) => t.id !== trabajadorId) || [],
        };
      });
      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['actividad', id], context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['actividad', id] });
      queryClient.invalidateQueries({ queryKey: ['actividades'] });
    },
  });

  const assignWorker = (trabajadorId: number) => {
    addWorkerMutation.mutate(trabajadorId);
  };

  const removeWorker = (trabajadorId: number) => {
    removeWorkerMutation.mutate(trabajadorId);
  };

  const deleteActividadMutation = useMutation({
    mutationFn: () => actividadesApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['actividades'] });
      queryClient.invalidateQueries({ queryKey: ['estadisticas'] });
    },
  });

  const deleteActividad = () => {
    deleteActividadMutation.mutate();
  };

  return {
    actividad,
    isLoading,
    refetch,
    addResult,
    isAddingResult: resultMutation.isPending,
    updateResult,
    isUpdatingResult: updateResultMutation.isPending,
    deleteResult,
    isDeletingResult: deleteResultMutation.isPending,
    assignWorker,
    isAssigningWorker: addWorkerMutation.isPending,
    assignWorkerError: addWorkerMutation.error,
    removeWorker,
    isRemovingWorker: removeWorkerMutation.isPending,
    deleteActividad,
    isDeletingActividad: deleteActividadMutation.isPending,
  };
}

export function useHistorial(actividadId: number) {
  const { data: historial = [], isLoading } = useQuery({
    queryKey: ['historial', actividadId],
    queryFn: () => historialApi.list(actividadId).then((r) => r.data),
    enabled: !!actividadId,
  });

  return { historial, isLoading };
}
