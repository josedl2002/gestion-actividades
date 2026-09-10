import React, { useState, useEffect } from 'react';
import { useActividadDetail } from '../hooks/useActividades';
import { actividadesApi } from '../api/actividades';
import WebModal from '../components/web/WebModal';
import { COLORS } from '../lib/constants';
import { webForm, webButton } from '../lib/webStyles';

interface EditActivityScreenProps {
  route?: { params?: { id?: number } };
  onNavigate?: (screen: string, params?: any) => void;
}

export default function EditActivityScreen({ route, onNavigate }: EditActivityScreenProps) {
  const activityId = route?.params?.id || 0;
  const { actividad, isLoading } = useActividadDetail(activityId);
  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [ubicacion, setUbicacion] = useState('');
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titulo.trim()) {
      setError('El título es requerido');
      return;
    }
    if (!fechaInicio) {
      setError('La fecha de inicio es requerida');
      return;
    }

    setLoading(true);
    setError('');
    try {
      await actividadesApi.update(activityId, {
        titulo,
        descripcion: descripcion || undefined,
        ubicacion: ubicacion || undefined,
        fecha_inicio: fechaInicio,
        fecha_fin: fechaFin || undefined,
      });
      handleBack();
    } catch (err: any) {
      setError(err.response?.data?.message?.[0] || 'No se pudo actualizar la actividad');
    } finally {
      setLoading(false);
    }
  };

  if (isLoading || !actividad) {
    return <div style={{ textAlign: 'center', padding: 40, color: COLORS.textSecondary }}>Cargando...</div>;
  }

  return (
    <WebModal
      visible={true}
      title="Editar Actividad"
      onClose={handleBack}
      maxWidth={520}
      footer={
        <>
          <button onClick={handleBack} style={webButton.secondary}>
            Cancelar
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading}
            style={{
              ...webButton.primary,
              opacity: loading ? 0.6 : 1,
              cursor: loading ? 'not-allowed' : 'pointer',
            }}
          >
            {loading ? 'Guardando...' : 'Guardar Cambios'}
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: 16 }}>
          <label style={webForm.label}>Título *</label>
          <input
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder="Título de la actividad"
            style={webForm.input}
          />
        </div>

        <div style={{ marginBottom: 16 }}>
          <label style={webForm.label}>Descripción</label>
          <textarea
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            placeholder="Descripción"
            style={webForm.textarea}
          />
        </div>

        <div style={{ marginBottom: 16 }}>
          <label style={webForm.label}>Ubicación</label>
          <input
            value={ubicacion}
            onChange={(e) => setUbicacion(e.target.value)}
            placeholder="Ej: Edificio A, Piso 3"
            style={webForm.input}
          />
        </div>

        <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
          <div style={{ flex: 1 }}>
            <label style={webForm.label}>Fecha inicio *</label>
            <input
              type="date"
              value={fechaInicio}
              onChange={(e) => setFechaInicio(e.target.value)}
              style={webForm.input}
            />
          </div>
          <div style={{ flex: 1 }}>
            <label style={webForm.label}>Fecha fin</label>
            <input
              type="date"
              value={fechaFin}
              onChange={(e) => setFechaFin(e.target.value)}
              style={webForm.input}
            />
          </div>
        </div>

        {error && (
          <div style={{
            background: COLORS.errorLight,
            border: `1px solid ${COLORS.errorBorder}`,
            borderRadius: 8,
            padding: 12,
            marginBottom: 16,
            color: '#C62828',
            fontSize: 13,
          }}>
            {error}
          </div>
        )}
      </form>
    </WebModal>
  );
}
