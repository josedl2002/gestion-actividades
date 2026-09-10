import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { actividadesApi } from '../api/actividades';
import { resultadosApi } from '../api/resultados';
import { historialApi } from '../api/historial';
import { comentariosApi } from '../api/comentarios';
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
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['actividades'] });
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

  const updateResultMutation = useMutation({
    mutationFn: ({ resultadoId, data }: { resultadoId: number; data: Partial<{ resultado: string; observacion: string }> }) =>
      resultadosApi.update(id, resultadoId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['actividad', id] });
    },
  });

  const updateResult = (resultadoId: number, data: Partial<{ resultado: string; observacion: string }>) => {
    updateResultMutation.mutate({ resultadoId, data });
  };

  const deleteResultMutation = useMutation({
    mutationFn: (resultadoId: number) =>
      resultadosApi.delete(id, resultadoId),
    onSuccess: () => {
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

export function useComentarios(actividadId: number) {
  const queryClient = useQueryClient();

  const { data: comentarios = [], isLoading } = useQuery({
    queryKey: ['comentarios', actividadId],
    queryFn: () => comentariosApi.list(actividadId).then((r) => r.data),
    enabled: !!actividadId,
  });

  const addMutation = useMutation({
    mutationFn: (contenido: string) =>
      comentariosApi.create(actividadId, { contenido }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comentarios', actividadId] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (comentarioId: number) =>
      comentariosApi.delete(actividadId, comentarioId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comentarios', actividadId] });
    },
  });

  const addComentario = (contenido: string) => {
    addMutation.mutate(contenido);
  };

  const deleteComentario = (comentarioId: number) => {
    deleteMutation.mutate(comentarioId);
  };

  return {
    comentarios,
    isLoading,
    addComentario,
    isAdding: addMutation.isPending,
    deleteComentario,
    isDeleting: deleteMutation.isPending,
  };
}
