import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  connectSocket,
  disconnectSocket,
  onActivityCreated,
  onActivityUpdated,
  onActivityStateChanged,
  onActivityDeleted,
  onResultChanged,
  onWorkerChanged,
  onImageChanged,
  removeAllListeners,
} from '../lib/socket';
import { useToast } from '../components/ToastProvider';
import { useAuth } from '../context/AuthContext';
import type { Actividad } from '../types';

export function useSocket() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const { token } = useAuth();

  useEffect(() => {
    if (!token) return;

    // Fallback silencioso: si WS falla (serverless), la app sigue con React Query
    void connectSocket().catch(() => {});

    const handleActivityCreated = (data: any) => {
      queryClient.setQueryData(['actividades'], (old: any) => {
        if (!old) return old;
        const exists = old.data?.some((a: Actividad) => a.id === data.id);
        if (exists) return old;
        return { ...old, data: [data, ...(old.data || [])], total: (old.total || 0) + 1 };
      });
      toast.info(`Nueva actividad: ${data.titulo}`);
    };

    const handleActivityUpdated = (data: any) => {
      queryClient.setQueryData(['actividades'], (old: any) => {
        if (!old) return old;
        return {
          ...old,
          data: old.data?.map((a: Actividad) => a.id === data.id ? { ...a, ...data } : a) || [],
        };
      });
      queryClient.setQueryData(['actividad', data.id], (old: any) => {
        if (!old) return old;
        return { ...old, ...data };
      });
    };

    const handleActivityStateChanged = (data: { activityId: number; estado: string; usuario: string }) => {
      queryClient.setQueryData(['actividades'], (old: any) => {
        if (!old) return old;
        return {
          ...old,
          data: old.data?.map((a: Actividad) =>
            a.id === data.activityId ? { ...a, estado: data.estado } : a
          ) || [],
        };
      });
      queryClient.invalidateQueries({ queryKey: ['actividad', data.activityId] });
      queryClient.invalidateQueries({ queryKey: ['historial', data.activityId] });
      toast.info(`${data.usuario} cambió estado a ${data.estado}`);
    };

    const handleActivityDeleted = (data: { activityId: number }) => {
      queryClient.setQueryData(['actividades'], (old: any) => {
        if (!old) return old;
        return {
          ...old,
          data: old.data?.filter((a: Actividad) => a.id !== data.activityId) || [],
          total: Math.max(0, (old.total || 1) - 1),
        };
      });
      toast.info('Actividad eliminada');
    };

    const handleResultChanged = (data: { activityId: number }) => {
      queryClient.invalidateQueries({ queryKey: ['actividad', data.activityId] });
    };

    const handleWorkerChanged = (data: { activityId: number; action: string; workerName: string }) => {
      queryClient.invalidateQueries({ queryKey: ['actividad', data.activityId] });
      queryClient.invalidateQueries({ queryKey: ['actividades'] });
      const action = data.action === 'assigned' ? 'asignado' : 'desasignado';
      toast.info(`${data.workerName} ${action}`);
    };

    const handleImageChanged = (data: { activityId: number }) => {
      queryClient.invalidateQueries({ queryKey: ['actividad', data.activityId] });
    };

    onActivityCreated(handleActivityCreated);
    onActivityUpdated(handleActivityUpdated);
    onActivityStateChanged(handleActivityStateChanged);
    onActivityDeleted(handleActivityDeleted);
    onResultChanged(handleResultChanged);
    onWorkerChanged(handleWorkerChanged);
    onImageChanged(handleImageChanged);

    return () => {
      removeAllListeners();
      disconnectSocket();
    };
  }, [queryClient, toast, token]);
}
