import React from 'react';
import { webCard } from '../../lib/webStyles';
import { ESTADO_CONFIG } from '../../lib/constants';
import type { Actividad, EstadoActividad } from '../../types';

interface WebCardProps {
  actividad: Actividad;
  onClick: (actividad: Actividad) => void;
}

export default function WebCard({ actividad, onClick }: WebCardProps) {
  const estado = ESTADO_CONFIG[actividad.estado as EstadoActividad];

  const containerRef = React.useRef<HTMLDivElement>(null);

  return (
    <div
      ref={containerRef}
      style={webCard.container}
      onClick={() => onClick(actividad)}
      onMouseEnter={(e) => {
        const el = e.currentTarget as HTMLDivElement;
        el.style.boxShadow = '0 4px 12px rgba(0,0,0,0.12)';
        el.style.transform = 'translateY(-1px)';
      }}
      onMouseLeave={(e) => {
        const el = e.currentTarget as HTMLDivElement;
        el.style.boxShadow = '0 1px 3px rgba(0,0,0,0.08)';
        el.style.transform = 'none';
      }}
    >
      <div style={webCard.header}>
        <span style={webCard.title}>{actividad.titulo}</span>
        <span style={{ ...webCard.badge, background: estado?.color || '#999' }}>
          {estado?.label}
        </span>
      </div>

      {actividad.ubicacion && (
        <div style={{ ...webCard.meta, marginBottom: 4 }}>
          📍 {actividad.ubicacion}
        </div>
      )}

      <div style={webCard.meta}>
        📅 {new Date(actividad.fecha_inicio).toLocaleDateString()}
        {actividad.fecha_fin && ` - ${new Date(actividad.fecha_fin).toLocaleDateString()}`}
      </div>

      {actividad.trabajadores.length > 0 && (
        <div style={webCard.avatars}>
          {actividad.trabajadores.slice(0, 4).map((t) => (
            <div key={t.id} style={webCard.avatar} title={`${t.nombre} ${t.apellido}`}>
              {t.nombre[0]}{t.apellido[0]}
            </div>
          ))}
          {actividad.trabajadores.length > 4 && (
            <span style={{ fontSize: 11, color: '#9E9E9E', marginLeft: 4 }}>
              +{actividad.trabajadores.length - 4}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
