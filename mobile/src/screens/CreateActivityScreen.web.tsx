import React, { useState } from 'react';
import { actividadesApi } from '../api/actividades';
import WebModal from '../components/web/WebModal';
import { COLORS } from '../lib/constants';
import { webForm, webButton } from '../lib/webStyles';

interface CreateActivityScreenProps {
  onNavigate?: (screen: string, params?: any) => void;
}

export default function CreateActivityScreen({ onNavigate }: CreateActivityScreenProps) {
  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [ubicacion, setUbicacion] = useState('');
  const [fechaInicio, setFechaInicio] = useState(new Date().toISOString().split('T')[0]);
  const [fechaFin, setFechaFin] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleBack = () => onNavigate?.('Board');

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
      await actividadesApi.create({
        titulo,
        descripcion: descripcion || undefined,
        ubicacion: ubicacion || undefined,
        fecha_inicio: fechaInicio,
        fecha_fin: fechaFin || undefined,
      });
      handleBack();
    } catch (err: any) {
      setError(err.response?.data?.message?.[0] || 'No se pudo crear la actividad');
    } finally {
      setLoading(false);
    }
  };

  return (
    <WebModal
      visible={true}
      title="Nueva Actividad"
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
            {loading ? 'Creando...' : 'Crear Actividad'}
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
