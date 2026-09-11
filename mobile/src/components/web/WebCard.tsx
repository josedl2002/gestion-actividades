import { ESTADO_CONFIG } from '../../lib/constants';
import type { Actividad, EstadoActividad } from '../../types';

interface WebCardProps {
  actividad: Actividad;
  onClick: (actividad: Actividad) => void;
}

export default function WebCard({ actividad, onClick }: WebCardProps) {
  const estado = ESTADO_CONFIG[actividad.estado as EstadoActividad];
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
    const diff = Math.ceil((fechaFin.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return diff;
  })();

  return (
    <div
      onClick={() => onClick(actividad)}
      style={{
        background: '#fff',
        borderRadius: 10,
        border: '1px solid #E5E7EB',
        borderLeft: `3px solid ${estado?.color || '#9CA3AF'}`,
        padding: 0,
        cursor: 'pointer',
        transition: 'all 0.2s ease',
        overflow: 'hidden',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.08)';
        e.currentTarget.style.transform = 'translateY(-2px)';
        e.currentTarget.style.borderColor = '#D1D5DB';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.boxShadow = 'none';
        e.currentTarget.style.transform = 'none';
        e.currentTarget.style.borderColor = '#E5E7EB';
      }}
    >
      {/* Color accent top bar */}
      <div style={{
        height: 3,
        background: `linear-gradient(90deg, ${estado?.color || '#9CA3AF'}, ${estado?.color || '#9CA3AF'}88)`,
      }} />

      <div style={{ padding: '12px 14px' }}>
        {/* Title */}
        <h4 style={{
          fontSize: 13, fontWeight: 600, color: '#111827', margin: '0 0 8px',
          lineHeight: 1.4,
        }}>
          {actividad.titulo}
        </h4>

        {/* Description preview */}
        {actividad.descripcion && (
          <p style={{
            fontSize: 12, color: '#6B7280', margin: '0 0 8px', lineHeight: 1.4,
            display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}>
            {actividad.descripcion}
          </p>
        )}

        {/* Location */}
        {actividad.ubicacion && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 6 }}>
            <span style={{ fontSize: 11, opacity: 0.6 }}>📍</span>
            <span style={{ fontSize: 11, color: '#6B7280' }}>{actividad.ubicacion}</span>
          </div>
        )}

        {/* Divider */}
        <div style={{ height: 1, background: '#F3F4F6', margin: '8px 0' }} />

        {/* Bottom row: date + avatars */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <span style={{ fontSize: 11, opacity: 0.5 }}>📅</span>
            <span style={{ fontSize: 11, color: '#9CA3AF' }}>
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
                fontSize: 10, fontWeight: 600, color: '#DC2626',
                background: '#FEF2F2', padding: '1px 6px', borderRadius: 4,
                marginLeft: 4,
              }}>
                Atrasada
              </span>
            )}
            {!isOverdue && daysLeft !== null && daysLeft <= 3 && daysLeft >= 0 && actividad.estado !== 'COMPLETADA' && actividad.estado !== 'CANCELADA' && (
              <span style={{
                fontSize: 10, fontWeight: 500, color: '#D97706',
                background: '#FFFBEB', padding: '1px 6px', borderRadius: 4,
                marginLeft: 4,
              }}>
                {daysLeft === 0 ? 'Vence hoy' : `${daysLeft}d`}
              </span>
            )}
          </div>

          {/* Avatars */}
          {actividad.trabajadores.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center' }}>
              {actividad.trabajadores.slice(0, 3).map((t, i) => (
                <div key={t.id} style={{
                  width: 24, height: 24, borderRadius: 12,
                  background: '#E5E7EB', color: '#374151',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 9, fontWeight: 600,
                  border: '2px solid #fff',
                  marginLeft: i > 0 ? -6 : 0,
                  position: 'relative',
                }} title={`${t.nombre} ${t.apellido}`}>
                  {t.nombre[0]}{t.apellido[0]}
                </div>
              ))}
              {actividad.trabajadores.length > 3 && (
                <div style={{
                  width: 24, height: 24, borderRadius: 12,
                  background: '#D1D5DB', color: '#374151',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 9, fontWeight: 600,
                  border: '2px solid #fff',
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
