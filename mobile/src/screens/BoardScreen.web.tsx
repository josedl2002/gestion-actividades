import React, { useState } from 'react';
import { useActividades } from '../hooks/useActividades';
import WebCard from '../components/web/WebCard';
import WebModal from '../components/web/WebModal';
import { COLORS, ESTADO_CONFIG, WORKER_FLOW } from '../lib/constants';
import { webButton, webForm } from '../lib/webStyles';
import { useAuth } from '../context/AuthContext';
import type { Actividad, EstadoActividad } from '../types';

const COLUMNS: { key: EstadoActividad; label: string; color: string }[] = [
  { key: 'PENDIENTE', label: 'Pendiente', color: '#FF9800' },
  { key: 'EN_PROCESO', label: 'En Proceso', color: '#2196F3' },
  { key: 'COMPLETADA', label: 'Completada', color: '#4CAF50' },
  { key: 'CANCELADA', label: 'Cancelada', color: '#F44336' },
];

interface BoardScreenProps {
  onNavigate?: (screen: string, params?: any) => void;
}

export default function BoardScreen({ onNavigate }: BoardScreenProps) {
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const { actividades, isLoading, updateEstado } = useActividades(
    search ? { search } : undefined
  );
  const [selectedActividad, setSelectedActividad] = useState<Actividad | null>(null);
  const [showEstadoModal, setShowEstadoModal] = useState(false);

  const isEncargado = user?.rol === 'ENCARGADO' || user?.rol === 'ADMINISTRADOR';

  const getAvailableStates = (actividad: Actividad): EstadoActividad[] => {
    if (user?.rol === 'TRABAJADOR') {
      return [...WORKER_FLOW[actividad.estado]] as EstadoActividad[];
    }
    return COLUMNS.filter((c) => c.key !== actividad.estado).map((c) => c.key);
  };

  const handleCardClick = (actividad: Actividad) => {
    if (onNavigate) {
      onNavigate('ActivityDetail', { id: actividad.id });
    }
  };

  const handleEstadoClick = (actividad: Actividad, e: React.MouseEvent) => {
    e.stopPropagation();
    const available = getAvailableStates(actividad);
    if (available.length > 0) {
      setSelectedActividad(actividad);
      setShowEstadoModal(true);
    }
  };

  const handleConfirmEstado = (newEstado: EstadoActividad) => {
    if (!selectedActividad) return;
    updateEstado(selectedActividad.id, newEstado);
    setShowEstadoModal(false);
    setSelectedActividad(null);
  };

  const getActivityCountByEstado = (estado: EstadoActividad) => {
    return actividades.filter((a) => a.estado === estado).length;
  };

  const isOverdue = (actividad: Actividad): boolean => {
    if (!actividad.fecha_fin) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const fechaFin = new Date(actividad.fecha_fin);
    fechaFin.setHours(0, 0, 0, 0);
    return fechaFin < today && actividad.estado !== 'COMPLETADA' && actividad.estado !== 'CANCELADA';
  };

  const getDaysOverdue = (actividad: Actividad): number => {
    if (!actividad.fecha_fin) return 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const fechaFin = new Date(actividad.fecha_fin);
    fechaFin.setHours(0, 0, 0, 0);
    const diff = today.getTime() - fechaFin.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  };

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
        gap: 16,
      }}>
        <div style={{ fontSize: 20, fontWeight: 700, color: COLORS.text }}>
          Tablero de Actividades
        </div>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <input
            type="text"
            placeholder="🔍 Buscar actividades..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              ...webForm.input,
              width: 280,
              padding: '10px 14px',
              fontSize: 14,
            }}
          />
          {isEncargado && (
            <button
              onClick={() => onNavigate?.('CreateActivity')}
              style={webButton.primary}
            >
              + Nueva Actividad
            </button>
          )}
        </div>
      </div>

      {isLoading ? (
        <div style={{ textAlign: 'center', padding: 40, color: COLORS.textSecondary }}>
          Cargando actividades...
        </div>
      ) : (
        <div style={{
          display: 'flex',
          gap: 16,
          flex: 1,
          overflowX: 'auto',
          paddingBottom: 16,
        }}>
          {COLUMNS.map((col) => {
            const colActividades = actividades.filter((a) => a.estado === col.key);
            return (
              <div key={col.key} style={{
                flex: '1 1 0',
                minWidth: 280,
                maxWidth: 360,
                display: 'flex',
                flexDirection: 'column',
                background: '#F8F9FA',
                borderRadius: 12,
                overflow: 'hidden',
              }}>
                <div style={{
                  padding: '12px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderBottom: `3px solid ${col.color}`,
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{
                      width: 10,
                      height: 10,
                      borderRadius: 5,
                      background: col.color,
                    }} />
                    <span style={{ fontWeight: 600, fontSize: 14, color: COLORS.text }}>
                      {col.label}
                    </span>
                  </div>
                  <span style={{
                    background: col.color,
                    color: '#fff',
                    fontSize: 11,
                    fontWeight: 600,
                    padding: '2px 8px',
                    borderRadius: 10,
                  }}>
                    {getActivityCountByEstado(col.key)}
                  </span>
                </div>

                <div style={{
                  flex: 1,
                  padding: 12,
                  overflowY: 'auto',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}>
                  {colActividades.length === 0 ? (
                    <div style={{
                      textAlign: 'center',
                      padding: 24,
                      color: COLORS.textMuted,
                      fontSize: 13,
                    }}>
                      Sin actividades
                    </div>
                  ) : (
                    colActividades.map((actividad) => (
                      <div key={actividad.id} style={{ position: 'relative' }}>
                        {isOverdue(actividad) && (
                          <div style={{
                            position: 'absolute',
                            top: -4,
                            right: 8,
                            background: '#F44336',
                            color: '#fff',
                            fontSize: 10,
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: 10,
                            zIndex: 1,
                          }}>
                            ⚠️ {getDaysOverdue(actividad)} días atrasada
                          </div>
                        )}
                        <WebCard actividad={actividad} onClick={handleCardClick} />
                        {getAvailableStates(actividad).length > 0 && (
                          <button
                            onClick={(e) => handleEstadoClick(actividad, e)}
                            style={{
                              position: 'absolute',
                              bottom: 8,
                              right: 8,
                              background: 'rgba(21, 101, 192, 0.1)',
                              border: 'none',
                              borderRadius: 6,
                              padding: '4px 10px',
                              fontSize: 11,
                              fontWeight: 600,
                              color: COLORS.primary,
                              cursor: 'pointer',
                            }}
                          >
                            Cambiar estado →
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <WebModal
        visible={showEstadoModal}
        title="Cambiar Estado"
        onClose={() => { setShowEstadoModal(false); setSelectedActividad(null); }}
        maxWidth={400}
      >
        {selectedActividad && (
          <>
            <p style={{ fontSize: 14, color: COLORS.textSecondary, marginBottom: 16 }}>
              {selectedActividad.titulo}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {getAvailableStates(selectedActividad).map((estado) => {
                const config = ESTADO_CONFIG[estado];
                return (
                  <button
                    key={estado}
                    onClick={() => handleConfirmEstado(estado)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      padding: '14px 16px',
                      border: 'none',
                      borderLeft: `4px solid ${config.color}`,
                      borderRadius: 8,
                      background: '#FAFAFA',
                      cursor: 'pointer',
                      textAlign: 'left',
                      transition: 'background 0.15s',
                    }}
                    onMouseEnter={(e: React.MouseEvent) => (e.currentTarget as HTMLDivElement).style.background = '#F0F0F0'}
                    onMouseLeave={(e: React.MouseEvent) => (e.currentTarget as HTMLDivElement).style.background = '#FAFAFA'}
                  >
                    <div style={{
                      width: 12,
                      height: 12,
                      borderRadius: 6,
                      background: config.color,
                    }} />
                    <span style={{ fontSize: 15, fontWeight: 500, color: COLORS.text }}>
                      {config.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </WebModal>
    </div>
  );
}
