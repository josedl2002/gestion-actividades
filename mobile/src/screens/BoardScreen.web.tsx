import React, { useState } from 'react';
import { useActividades } from '../hooks/useActividades';
import WebCard from '../components/web/WebCard';
import WebModal from '../components/web/WebModal';
import Skeleton from '../components/Skeleton';
import { COLORS, ESTADO_CONFIG, WORKER_FLOW } from '../lib/constants';
import { webButton, webForm } from '../lib/webStyles';
import { useAuth } from '../context/AuthContext';
import { useResponsive } from '../hooks/useResponsive';
import { useDebounce } from '../hooks/useDebounce';
import { extractError } from '../lib/errorHandler';
import { useToast } from '../components/web/Toast';
import type { Actividad, EstadoActividad } from '../types';

const COLUMNS: { key: EstadoActividad; label: string; color: string; icon: string }[] = [
  { key: 'PENDIENTE', label: 'Pendiente', color: '#D97706', icon: '⏳' },
  { key: 'EN_PROCESO', label: 'En Proceso', color: '#2563EB', icon: '🔄' },
  { key: 'COMPLETADA', label: 'Completada', color: '#059669', icon: '✅' },
  { key: 'CANCELADA', label: 'Cancelada', color: '#DC2626', icon: '❌' },
];

interface BoardScreenProps {
  onNavigate?: (screen: string, params?: any) => void;
}

