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

export function useSocket() {
  const queryClient = useQueryClient();

  useEffect(() => {
    connectSocket();

    const handleActivityCreated = () => {
      queryClient.invalidateQueries({ queryKey: ['actividades'] });
    };

    const handleActivityUpdated = () => {
      queryClient.invalidateQueries({ queryKey: ['actividades'] });
    };

    const handleActivityStateChanged = (data: { activityId: number }) => {
      queryClient.invalidateQueries({ queryKey: ['actividades'] });
      queryClient.invalidateQueries({ queryKey: ['actividad', data.activityId] });
      queryClient.invalidateQueries({ queryKey: ['historial', data.activityId] });
    };

    const handleActivityDeleted = () => {
      queryClient.invalidateQueries({ queryKey: ['actividades'] });
    };

    const handleResultChanged = (data: { activityId: number }) => {
      queryClient.invalidateQueries({ queryKey: ['actividad', data.activityId] });
    };

    const handleWorkerChanged = (data: { activityId: number }) => {
      queryClient.invalidateQueries({ queryKey: ['actividad', data.activityId] });
      queryClient.invalidateQueries({ queryKey: ['actividades'] });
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
  }, [queryClient]);
}
