import React, { useState } from 'react';
import { useActividadDetail } from '../hooks/useActividades';
import { useUsuarios } from '../hooks/useUsuarios';
import { useImageUpload } from '../hooks/useImageUpload';
import WebModal from '../components/web/WebModal';
import { COLORS, ESTADO_CONFIG, ROL_LABELS } from '../lib/constants';
import { webForm, webButton } from '../lib/webStyles';
import { useAuth } from '../context/AuthContext';
import type { EstadoActividad } from '../types';

const TABS = ['Resumen', 'Personas', 'Resultados', 'Evidencia'] as const;

interface ActivityDetailScreenProps {
  route?: { params?: { id?: number } };
  onNavigate?: (screen: string, params?: any) => void;
}

export default function ActivityDetailScreen({ route, onNavigate }: ActivityDetailScreenProps) {
  const { user } = useAuth();
  const activityId = route?.params?.id || 0;
  const { actividad, isLoading, addResult, isAddingResult, assignWorker, removeWorker } = useActividadDetail(activityId);
  const { users: allTrabajadores } = useUsuarios({ rol: 'TRABAJADOR' });
  const { upload, isUploading, remove: removeImg } = useImageUpload(activityId);

  const [activeTab, setActiveTab] = useState<typeof TABS[number]>('Resumen');
  const [newResult, setNewResult] = useState('');
  const [newObservacion, setNewObservacion] = useState('');
  const [showWorkerModal, setShowWorkerModal] = useState(false);
  const [imgDesc, setImgDesc] = useState('');

  if (isLoading || !actividad) {
    return <div style={{ textAlign: 'center', padding: 40, color: COLORS.textSecondary }}>Cargando...</div>;
  }

  const isEncargado = user?.rol === 'ENCARGADO' || user?.rol === 'ADMINISTRADOR';
  const assignedIds = (actividad.trabajadores || []).map((t: any) => t.id);
  const availableWorkers = allTrabajadores.filter((w: any) => w.trabajador_id && !assignedIds.includes(w.trabajador_id));

  const handleAddResult = () => {
    if (!newResult.trim()) return;
    addResult(newResult, newObservacion || undefined);
    setNewResult('');
    setNewObservacion('');
  };

  const handleUpload = async () => {
    await upload(imgDesc || undefined);
    setImgDesc('');
  };

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <button
          onClick={() => onNavigate?.('Board')}
          style={{
            background: 'none',
            border: 'none',
            fontSize: 18,
            cursor: 'pointer',
            padding: '4px 8px',
            color: COLORS.textSecondary,
          }}
        >
          ← Volver
        </button>
        <h2 style={{ fontSize: 20, fontWeight: 700, color: COLORS.text, margin: 0 }}>
          {actividad.titulo}
        </h2>
      </div>

      <div style={{
        display: 'flex',
        gap: 0,
        borderBottom: `2px solid ${COLORS.border}`,
        marginBottom: 20,
      }}>
        {TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              padding: '12px 20px',
              background: 'none',
              border: 'none',
              borderBottom: activeTab === tab ? `3px solid ${COLORS.primary}` : '3px solid transparent',
              color: activeTab === tab ? COLORS.primary : COLORS.textSecondary,
              fontWeight: activeTab === tab ? 600 : 400,
              fontSize: 14,
              cursor: 'pointer',
              transition: 'all 0.15s',
            }}
          >
            {tab}
          </button>
        ))}
      </div>

      <div style={{ flex: 1, overflow: 'auto' }}>
        {activeTab === 'Resumen' && (
          <div style={{ maxWidth: 600 }}>
            {[
              { label: 'Título', value: actividad.titulo },
              { label: 'Descripción', value: actividad.descripcion || 'Sin descripción' },
              { label: 'Ubicación', value: actividad.ubicacion || 'Sin ubicación' },
              { label: 'Fecha inicio', value: new Date(actividad.fecha_inicio).toLocaleDateString() },
              { label: 'Fecha fin', value: actividad.fecha_fin ? new Date(actividad.fecha_fin).toLocaleDateString() : 'Sin fecha fin' },
              { label: 'Estado', value: ESTADO_CONFIG[actividad.estado as EstadoActividad]?.label || actividad.estado },
              { label: 'Encargado', value: `${actividad.encargado.nombre} ${actividad.encargado.apellido}` },
            ].map((row) => (
              <div key={row.label} style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '12px 0',
                borderBottom: `1px solid ${COLORS.borderLight}`,
              }}>
                <span style={{ fontSize: 14, color: COLORS.textSecondary }}>{row.label}</span>
                <span style={{ fontSize: 14, color: COLORS.text, fontWeight: 500, textAlign: 'right' }}>{row.value}</span>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'Personas' && (
          <div style={{ maxWidth: 600 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <span style={{ fontSize: 16, fontWeight: 600 }}>
                Asignados ({actividad.trabajadores?.length || 0})
              </span>
              {isEncargado && (
                <button onClick={() => setShowWorkerModal(true)} style={webButton.primary}>
                  + Agregar
                </button>
              )}
            </div>
            {(actividad.trabajadores || []).map((t: any) => (
              <div key={t.id} style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: 14,
                background: '#fff',
                borderRadius: 8,
                marginBottom: 8,
                border: `1px solid ${COLORS.border}`,
              }}>
                <div style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  background: COLORS.primary,
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 600,
                  flexShrink: 0,
                }}>
                  {t.nombre[0]}{t.apellido[0]}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{t.nombre} {t.apellido}</div>
                  <div style={{ fontSize: 12, color: COLORS.textSecondary }}>{t.email}</div>
                  <div style={{ fontSize: 11, color: COLORS.textMuted }}>Asignado por: {t.asignado_por_nombre}</div>
                </div>
                {isEncargado && (
                  <button
                    onClick={() => {
                      if (window.confirm(`¿Quitar a ${t.nombre} ${t.apellido}?`)) {
                        removeWorker(t.id);
                      }
                    }}
                    style={{
                      background: COLORS.errorLight,
                      border: 'none',
                      borderRadius: 6,
                      padding: '6px 12px',
                      color: COLORS.error,
                      fontWeight: 600,
                      fontSize: 12,
                      cursor: 'pointer',
                    }}
                  >
                    Quitar
                  </button>
                )}
              </div>
            ))}
            {(!actividad.trabajadores || actividad.trabajadores.length === 0) && (
              <div style={{ textAlign: 'center', padding: 24, color: COLORS.textMuted }}>
                Sin trabajadores asignados
              </div>
            )}
          </div>
        )}

        {activeTab === 'Resultados' && (
          <div style={{ maxWidth: 600 }}>
            <div style={{
              background: '#fff',
              borderRadius: 8,
              padding: 16,
              marginBottom: 16,
              border: `1px solid ${COLORS.border}`,
            }}>
              <textarea
                placeholder="Resultado *"
                value={newResult}
                onChange={(e) => setNewResult(e.target.value)}
                style={{ ...webForm.textarea, marginBottom: 8 }}
              />
              <textarea
                placeholder="Observación (opcional)"
                value={newObservacion}
                onChange={(e) => setNewObservacion(e.target.value)}
                style={{ ...webForm.textarea, marginBottom: 8, minHeight: 60 }}
              />
              <button
                onClick={handleAddResult}
                disabled={!newResult.trim() || isAddingResult}
                style={{
                  ...webButton.primary,
                  width: '100%',
                  opacity: !newResult.trim() || isAddingResult ? 0.6 : 1,
                  cursor: !newResult.trim() || isAddingResult ? 'not-allowed' : 'pointer',
                }}
              >
                {isAddingResult ? 'Agregando...' : 'Agregar Resultado'}
              </button>
            </div>
            {actividad.resultados?.map((r: any) => (
              <div key={r.id} style={{
                background: '#fff',
                borderRadius: 8,
                padding: 14,
                marginBottom: 8,
                border: `1px solid ${COLORS.border}`,
              }}>
                <div style={{ fontSize: 14, marginBottom: 4 }}>{r.resultado}</div>
                {r.observacion && (
                  <div style={{ fontSize: 13, color: COLORS.textSecondary, fontStyle: 'italic', marginBottom: 4 }}>
                    {r.observacion}
                  </div>
                )}
                <div style={{ fontSize: 11, color: COLORS.textMuted }}>
                  por {r.registrado_por_nombre} • {new Date(r.fecha_resultado).toLocaleString()}
                </div>
              </div>
            ))}
            {(!actividad.resultados || actividad.resultados.length === 0) && (
              <div style={{ textAlign: 'center', padding: 24, color: COLORS.textMuted }}>
                Sin resultados registrados
              </div>
            )}
          </div>
        )}

        {activeTab === 'Evidencia' && (
          <div style={{ maxWidth: 800 }}>
            <div style={{ marginBottom: 16 }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
                <input
                  placeholder="Descripción (opcional)"
                  value={imgDesc}
                  onChange={(e) => setImgDesc(e.target.value)}
                  style={{ ...webForm.input, flex: 1 }}
                />
                <button
                  onClick={handleUpload}
                  disabled={isUploading}
                  style={{
                    ...webButton.primary,
                    whiteSpace: 'nowrap',
                    opacity: isUploading ? 0.6 : 1,
                  }}
                >
                  {isUploading ? 'Subiendo...' : '📷 Subir Foto'}
                </button>
              </div>
            </div>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
              gap: 12,
            }}>
              {actividad.imagenes?.map((img: any) => (
                <div key={img.id} style={{
                  background: '#fff',
                  borderRadius: 8,
                  overflow: 'hidden',
                  border: `1px solid ${COLORS.border}`,
                }}>
                  <img
                    src={`http://localhost:3000${img.ruta}`}
                    alt={img.descripcion || 'Evidencia'}
                    style={{ width: '100%', height: 140, objectFit: 'cover' }}
                  />
                  <div style={{ padding: 10 }}>
                    {img.descripcion && (
                      <div style={{ fontSize: 12, color: '#424242', marginBottom: 4 }}>{img.descripcion}</div>
                    )}
                    <div style={{ fontSize: 11, color: COLORS.textMuted, marginBottom: 4 }}>
                      por {img.subido_por_nombre}
                    </div>
                    {(user?.rol === 'ADMINISTRADOR' || img.subido_por === user?.id) && (
                      <button
                        onClick={() => {
                          if (window.confirm('¿Eliminar esta imagen?')) removeImg(img.id);
                        }}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: COLORS.error,
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: 'pointer',
                          padding: 0,
                        }}
                      >
                        Eliminar
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
            {(!actividad.imagenes || actividad.imagenes.length === 0) && (
              <div style={{ textAlign: 'center', padding: 24, color: COLORS.textMuted }}>
                Sin evidencia fotográfica
              </div>
            )}
          </div>
        )}
      </div>

      <WebModal
        visible={showWorkerModal}
        title="Agregar Trabajador"
        onClose={() => setShowWorkerModal(false)}
        maxWidth={450}
      >
        {availableWorkers.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 20, color: COLORS.textMuted }}>
            No hay trabajadores disponibles
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {availableWorkers.map((w: any) => (
              <div
                key={w.id}
                onClick={() => { assignWorker(w.trabajador_id); setShowWorkerModal(false); }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: 12,
                  borderRadius: 8,
                  background: '#FAFAFA',
                  cursor: 'pointer',
                  transition: 'background 0.15s',
                }}
                onMouseEnter={(e: React.MouseEvent) => (e.currentTarget as HTMLDivElement).style.background = '#F0F0F0'}
                onMouseLeave={(e: React.MouseEvent) => (e.currentTarget as HTMLDivElement).style.background = '#FAFAFA'}
              >
                <div style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  background: COLORS.primary,
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 600,
                  fontSize: 12,
                }}>
                  {w.nombre[0]}{w.apellido[0]}
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{w.nombre} {w.apellido}</div>
                  <div style={{ fontSize: 12, color: COLORS.textSecondary }}>{w.email}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </WebModal>
    </div>
  );
}
