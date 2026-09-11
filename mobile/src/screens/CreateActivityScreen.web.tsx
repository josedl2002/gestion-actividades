import React, { useState, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { actividadesApi } from '../api/actividades';
import WebModal from '../components/web/WebModal';
import { COLORS } from '../lib/constants';
import { webForm, webButton } from '../lib/webStyles';
import { extractError } from '../lib/errorHandler';
import { useToast } from '../components/web/Toast';

interface CreateActivityScreenProps {
  onNavigate?: (screen: string, params?: any) => void;
}

export default function CreateActivityScreen({ onNavigate }: CreateActivityScreenProps) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [ubicacion, setUbicacion] = useState('');
  const [fechaInicio, setFechaInicio] = useState(new Date().toISOString().split('T')[0]);
  const [fechaFin, setFechaFin] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const handleBack = () => onNavigate?.('Board');

  const validate = useCallback(() => {
    const errs: Record<string, string> = {};
    if (!titulo.trim()) errs.titulo = 'El título es requerido';
    if (!fechaInicio) errs.fechaInicio = 'La fecha de inicio es requerida';
    if (fechaFin && new Date(fechaFin) < new Date(fechaInicio)) {
      errors.fechaFin = 'La fecha fin no puede ser anterior a la inicio';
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
      await actividadesApi.create({
        titulo: titulo.trim(),
        descripcion: descripcion.trim() || undefined,
        ubicacion: ubicacion.trim() || undefined,
        fecha_inicio: fechaInicio,
        fecha_fin: fechaFin || undefined,
      });
      toast.success('Actividad creada');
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

  return (
    <WebModal
      visible={true}
      title="Nueva Actividad"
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
            {loading ? 'Creando...' : 'Crear Actividad'}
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
