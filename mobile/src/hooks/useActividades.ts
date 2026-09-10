import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { actividadesApi } from '../api/actividades';
import { resultadosApi } from '../api/resultados';
import type { Actividad, ActividadDetail, EstadoActividad } from '../types';

interface ActividadesFilters {
  estado?: string;
  ubicacion?: string;
  fecha_inicio?: string;
}

export function useActividades(filters?: ActividadesFilters) {
  const queryClient = useQueryClient();

  const { data: actividades = [], isLoading, refetch } = useQuery({
    queryKey: ['actividades', filters],
    queryFn: () => actividadesApi.list(filters).then((r) => r.data),
  });

  const estadoMutation = useMutation({
    mutationFn: ({ id, estado }: { id: number; estado: string }) =>
      actividadesApi.updateEstado(id, estado),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['actividades'] });
    },
  });

  const updateEstado = (id: number, estado: EstadoActividad) => {
    estadoMutation.mutate({ id, estado });
  };

  return {
    actividades,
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
  });

  const resultMutation = useMutation({
    mutationFn: (data: { resultado: string; observacion?: string }) =>
      resultadosApi.create(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['actividad', id] });
    },
  });

  const addResult = (resultado: string, observacion?: string) => {
    resultMutation.mutate({ resultado, observacion });
  };

  const addWorkerMutation = useMutation({
    mutationFn: (trabajadorId: number) =>
      import('../api/usuarios').then((m) =>
        m.usuariosApi.trabajadores.assign(id, trabajadorId)
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['actividad', id] });
    },
  });

  const removeWorkerMutation = useMutation({
    mutationFn: (trabajadorId: number) =>
      import('../api/usuarios').then((m) =>
        m.usuariosApi.trabajadores.remove(id, trabajadorId)
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['actividad', id] });
    },
  });

  const assignWorker = (trabajadorId: number) => {
    addWorkerMutation.mutate(trabajadorId);
  };

  const removeWorker = (trabajadorId: number) => {
    removeWorkerMutation.mutate(trabajadorId);
  };

  return {
    actividad,
    isLoading,
    refetch,
    addResult,
    isAddingResult: resultMutation.isPending,
    assignWorker,
    isAssigningWorker: addWorkerMutation.isPending,
    assignWorkerError: addWorkerMutation.error,
    removeWorker,
    isRemovingWorker: removeWorkerMutation.isPending,
  };
}
