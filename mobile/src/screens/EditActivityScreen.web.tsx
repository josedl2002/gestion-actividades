import React, { useState, useEffect, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useActividadDetail } from '../hooks/useActividades';
import { actividadesApi } from '../api/actividades';
import WebModal from '../components/web/WebModal';
import Skeleton from '../components/Skeleton';
import { COLORS } from '../lib/constants';
import { webForm, webButton } from '../lib/webStyles';
import { extractError } from '../lib/errorHandler';
import { useToast } from '../components/web/Toast';

interface EditActivityScreenProps {
  route?: { params?: { id?: number } };
  onNavigate?: (screen: string, params?: any) => void;
}

export default function EditActivityScreen({ route, onNavigate }: EditActivityScreenProps) {
  const activityId = route?.params?.id || 0;
  const { actividad, isLoading } = useActividadDetail(activityId);
  const toast = useToast();
  const queryClient = useQueryClient();
  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [ubicacion, setUbicacion] = useState('');
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (actividad) {
      setTitulo(actividad.titulo);
      setDescripcion(actividad.descripcion || '');
      setUbicacion(actividad.ubicacion || '');
      setFechaInicio(actividad.fecha_inicio.split('T')[0]);
      setFechaFin(actividad.fecha_fin ? actividad.fecha_fin.split('T')[0] : '');
    }
  }, [actividad]);

  const handleBack = () => onNavigate?.('ActivityDetail', { id: activityId });

  const validate = useCallback(() => {
    const errs: Record<string, string> = {};
    if (!titulo.trim()) errs.titulo = 'El título es requerido';
    if (!fechaInicio) errs.fechaInicio = 'La fecha de inicio es requerida';
    if (fechaFin && new Date(fechaFin) < new Date(fechaInicio)) {
      errs.fechaFin = 'La fecha fin no puede ser anterior a la inicio';
    }
    return errs;
  }, [titulo, fechaInicio, fechaFin]);

  const handleBlur = (field: string) => () => {
    setTouched(prev => ({ ...prev, [field]: true }));
    const errs = validate();
    setErrors(prev => ({ ...prev, [field]: errs[field] || '' }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    setTouched({ titulo: true, fechaInicio: true });
    if (Object.keys(errs).length > 0) return;

    setLoading(true);
    try {
      await actividadesApi.update(activityId, {
        titulo: titulo.trim(),
        descripcion: descripcion.trim() || undefined,
        ubicacion: ubicacion.trim() || undefined,
        fecha_inicio: fechaInicio,
        fecha_fin: fechaFin || undefined,
      });
      toast.success('Actividad actualizada');
      queryClient.invalidateQueries({ queryKey: ['actividad', activityId] });
      queryClient.invalidateQueries({ queryKey: ['actividades'] });
      handleBack();
    } catch (err: any) {
      const parsed = extractError(err);
      toast.error(parsed.message);
    } finally {
      setLoading(false);
    }
  };

  const getInputStyle = (field: string): React.CSSProperties => {
    const base: React.CSSProperties = { ...webForm.input };
    if (touched[field] && errors[field]) {
      return { ...base, ...webForm.errorInput };
    }
    return base;
  };

  if (isLoading || !actividad) {
    return (
      <div style={{ padding: 20 }}>
        <Skeleton height={28} width="40%" style={{ marginBottom: 20 }} />
        <Skeleton height={40} borderRadius={8} style={{ marginBottom: 12 }} />
        <Skeleton height={80} borderRadius={8} style={{ marginBottom: 12 }} />
        <Skeleton height={40} borderRadius={8} style={{ marginBottom: 12 }} />
        <Skeleton height={40} borderRadius={8} />
      </div>
    );
  }

  return (
    <WebModal
      visible={true}
      title="Editar Actividad"
      onClose={handleBack}
      size="md"
      footer={
        <>
          <button onClick={handleBack} style={webButton.secondary} disabled={loading}>
            Cancelar
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading}
            style={{
              ...webButton.primary,
              ...(loading ? webButton.disabled : {}),
            }}
          >
            {loading ? 'Guardando...' : 'Guardar Cambios'}
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit}>
        <div style={webForm.group}>
          <label style={webForm.label}>
            Título<span style={webForm.requiredStar}>*</span>
          </label>
          <input
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            onBlur={handleBlur('titulo')}
            placeholder="Título de la actividad"
            style={getInputStyle('titulo')}
            autoComplete="off"
          />
          {touched.titulo && errors.titulo && (
            <div style={webForm.errorText}>{errors.titulo}</div>
          )}
        </div>

        <div style={webForm.group}>
          <label style={webForm.label}>Descripción</label>
          <textarea
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            placeholder="Descripción (opcional)"
            style={webForm.textarea}
            rows={3}
          />
        </div>

        <div style={webForm.group}>
          <label style={webForm.label}>Ubicación</label>
          <input
            value={ubicacion}
            onChange={(e) => setUbicacion(e.target.value)}
            placeholder="Ej: Edificio A, Piso 3"
            style={webForm.input}
            autoComplete="off"
          />
        </div>

        <div style={{ display: 'flex', gap: 12 }}>
          <div style={{ flex: 1, ...webForm.group }}>
            <label style={webForm.label}>
              Fecha inicio<span style={webForm.requiredStar}>*</span>
            </label>
            <input
              type="date"
              value={fechaInicio}
              onChange={(e) => setFechaInicio(e.target.value)}
              onBlur={handleBlur('fechaInicio')}
              style={getInputStyle('fechaInicio')}
            />
            {touched.fechaInicio && errors.fechaInicio && (
              <div style={webForm.errorText}>{errors.fechaInicio}</div>
            )}
          </div>
          <div style={{ flex: 1, ...webForm.group }}>
            <label style={webForm.label}>Fecha fin</label>
            <input
              type="date"
              value={fechaFin}
              onChange={(e) => setFechaFin(e.target.value)}
              style={webForm.input}
              min={fechaInicio || undefined}
            />
          </div>
        </div>
      </form>
    </WebModal>
  );
}