export default function BoardScreen({ onNavigate }: BoardScreenProps) {
  const { user } = useAuth();
  const { isMobile } = useResponsive();
  const toast = useToast();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const { actividades, isLoading, updateEstado } = useActividades(
    debouncedSearch ? { search: debouncedSearch } : undefined
  );
  const [selectedActividad, setSelectedActividad] = useState<Actividad | null>(null);
  const [showEstadoModal, setShowEstadoModal] = useState(false);
  const [changingEstado, setChangingEstado] = useState(false);

  const isEncargado = user?.rol === 'ENCARGADO' || user?.rol === 'ADMINISTRADOR';

  const getAvailableStates = (actividad: Actividad): EstadoActividad[] => {
    if (actividad.estado === 'COMPLETADA') return [];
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

  const handleConfirmEstado = async (newEstado: EstadoActividad) => {
    if (!selectedActividad) return;
    setChangingEstado(true);
    try {
      await updateEstado(selectedActividad.id, newEstado);
      toast.success(`Estado cambiado a ${ESTADO_CONFIG[newEstado]?.label}`);
      setShowEstadoModal(false);
      setSelectedActividad(null);
    } catch (err: any) {
      toast.error(extractError(err).message);
    } finally {
      setChangingEstado(false);
    }
  };

  const getActivityCountByEstado = (estado: EstadoActividad) => {
    return actividades.filter((a) => a.estado === estado).length;
  };

  const totalActivities = actividades.length;

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: isMobile ? 'stretch' : 'center',
        marginBottom: 24,
        gap: 12,
        flexDirection: isMobile ? 'column' : 'row',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <input
            type="text"
            placeholder="Buscar actividades..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              ...webForm.input,
              width: isMobile ? '100%' : 280,
              padding: '10px 14px 10px 36px',
              backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%239CA3AF' stroke-width='2'%3E%3Ccircle cx='11' cy='11' r='8'/%3E%3Cline x1='21' y1='21' x2='16.65' y2='16.65'/%3E%3C/svg%3E")`,
              backgroundRepeat: 'no-repeat',
              backgroundPosition: '12px center',
            }}
          />
          {!isMobile && (
            <span style={{ fontSize: 13, color: '#9CA3AF' }}>
              {totalActivities} actividad{totalActivities !== 1 ? 'es' : ''}
            </span>
          )}
        </div>
        {isEncargado && (
          <button
            onClick={() => onNavigate?.('CreateActivity')}
            style={{
              ...webButton.primary,
              width: isMobile ? '100%' : 'auto',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
            }}
          >
            <span style={{ fontSize: 16, lineHeight: 1 }}>+</span>
            Nueva Actividad
          </button>
        )}
      </div>

      {/* Board */}
      {isLoading ? (
        <div style={{
          display: 'flex', gap: 16, flex: 1, overflowX: 'auto',
          paddingBottom: 16, flexDirection: isMobile ? 'column' : 'row',
        }}>
          {(isMobile ? COLUMNS.slice(0, 1) : COLUMNS).map((col) => (
            <div key={col.key} style={{ flex: isMobile ? undefined : '1 1 0', minWidth: isMobile ? undefined : 280 }}>
              <Skeleton height={20} width="50%" style={{ marginBottom: 16 }} />
              {[1, 2, 3].map((i) => (
                <div key={i} style={{ marginBottom: 12 }}>
                  <Skeleton height={130} borderRadius={10} />
                </div>
              ))}
            </div>
          ))}
        </div>
      ) : (
        <div style={{
          display: 'flex', gap: 16, flex: 1, overflowX: isMobile ? 'visible' : 'auto',
          overflowY: isMobile ? 'auto' : 'visible', paddingBottom: 16,
          flexDirection: isMobile ? 'column' : 'row',
        }}>
          {COLUMNS.map((col) => {
            const colActividades = actividades.filter((a) => a.estado === col.key);
            const count = colActividades.length;
            return (
              <div key={col.key} style={{
                flex: isMobile ? undefined : '1 1 0',
                minWidth: isMobile ? undefined : 280,
                maxWidth: isMobile ? undefined : 380,
                display: 'flex',
                flexDirection: 'column',
                background: '#F9FAFB',
                borderRadius: 12,
                border: '1px solid #E5E7EB',
                overflow: 'hidden',
              }}>
                {/* Column Header */}
                <div style={{
                  padding: '14px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderBottom: '1px solid #E5E7EB',
                  background: '#fff',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{
                      width: 32, height: 32, borderRadius: 8,
                      background: `${col.color}12`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 14,
                    }}>
                      {col.icon}
                    </div>
                    <div>
                      <span style={{ fontWeight: 600, fontSize: 13, color: '#111827', display: 'block' }}>
                        {col.label}
                      </span>
                      <span style={{ fontSize: 11, color: '#9CA3AF' }}>
                        {count} {count === 1 ? 'actividad' : 'actividades'}
                      </span>
                    </div>
                  </div>
                  <div style={{
                    minWidth: 24, height: 24, borderRadius: 12,
                    background: count > 0 ? col.color : '#E5E7EB',
                    color: count > 0 ? '#fff' : '#9CA3AF',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 11, fontWeight: 600,
                    padding: '0 6px',
                  }}>
                    {count}
                  </div>
                </div>

                {/* Cards container */}
                <div style={{
                  flex: 1, padding: '12px', overflowY: 'auto',
                  display: 'flex', flexDirection: 'column', gap: 10,
                  minHeight: isMobile ? 100 : 200,
                }}>
                  {colActividades.length === 0 ? (
                    <div style={{
                      textAlign: 'center', padding: 32, color: '#9CA3AF',
                      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
                      flex: 1, justifyContent: 'center',
                    }}>
                      <div style={{
                        width: 48, height: 48, borderRadius: 24,
                        background: '#F3F4F6', display: 'flex', alignItems: 'center',
                        justifyContent: 'center', fontSize: 20, opacity: 0.5,
                      }}>
                        {col.icon}
                      </div>
                      <span style={{ fontSize: 13 }}>Sin actividades</span>
                    </div>
                  ) : (
                    colActividades.map((actividad) => (
                      <div key={actividad.id} style={{ position: 'relative' }}>
                        <WebCard actividad={actividad} onClick={handleCardClick} />
                        {getAvailableStates(actividad).length > 0 && (
                          <button
                            onClick={(e) => handleEstadoClick(actividad, e)}
                            style={{
                              position: 'absolute', top: 8, right: 8,
                              background: '#fff',
                              border: '1px solid #E5E7EB', borderRadius: 6,
                              padding: '4px 10px', fontSize: 11, fontWeight: 500,
                              color: '#6B7280', cursor: 'pointer',
                              transition: 'all 0.15s',
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.background = '#F3F4F6';
                              e.currentTarget.style.borderColor = '#D1D5DB';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.background = '#fff';
                              e.currentTarget.style.borderColor = '#E5E7EB';
                            }}
                          >
                            Cambiar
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

      {/* Estado change modal */}
      <WebModal
        visible={showEstadoModal}
        title="Cambiar Estado"
        onClose={() => { setShowEstadoModal(false); setSelectedActividad(null); }}
        size="sm"
        loading={changingEstado}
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
                    disabled={changingEstado}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 12,
                      padding: '14px 16px', border: '1px solid #E5E7EB',
                      borderRadius: 8, background: '#fff',
                      cursor: changingEstado ? 'not-allowed' : 'pointer',
                      textAlign: 'left', transition: 'all 0.15s',
                      opacity: changingEstado ? 0.6 : 1,
                    }}
                    onMouseEnter={(e) => { if (!changingEstado) e.currentTarget.style.background = '#F9FAFB'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = '#fff'; }}
                  >
                    <div style={{
                      width: 10, height: 10, borderRadius: 5, background: config.color,
                    }} />
                    <span style={{ fontSize: 14, fontWeight: 500, color: COLORS.text }}>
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
