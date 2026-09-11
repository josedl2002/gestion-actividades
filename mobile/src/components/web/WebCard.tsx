import React from 'react';
import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { ESTADO_CONFIG, COLORS, TYPOGRAPHY, SPACE, RADIUS, TRANSITION, SHADOWS } from '../../lib/constants';
import Icon from '../Icon';
import type { Actividad, EstadoActividad } from '../../types';

interface WebCardProps {
  actividad: Actividad;
  onClick: (actividad: Actividad) => void;
  isDragging?: boolean;
}

export default function WebCard({ actividad, onClick, isDragging }: WebCardProps) {
  const estado = ESTADO_CONFIG[actividad.estado as EstadoActividad];
  const { attributes, listeners, setNodeRef, transform } = useDraggable({
    id: `card-${actividad.id}`,
    data: { actividad },
  });

  const style: React.CSSProperties = {
    background: COLORS.surface,
    borderRadius: RADIUS.lg,
    border: `1px solid ${isDragging ? COLORS.info : COLORS.border}`,
    borderLeft: `3px solid ${estado?.color || COLORS.textMuted}`,
    padding: 0,
    cursor: isDragging ? 'grabbing' : 'grab',
    transition: `box-shadow ${TRANSITION.fast} ease, transform ${TRANSITION.fast} ease, border-color ${TRANSITION.fast} ease, opacity ${TRANSITION.fast} ease`,
    overflow: 'hidden',
    outline: 'none',
    opacity: isDragging ? 0.8 : 1,
    boxShadow: isDragging ? SHADOWS.lg : 'none',
    transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
    zIndex: isDragging ? 999 : 'auto',
    position: 'relative' as const,
    animation: 'slideUp 0.3s ease-out',
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick(actividad);
    }
  };

  const isOverdue = (() => {
    if (!actividad.fecha_fin) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const fechaFin = new Date(actividad.fecha_fin);
    fechaFin.setHours(0, 0, 0, 0);
    return fechaFin < today && actividad.estado !== 'COMPLETADA' && actividad.estado !== 'CANCELADA';
  })();

  const daysLeft = (() => {
    if (!actividad.fecha_fin) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const fechaFin = new Date(actividad.fecha_fin);
    fechaFin.setHours(0, 0, 0, 0);
    return Math.ceil((fechaFin.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  })();

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      onClick={() => !isDragging && onClick(actividad)}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="button"
      aria-label={`Actividad: ${actividad.titulo}. Estado: ${estado?.label || actividad.estado}`}
    >
      <div style={{
        height: 3,
        background: `linear-gradient(90deg, ${estado?.color || COLORS.textMuted}, ${estado?.color || COLORS.textMuted}88)`,
      }} />

      <div style={{ padding: `${SPACE[2]}px ${SPACE[3]}px` }}>
        <h4 style={{
          fontSize: TYPOGRAPHY.base, fontWeight: 600, color: COLORS.text, margin: `0 0 ${SPACE[2]}px`,
          lineHeight: 1.4,
        }}>
          {actividad.titulo}
        </h4>

        {actividad.descripcion && (
          <p style={{
            fontSize: TYPOGRAPHY.sm, color: COLORS.textSecondary, margin: `0 0 ${SPACE[2]}px`, lineHeight: 1.5,
            display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}>
            {actividad.descripcion}
          </p>
        )}

        {actividad.ubicacion && (
          <div style={{ display: 'flex', alignItems: 'center', gap: SPACE[1], marginBottom: SPACE[1] + 2 }}>
            <Icon name="location" size={TYPOGRAPHY.xs} color={COLORS.textMuted} />
            <span style={{ fontSize: TYPOGRAPHY.xs, color: COLORS.textSecondary }}>{actividad.ubicacion}</span>
          </div>
        )}

        <div style={{ height: 1, background: COLORS.borderLight, margin: `${SPACE[2]}px 0` }} />

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: SPACE[1] }}>
            <Icon name="calendar" size={TYPOGRAPHY.xs} color={COLORS.textMuted} />
            <span style={{ fontSize: TYPOGRAPHY.xs, color: COLORS.textMuted }}>
              {new Date(actividad.fecha_inicio).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}
              {actividad.fecha_fin && (
                <span>
                  {' — '}
                  {new Date(actividad.fecha_fin).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}
                </span>
              )}
            </span>
            {isOverdue && (
              <span style={{
                fontSize: 10, fontWeight: 600, color: COLORS.error,
                background: COLORS.errorLight, padding: `1px ${SPACE[1] + 2}px`, borderRadius: RADIUS.sm,
                marginLeft: SPACE[1],
              }}>
                Atrasada
              </span>
            )}
            {!isOverdue && daysLeft !== null && daysLeft <= 3 && daysLeft >= 0 && actividad.estado !== 'COMPLETADA' && actividad.estado !== 'CANCELADA' && (
              <span style={{
                fontSize: 10, fontWeight: 500, color: COLORS.warning,
                background: COLORS.warningLight, padding: `1px ${SPACE[1] + 2}px`, borderRadius: RADIUS.sm,
                marginLeft: SPACE[1],
              }}>
                {daysLeft === 0 ? 'Vence hoy' : `${daysLeft}d`}
              </span>
            )}
          </div>

          {actividad.trabajadores.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center' }}>
              {actividad.trabajadores.slice(0, 3).map((t, i) => (
                <div key={t.id} style={{
                  width: 24, height: 24, borderRadius: 12,
                  background: COLORS.primaryLight, color: COLORS.textDark,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 9, fontWeight: 600,
                  border: `2px solid ${COLORS.surface}`,
                  marginLeft: i > 0 ? -6 : 0,
                  position: 'relative',
                }} title={`${t.nombre} ${t.apellido}`}>
                  {(t.nombre?.[0] || '')}{(t.apellido?.[0] || '')}
                </div>
              ))}
              {actividad.trabajadores.length > 3 && (
                <div style={{
                  width: 24, height: 24, borderRadius: 12,
                  background: COLORS.disabled, color: COLORS.textDark,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 9, fontWeight: 600,
                  border: `2px solid ${COLORS.surface}`,
                  marginLeft: -6,
                }}>
                  +{actividad.trabajadores.length - 3}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
