import React, { useState } from 'react';
import { DndContext, DragOverlay, useDroppable, PointerSensor, useSensor, useSensors, DragStartEvent, DragEndEvent } from '@dnd-kit/core';
import { useActividades } from '../hooks/useActividades';
import WebCard from '../components/web/WebCard';
import WebModal from '../components/web/WebModal';
import Skeleton from '../components/Skeleton';
import { COLORS, ESTADO_CONFIG, WORKER_FLOW, TYPOGRAPHY, SPACE, RADIUS, TRANSITION } from '../lib/constants';
import { webButton, webForm, webAnimations } from '../lib/webStyles';
import { useAuth } from '../context/AuthContext';
import { useResponsive } from '../hooks/useResponsive';
import { useDebounce } from '../hooks/useDebounce';
import { extractError } from '../lib/errorHandler';
import { useToast } from '../components/web/Toast';
import ConfirmModal from '../components/web/ConfirmModal';
import Icon from '../components/Icon';
import type { Actividad, EstadoActividad } from '../types';

const ESTADOS = ['PENDIENTE', 'EN_PROCESO', 'COMPLETADA', 'CANCELADA'] as const;

interface BoardScreenProps {
  onNavigate?: (screen: string, params?: any) => void;
}

function DroppableColumn({ estado, children }: { estado: EstadoActividad; children: React.ReactNode }) {
  const { isOver, setNodeRef } = useDroppable({ id: `column-${estado}` });
  const config = ESTADO_CONFIG[estado];

  return (
    <div
      ref={setNodeRef}
      style={{
        flex: 1,
        minWidth: 280,
        maxWidth: 380,
        display: 'flex',
        flexDirection: 'column',
        background: COLORS.background,
        borderRadius: RADIUS.xl,
        border: `2px solid ${isOver ? config.color : COLORS.border}`,
        overflow: 'hidden',
        transition: `border-color ${TRANSITION.fast} ease, background ${TRANSITION.fast} ease`,
        ...(isOver ? { background: `${config.color}08` } : {}),
      }}
    >
      {children}
    </div>
  );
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
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [pendingEstado, setPendingEstado] = useState<EstadoActividad | null>(null);
  const [activeTab, setActiveTab] = useState<EstadoActividad>('PENDIENTE');
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const [dragConfirmActividad, setDragConfirmActividad] = useState<Actividad | null>(null);
  const [dragConfirmEstado, setDragConfirmEstado] = useState<EstadoActividad | null>(null);
  const [dragConfirmLoading, setDragConfirmLoading] = useState(false);

  const isEncargado = user?.rol === 'ENCARGADO' || user?.rol === 'ADMINISTRADOR';

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    })
  );

  const getAvailableStates = (actividad: Actividad): EstadoActividad[] => {
    if (['COMPLETADA', 'CANCELADA'].includes(actividad.estado)) return [];
    if (user?.rol === 'TRABAJADOR') {
      return [...WORKER_FLOW[actividad.estado]] as EstadoActividad[];
    }
    return ESTADOS.filter((e) => e !== actividad.estado);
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
    setPendingEstado(newEstado);
    setShowConfirmModal(true);
  };

  const executeEstadoChange = async () => {
    if (!selectedActividad || !pendingEstado) return;
    setChangingEstado(true);
    try {
      await updateEstado(selectedActividad.id, pendingEstado);
      toast.success(`Estado cambiado a ${ESTADO_CONFIG[pendingEstado]?.label}`);
      setShowEstadoModal(false);
      setShowConfirmModal(false);
      setSelectedActividad(null);
      setPendingEstado(null);
    } catch (err: any) {
      toast.error(extractError(err).message);
    } finally {
      setChangingEstado(false);
    }
  };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveDragId(String(event.active.id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveDragId(null);
    const { active, over } = event;
    if (!over) return;

    const actividad = actividades.find((a) => a.id === Number(String(active.id).replace('card-', '')));
    if (!actividad) return;

    const newEstado = String(over.id).replace('column-', '') as EstadoActividad;
    if (newEstado === actividad.estado) return;

    if (getAvailableStates(actividad).includes(newEstado)) {
      setDragConfirmActividad(actividad);
      setDragConfirmEstado(newEstado);
    }
  };

  const handleDragConfirm = async () => {
    if (!dragConfirmActividad || !dragConfirmEstado) return;
    setDragConfirmLoading(true);
    try {
      await updateEstado(dragConfirmActividad.id, dragConfirmEstado);
      toast.success(`"${dragConfirmActividad.titulo}" movida a ${ESTADO_CONFIG[dragConfirmEstado]?.label}`);
    } catch (err: any) {
      toast.error(extractError(err).message);
    } finally {
      setDragConfirmLoading(false);
      setDragConfirmActividad(null);
      setDragConfirmEstado(null);
    }
  };

  const handleDragCancel = () => {
    setDragConfirmActividad(null);
    setDragConfirmEstado(null);
  };

  const getActivityCountByEstado = (estado: EstadoActividad) => {
    return actividades.filter((a) => a.estado === estado).length;
  };

  const totalActivities = actividades.length;
  const draggedActividad = activeDragId ? actividades.find((a) => a.id === Number(activeDragId.replace('card-', ''))) : null;

  const renderSkeleton = () => (
    <div style={{
      display: 'flex', gap: SPACE[4], flex: 1, overflowX: 'auto',
      paddingBottom: SPACE[4], flexDirection: isMobile ? 'column' : 'row',
    }}>
      {(isMobile ? ESTADOS.filter((e) => e === activeTab) : ESTADOS).map((estado) => (
        <div key={estado} style={{
          flex: isMobile ? undefined : '1 1 0',
          minWidth: isMobile ? undefined : 280,
        }}>
          <Skeleton height={20} width="50%" style={{ marginBottom: SPACE[4] }} />
          {[1, 2, 3].map((i) => (
            <div key={i} style={{ marginBottom: SPACE[3] }}>
              <Skeleton height={130} borderRadius={RADIUS.xl} />
            </div>
          ))}
        </div>
      ))}
    </div>
  );

  const renderColumn = (estado: EstadoActividad) => {
    const config = ESTADO_CONFIG[estado];
    const colActividades = actividades.filter((a) => a.estado === estado);
    const count = colActividades.length;

    return (
      <DroppableColumn key={estado} estado={estado}>
        <div style={{
          padding: `${SPACE[3] + 2}px ${SPACE[4]}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: `1px solid ${COLORS.border}`,
          background: COLORS.surface,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: SPACE[2] + 2 }}>
            <div style={{
              width: 32, height: 32, borderRadius: RADIUS.lg,
              background: config.bg,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: TYPOGRAPHY.md,
            }}>
              {config.icon === 'clock' && <Icon name="clock" size={18} color={config.color} />}
              {config.icon === 'activity' && <Icon name="activity" size={18} color={config.color} />}
              {config.icon === 'check' && <Icon name="check-circle" size={18} color={config.color} />}
              {config.icon === 'x' && <Icon name="x-circle" size={18} color={config.color} />}
            </div>
            <div>
              <span style={{ fontWeight: 600, fontSize: TYPOGRAPHY.base, color: COLORS.text, display: 'block' }}>
                {config.label}
              </span>
              <span style={{ fontSize: TYPOGRAPHY.xs, color: COLORS.textMuted }}>
                {count} {count === 1 ? 'actividad' : 'actividades'}
              </span>
            </div>
          </div>
          <div style={{
            minWidth: 24, height: 24, borderRadius: RADIUS.full,
            background: count > 0 ? config.color : COLORS.border,
            color: count > 0 ? COLORS.surface : COLORS.textMuted,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: TYPOGRAPHY.xs, fontWeight: 600,
            padding: `0 ${SPACE[1] + 2}px`,
          }}>
            {count}
          </div>
        </div>

        <div style={{
          flex: 1, padding: SPACE[2], paddingTop: SPACE[1], overflowY: 'auto',
          display: 'flex', flexDirection: 'column', gap: SPACE[2] + 2,
          minHeight: isMobile ? 100 : 200,
        }}>
          {colActividades.length === 0 ? (
            <div style={{
              textAlign: 'center', padding: SPACE[8], color: COLORS.textMuted,
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: SPACE[2],
              flex: 1, justifyContent: 'center',
            }}>
              <div style={{
                width: 48, height: 48, borderRadius: RADIUS.full,
                background: COLORS.borderLight, display: 'flex', alignItems: 'center',
                justifyContent: 'center', opacity: 0.5,
              }}>
                {config.icon === 'clock' && <Icon name="clock" size={24} color={COLORS.textMuted} />}
                {config.icon === 'activity' && <Icon name="activity" size={24} color={COLORS.textMuted} />}
                {config.icon === 'check' && <Icon name="check-circle" size={24} color={COLORS.textMuted} />}
                {config.icon === 'x' && <Icon name="x-circle" size={24} color={COLORS.textMuted} />}
              </div>
              <span style={{ fontSize: TYPOGRAPHY.base }}>Sin actividades</span>
              {isEncargado && (
                <button
                  onClick={() => onNavigate?.('CreateActivity')}
                  style={{
                    ...webButton.secondary,
                    fontSize: TYPOGRAPHY.sm,
                    padding: `${SPACE[1]}px ${SPACE[3]}px`,
                    marginTop: SPACE[2],
                  }}
                >
                  + Crear actividad
                </button>
              )}
            </div>
          ) : (
            colActividades.map((actividad) => (
              <div key={actividad.id} style={{ position: 'relative' }}>
                <WebCard actividad={actividad} onClick={handleCardClick} />
                {getAvailableStates(actividad).length > 0 && (
                  <button
                    onClick={(e) => handleEstadoClick(actividad, e)}
                    style={{
                      position: 'absolute', top: SPACE[2], right: SPACE[2],
                      background: COLORS.surface,
                      border: `1px solid ${COLORS.border}`, borderRadius: RADIUS.md,
                      padding: `${SPACE[1]}px ${SPACE[2] + 2}px`, fontSize: TYPOGRAPHY.xs, fontWeight: 500,
                      color: COLORS.textSecondary, cursor: 'pointer',
                      transition: `all ${TRANSITION.fast}`,
                    }}
                  >
                    Cambiar
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </DroppableColumn>
    );
  };

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <style>{webAnimations.keyframes}</style>

      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: isMobile ? 'stretch' : 'center',
        marginBottom: SPACE[4],
        gap: SPACE[3],
        flexDirection: isMobile ? 'column' : 'row',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: SPACE[3], width: isMobile ? '100%' : 'auto' }}>
          <input
            type="text"
            placeholder="Buscar actividades..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              ...webForm.input,
              width: isMobile ? '100%' : 280,
              padding: `${SPACE[2] + 2}px ${SPACE[3] + 2}px ${SPACE[2] + 2}px 36px`,
              backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%239CA3AF' stroke-width='2'%3E%3Ccircle cx='11' cy='11' r='8'/%3E%3Cline x1='21' y1='21' x2='16.65' y2='16.65'/%3E%3C/svg%3E")`,
              backgroundRepeat: 'no-repeat',
              backgroundPosition: '12px center',
            }}
          />
          {!isMobile && (
            <span style={{ fontSize: TYPOGRAPHY.base, color: COLORS.textMuted }}>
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
              gap: SPACE[1] + 2,
            }}
          >
            <Icon name="add" size={16} color={COLORS.surface} />
            Nueva Actividad
          </button>
        )}
      </div>

      {isMobile && !isLoading && (
        <div style={{
          display: 'flex', gap: SPACE[1], marginBottom: SPACE[4],
          overflowX: 'auto', paddingBottom: SPACE[1],
        }}>
          {ESTADOS.map((estado) => {
            const config = ESTADO_CONFIG[estado];
            const count = getActivityCountByEstado(estado);
            const isActive = activeTab === estado;
            return (
              <button
                key={estado}
                onClick={() => setActiveTab(estado)}
                style={{
                  padding: `${SPACE[2]}px ${SPACE[3]}px`,
                  borderRadius: RADIUS.lg,
                  border: `1px solid ${isActive ? config.color : COLORS.border}`,
                  background: isActive ? config.bg : COLORS.surface,
                  color: isActive ? config.color : COLORS.textSecondary,
                  fontSize: TYPOGRAPHY.sm,
                  fontWeight: isActive ? 600 : 400,
                  cursor: 'pointer',
                  transition: `all ${TRANSITION.fast}`,
                  whiteSpace: 'nowrap',
                  display: 'flex',
                  alignItems: 'center',
                  gap: SPACE[1],
                }}
              >
                {config.label}
                <span style={{
                  background: isActive ? config.color : COLORS.borderLight,
                  color: isActive ? COLORS.surface : COLORS.textMuted,
                  borderRadius: RADIUS.full,
                  padding: `0 ${SPACE[1] + 2}px`,
                  fontSize: TYPOGRAPHY.xs,
                  fontWeight: 600,
                  minWidth: 20,
                  textAlign: 'center',
                }}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {isLoading ? (
        renderSkeleton()
      ) : (
        <DndContext
          sensors={sensors}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div style={{
            display: 'flex', gap: SPACE[4], flex: 1, overflowX: isMobile ? 'visible' : 'auto',
            overflowY: isMobile ? 'auto' : 'visible', paddingBottom: SPACE[4],
            flexDirection: isMobile ? 'column' : 'row',
          }}>
            {(isMobile ? [activeTab] : ESTADOS).map(renderColumn)}
          </div>

          <DragOverlay>
            {draggedActividad && (
              <div style={{ opacity: 0.9, transform: 'rotate(3deg)' }}>
                <WebCard actividad={draggedActividad} onClick={() => {}} isDragging />
              </div>
            )}
          </DragOverlay>
        </DndContext>
      )}

      <WebModal
        visible={showEstadoModal}
        title="Cambiar Estado"
        onClose={() => { setShowEstadoModal(false); setSelectedActividad(null); }}
        size="sm"
        loading={changingEstado}
      >
        {selectedActividad && (
          <>
            <p style={{ fontSize: TYPOGRAPHY.md, color: COLORS.textSecondary, marginBottom: SPACE[4] }}>
              {selectedActividad.titulo}
            </p>

            <div style={{ marginBottom: SPACE[3] }}>
              <div style={{ fontSize: TYPOGRAPHY.xs, fontWeight: 500, color: COLORS.textMuted, marginBottom: SPACE[1] }}>Estado actual</div>
              <div style={{
                display: 'inline-flex', alignItems: 'center', gap: SPACE[2],
                padding: `${SPACE[1] + 2}px ${SPACE[3]}px`, borderRadius: RADIUS.md,
                background: `${ESTADO_CONFIG[selectedActividad.estado]?.color}12`,
                border: `1px solid ${ESTADO_CONFIG[selectedActividad.estado]?.color}30`,
              }}>
                <div style={{ width: 8, height: 8, borderRadius: RADIUS.full, background: ESTADO_CONFIG[selectedActividad.estado]?.color }} />
                <span style={{ fontSize: TYPOGRAPHY.sm, fontWeight: 500, color: ESTADO_CONFIG[selectedActividad.estado]?.color }}>
                  {ESTADO_CONFIG[selectedActividad.estado]?.label}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', margin: `${SPACE[2]}px 0` }}>
              <Icon name="chevron-down" size={18} color={COLORS.textMuted} />
            </div>

            <div style={{ fontSize: TYPOGRAPHY.xs, fontWeight: 500, color: COLORS.textMuted, marginBottom: SPACE[2] }}>Cambiar a</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: SPACE[2] }}>
              {getAvailableStates(selectedActividad).map((estado) => {
                const config = ESTADO_CONFIG[estado];
                return (
                  <button
                    key={estado}
                    onClick={() => handleConfirmEstado(estado)}
                    disabled={changingEstado}
                    style={{
                      display: 'flex', alignItems: 'center', gap: SPACE[3],
                      padding: `${SPACE[3]}px ${SPACE[4]}`,
                      border: `1px solid ${config.color}40`,
                      borderRadius: RADIUS.lg,
                      background: `${config.color}08`,
                      cursor: changingEstado ? 'not-allowed' : 'pointer',
                      textAlign: 'left',
                      transition: `all ${TRANSITION.fast}`,
                      opacity: changingEstado ? 0.6 : 1,
                    }}
                    onMouseEnter={(e) => { if (!changingEstado) e.currentTarget.style.background = `${config.color}18`; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = `${config.color}08`; }}
                  >
                    <div style={{
                      width: 36, height: 36, borderRadius: RADIUS.lg,
                      background: `${config.color}18`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                    }}>
                      <Icon name={config.icon === 'clock' ? 'clock' : config.icon === 'activity' ? 'activity' : config.icon === 'check' ? 'check-circle' : 'x-circle'} size={18} color={config.color} />
                    </div>
                    <div>
                      <div style={{ fontSize: TYPOGRAPHY.md, fontWeight: 600, color: COLORS.text }}>
                        {config.label}
                      </div>
                      <div style={{ fontSize: TYPOGRAPHY.xs, color: COLORS.textSecondary, marginTop: 2 }}>
                        Mover actividad a este estado
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </WebModal>

      <WebModal
        visible={!!dragConfirmActividad}
        title="Confirmar cambio de estado"
        onClose={handleDragCancel}
        size="sm"
        loading={dragConfirmLoading}
        footer={
          <>
            <button
              onClick={handleDragCancel}
              style={{
                padding: '8px 16px', borderRadius: 8, border: `1px solid ${COLORS.border}`,
                background: COLORS.surface, color: COLORS.text, cursor: 'pointer', fontSize: 13, fontWeight: 500,
              }}
              disabled={dragConfirmLoading}
            >
              Cancelar
            </button>
            <button
              onClick={handleDragConfirm}
              style={{
                padding: '8px 16px', borderRadius: 8, border: 'none',
                background: COLORS.primary, color: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 600,
              }}
              disabled={dragConfirmLoading}
            >
              {dragConfirmLoading ? 'Moviendo...' : 'Confirmar'}
            </button>
          </>
        }
      >
        {dragConfirmActividad && dragConfirmEstado && (
          <div style={{ textAlign: 'center', padding: '8px 0' }}>
            <p style={{ fontSize: 15, color: COLORS.text, marginBottom: 12 }}>
              Mover <strong>"{dragConfirmActividad.titulo}"</strong>
            </p>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontSize: 14 }}>
              <span style={{
                padding: '4px 10px', borderRadius: 6, fontWeight: 600, fontSize: 12,
                background: `${ESTADO_CONFIG[dragConfirmActividad.estado]?.color}18`,
                color: ESTADO_CONFIG[dragConfirmActividad.estado]?.color,
              }}>
                {ESTADO_CONFIG[dragConfirmActividad.estado]?.label}
              </span>
              <span style={{ color: COLORS.textMuted }}>→</span>
              <span style={{
                padding: '4px 10px', borderRadius: 6, fontWeight: 600, fontSize: 12,
                background: `${ESTADO_CONFIG[dragConfirmEstado]?.color}18`,
                color: ESTADO_CONFIG[dragConfirmEstado]?.color,
              }}>
                {ESTADO_CONFIG[dragConfirmEstado]?.label}
              </span>
            </div>
          </div>
        )}
      </WebModal>

      <ConfirmModal
        visible={showConfirmModal}
        title="Cambiar Estado"
        message={`¿Cambiar "${selectedActividad?.titulo}" de ${ESTADO_CONFIG[selectedActividad?.estado as EstadoActividad]?.label} a ${ESTADO_CONFIG[pendingEstado!]?.label}?`}
        confirmText="Cambiar"
        variant="info"
        loading={changingEstado}
        onConfirm={executeEstadoChange}
        onCancel={() => { setShowConfirmModal(false); setPendingEstado(null); }}
      />
    </div>
  );
}
