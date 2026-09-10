import React, { useState, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useActividadDetail, useHistorial, useComentarios } from '../hooks/useActividades';
import { useUsuarios } from '../hooks/useUsuarios';
import { useImageUpload } from '../hooks/useImageUpload';
import { useAuth } from '../context/AuthContext';
import WebModal from '../components/web/WebModal';
import { COLORS, ESTADO_CONFIG, ROL_LABELS } from '../lib/constants';
import { webForm, webButton } from '../lib/webStyles';
import type { EstadoActividad, Resultado } from '../types';

const TABS = ['Resumen', 'Personas', 'Resultados', 'Evidencia', 'Historial', 'Comentarios'] as const;

interface ActivityDetailScreenProps {
  route?: { params?: { id?: number } };
  onNavigate?: (screen: string, params?: any) => void;
}

export default function ActivityDetailScreen({ route, onNavigate }: ActivityDetailScreenProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const activityId = route?.params?.id || 0;
  const {
    actividad, isLoading,
    addResult, isAddingResult,
    updateResult, isUpdatingResult,
    deleteResult, isDeletingResult,
    assignWorker, removeWorker,
    deleteActividad, isDeletingActividad,
  } = useActividadDetail(activityId);
  const { users: allTrabajadores } = useUsuarios({ rol: 'TRABAJADOR' });
  const { upload, isUploading, uploadError, remove: removeImg } = useImageUpload(activityId);
  const { historial } = useHistorial(activityId);
  const { comentarios, addComentario, isAdding, deleteComentario } = useComentarios(activityId);

  const assignWorkerBulk = async (trabajadorIds: number[]) => {
    try {
      const { usuariosApi } = await import('../api/usuarios');
      await usuariosApi.trabajadores.assignBulk(activityId, trabajadorIds);
      queryClient.invalidateQueries({ queryKey: ['actividad', activityId] });
    } catch (e) {
      console.error('Error assigning workers:', e);
    }
  };

  const [activeTab, setActiveTab] = useState<typeof TABS[number]>('Resumen');
  const [newResult, setNewResult] = useState('');
  const [newObservacion, setNewObservacion] = useState('');
  const [editingResult, setEditingResult] = useState<Resultado | null>(null);
  const [editResultText, setEditResultText] = useState('');
  const [editResultObs, setEditResultObs] = useState('');
  const [showWorkerModal, setShowWorkerModal] = useState(false);
  const [imgDesc, setImgDesc] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedPreview, setSelectedPreview] = useState<string | null>(null);
  const [uploadErrorLocal, setUploadErrorLocal] = useState<string | null>(null);
  const [newComment, setNewComment] = useState('');
  const [motivoCambio, setMotivoCambio] = useState('');
  const [showMotivoModal, setShowMotivoModal] = useState(false);
  const [pendingEstado, setPendingEstado] = useState<EstadoActividad | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [selectedWorkers, setSelectedWorkers] = useState<Set<number>>(new Set());
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  const handleEditResult = (r: Resultado) => {
    setEditingResult(r);
    setEditResultText(r.resultado);
    setEditResultObs(r.observacion || '');
  };

  const handleSaveEditResult = () => {
    if (!editingResult || !editResultText.trim()) return;
    updateResult(editingResult.id, {
      resultado: editResultText,
      observacion: editResultObs || undefined,
    });
    setEditingResult(null);
  };

  const handleDeleteResult = (r: Resultado) => {
    if (window.confirm('¿Eliminar este resultado?')) {
      deleteResult(r.id);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setUploadErrorLocal('Tipo de archivo no permitido. Solo: JPG, PNG, GIF, WEBP');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setUploadErrorLocal('El archivo excede 10MB');
      return;
    }
    setSelectedFile(file);
    setSelectedPreview(URL.createObjectURL(file));
    setUploadErrorLocal(null);
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    setUploadErrorLocal(null);
    try {
      const blobUrl = selectedPreview || URL.createObjectURL(selectedFile);
      await upload(blobUrl, imgDesc || undefined);
      setSelectedFile(null);
      setSelectedPreview(null);
      setImgDesc('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Error al subir imagen';
      setUploadErrorLocal(Array.isArray(msg) ? msg[0] : msg);
    }
  };

  const handleClearFile = () => {
    setSelectedFile(null);
    setSelectedPreview(null);
    setUploadErrorLocal(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleEstadoChange = (newEstado: EstadoActividad) => {
    if (newEstado === 'CANCELADA' || newEstado === 'COMPLETADA') {
      setPendingEstado(newEstado);
      setMotivoCambio('');
      setShowMotivoModal(true);
    } else {
      const { updateEstado } = require('../hooks/useActividades').useActividades();
    }
  };

  const confirmEstadoChange = () => {
    if (!pendingEstado) return;
    import('../api/actividades').then((m) => {
      m.actividadesApi.updateEstado(activityId, pendingEstado, motivoCambio || undefined).then(() => {
        window.location.reload();
      });
    });
    setShowMotivoModal(false);
    setPendingEstado(null);
  };

  const handleAddComment = () => {
    if (!newComment.trim()) return;
    addComentario(newComment);
    setNewComment('');
  };

  const getAvailableStates = (): EstadoActividad[] => {
    if (user?.rol === 'TRABAJADOR') {
      const flow: Record<string, EstadoActividad[]> = {
        PENDIENTE: ['EN_PROCESO'],
        EN_PROCESO: ['COMPLETADA'],
        COMPLETADA: [],
        CANCELADA: [],
      };
      return flow[actividad.estado] || [];
    }
    return (['PENDIENTE', 'EN_PROCESO', 'COMPLETADA', 'CANCELADA'] as EstadoActividad[]).filter(s => s !== actividad.estado);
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
        <h2 style={{ fontSize: 20, fontWeight: 700, color: COLORS.text, margin: 0, flex: 1 }}>
          {actividad.titulo}
        </h2>
        {isEncargado && (
          <button
            onClick={() => onNavigate?.('EditActivity', { id: activityId })}
            style={webButton.secondary}
          >
            ✏️ Editar
          </button>
        )}
        {isEncargado && (
          <button
            onClick={() => setShowDeleteConfirm(true)}
            style={{ ...webButton.secondary, color: '#D32F2F', borderColor: '#D32F2F' }}
            disabled={isDeletingActividad}
          >
            🗑️ Eliminar
          </button>
        )}
        {isEncargado && getAvailableStates().length > 0 && (
          <select
            value=""
            onChange={(e) => {
              if (e.target.value) handleEstadoChange(e.target.value as EstadoActividad);
            }}
            style={{
              ...webForm.input,
              width: 'auto',
              padding: '8px 12px',
              fontSize: 13,
              cursor: 'pointer',
            }}
          >
            <option value="">Cambiar estado...</option>
            {getAvailableStates().map((s) => (
              <option key={s} value={s}>{ESTADO_CONFIG[s]?.label || s}</option>
            ))}
          </select>
        )}
      </div>

      <div style={{
        display: 'flex',
        gap: 0,
        borderBottom: `2px solid ${COLORS.border}`,
        marginBottom: 20,
        overflowX: 'auto',
      }}>
        {TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              padding: '12px 16px',
              background: 'none',
              border: 'none',
              borderBottom: activeTab === tab ? `3px solid ${COLORS.primary}` : '3px solid transparent',
              color: activeTab === tab ? COLORS.primary : COLORS.textSecondary,
              fontWeight: activeTab === tab ? 600 : 400,
              fontSize: 13,
              cursor: 'pointer',
              transition: 'all 0.15s',
              whiteSpace: 'nowrap',
            }}
          >
            {tab}
            {tab === 'Comentarios' && comentarios.length > 0 && (
              <span style={{
                marginLeft: 6,
                background: COLORS.primary,
                color: '#fff',
                fontSize: 10,
                padding: '1px 6px',
                borderRadius: 10,
              }}>
                {comentarios.length}
              </span>
            )}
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
                  width: 40, height: 40, borderRadius: 20,
                  background: COLORS.primary, color: '#fff',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontWeight: 600, flexShrink: 0,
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
                      if (window.confirm(`¿Quitar a ${t.nombre} ${t.apellido}?`)) removeWorker(t.id);
                    }}
                    style={{
                      background: COLORS.errorLight, border: 'none', borderRadius: 6,
                      padding: '6px 12px', color: COLORS.error, fontWeight: 600, fontSize: 12, cursor: 'pointer',
                    }}
                  >
                    Quitar
                  </button>
                )}
              </div>
            ))}
            {(!actividad.trabajadores || actividad.trabajadores.length === 0) && (
              <div style={{ textAlign: 'center', padding: 24, color: COLORS.textMuted }}>Sin trabajadores asignados</div>
            )}
          </div>
        )}

        {activeTab === 'Resultados' && (
          <div style={{ maxWidth: 600 }}>
            <div style={{
              background: '#fff', borderRadius: 8, padding: 16, marginBottom: 16,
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
                  ...webButton.primary, width: '100%',
                  opacity: !newResult.trim() || isAddingResult ? 0.6 : 1,
                  cursor: !newResult.trim() || isAddingResult ? 'not-allowed' : 'pointer',
                }}
              >
                {isAddingResult ? 'Agregando...' : 'Agregar Resultado'}
              </button>
            </div>
            {actividad.resultados?.map((r: any) => (
              <div key={r.id} style={{
                background: '#fff', borderRadius: 8, padding: 14, marginBottom: 8,
                border: `1px solid ${COLORS.border}`,
              }}>
                {editingResult?.id === r.id ? (
                  <div>
                    <textarea
                      value={editResultText}
                      onChange={(e) => setEditResultText(e.target.value)}
                      style={{ ...webForm.textarea, marginBottom: 8 }}
                    />
                    <textarea
                      value={editResultObs}
                      onChange={(e) => setEditResultObs(e.target.value)}
                      placeholder="Observación"
                      style={{ ...webForm.textarea, marginBottom: 8, minHeight: 60 }}
                    />
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button onClick={handleSaveEditResult} style={{ ...webButton.primary, fontSize: 12, padding: '6px 12px' }}>
                        Guardar
                      </button>
                      <button onClick={() => setEditingResult(null)} style={{ ...webButton.secondary, fontSize: 12, padding: '6px 12px' }}>
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div style={{ fontSize: 14, marginBottom: 4 }}>{r.resultado}</div>
                    {r.observacion && (
                      <div style={{ fontSize: 13, color: COLORS.textSecondary, fontStyle: 'italic', marginBottom: 4 }}>
                        {r.observacion}
                      </div>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ fontSize: 11, color: COLORS.textMuted }}>
                        por {r.registrado_por_nombre} • {new Date(r.fecha_resultado).toLocaleString()}
                      </div>
                      {(user?.rol === 'ADMINISTRADOR' || r.registrado_por === user?.id) && (
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button onClick={() => handleEditResult(r)} style={{
                            background: 'none', border: 'none', color: COLORS.primary,
                            fontSize: 11, fontWeight: 600, cursor: 'pointer', padding: 0,
                          }}>
                            Editar
                          </button>
                          <button onClick={() => handleDeleteResult(r)} style={{
                            background: 'none', border: 'none', color: COLORS.error,
                            fontSize: 11, fontWeight: 600, cursor: 'pointer', padding: 0,
                          }}>
                            Eliminar
                          </button>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            ))}
            {(!actividad.resultados || actividad.resultados.length === 0) && (
              <div style={{ textAlign: 'center', padding: 24, color: COLORS.textMuted }}>Sin resultados registrados</div>
            )}
          </div>
        )}

        {activeTab === 'Evidencia' && (
          <div style={{ maxWidth: 800 }}>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
              onChange={handleFileSelect}
              style={{ display: 'none' }}
            />
            <div style={{
              background: '#fff', borderRadius: 8, padding: 16, marginBottom: 16,
              border: `1px solid ${COLORS.border}`,
            }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
                <input
                  placeholder="Descripción (opcional)"
                  value={imgDesc}
                  onChange={(e) => setImgDesc(e.target.value)}
                  style={{ ...webForm.input, flex: 1 }}
                  disabled={isUploading}
                />
                <button onClick={() => fileInputRef.current?.click()} disabled={isUploading}
                  style={{ ...webButton.primary, whiteSpace: 'nowrap', opacity: isUploading ? 0.6 : 1 }}>
                  📷 Seleccionar Foto
                </button>
              </div>
              {selectedFile && (
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 12, padding: 12,
                  background: '#F5F5F5', borderRadius: 8, marginBottom: 8,
                }}>
                  {selectedPreview && (
                    <img src={selectedPreview} alt="Preview"
                      style={{ width: 60, height: 60, objectFit: 'cover', borderRadius: 6 }} />
                  )}
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{selectedFile.name}</div>
                    <div style={{ fontSize: 11, color: COLORS.textSecondary }}>
                      {(selectedFile.size / 1024).toFixed(1)} KB
                    </div>
                  </div>
                  <button onClick={handleClearFile} style={{
                    background: 'none', border: 'none', color: COLORS.textSecondary,
                    fontSize: 18, cursor: 'pointer', padding: '4px 8px',
                  }}>✕</button>
                </div>
              )}
              {selectedFile && (
                <button onClick={handleUpload} disabled={isUploading}
                  style={{ ...webButton.primary, width: '100%', opacity: isUploading ? 0.6 : 1 }}>
                  {isUploading ? 'Subiendo...' : 'Subir Imagen'}
                </button>
              )}
              {(uploadErrorLocal || uploadError) && (
                <div style={{
                  background: COLORS.errorLight, border: `1px solid ${COLORS.errorBorder}`,
                  borderRadius: 8, padding: 12, marginTop: 8, color: '#C62828', fontSize: 13,
                }}>
                  {uploadErrorLocal || (uploadError as any)?.message || 'Error al subir imagen'}
                </div>
              )}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
              {actividad.imagenes?.map((img: any) => (
                <div key={img.id} style={{
                  background: '#fff', borderRadius: 8, overflow: 'hidden',
                  border: `1px solid ${COLORS.border}`,
                }}>
                  <img src={`http://localhost:3000${img.ruta}`} alt={img.descripcion || 'Evidencia'}
                    style={{ width: '100%', height: 140, objectFit: 'cover' }} />
                  <div style={{ padding: 10 }}>
                    {img.descripcion && (
                      <div style={{ fontSize: 12, color: '#424242', marginBottom: 4 }}>{img.descripcion}</div>
                    )}
                    <div style={{ fontSize: 11, color: COLORS.textMuted, marginBottom: 4 }}>
                      por {img.subido_por_nombre}
                    </div>
                    {(user?.rol === 'ADMINISTRADOR' || img.subido_por === user?.id) && (
                      <button onClick={() => { if (window.confirm('¿Eliminar?')) removeImg(img.id); }}
                        style={{ background: 'none', border: 'none', color: COLORS.error, fontSize: 12, fontWeight: 600, cursor: 'pointer', padding: 0 }}>
                        Eliminar
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
            {(!actividad.imagenes || actividad.imagenes.length === 0) && (
              <div style={{ textAlign: 'center', padding: 24, color: COLORS.textMuted }}>Sin evidencia fotográfica</div>
            )}
          </div>
        )}

        {activeTab === 'Historial' && (
          <div style={{ maxWidth: 600 }}>
            {historial.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 24, color: COLORS.textMuted }}>
                Sin cambios registrados
              </div>
            ) : (
              historial.map((h) => (
                <div key={h.id} style={{
                  display: 'flex', gap: 12, padding: 14, background: '#fff',
                  borderRadius: 8, marginBottom: 8, border: `1px solid ${COLORS.border}`,
                }}>
                  <div style={{
                    width: 36, height: 36, borderRadius: 18,
                    background: COLORS.primary, color: '#fff',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontWeight: 600, fontSize: 12, flexShrink: 0,
                  }}>
                    {h.usuario_nombre.split(' ').map((n: string) => n[0]).join('').slice(0, 2)}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, marginBottom: 2 }}>
                      <strong>{h.usuario_nombre}</strong> cambió de{' '}
                      <span style={{ color: ESTADO_CONFIG[h.estado_anterior as EstadoActividad]?.color }}>
                        {ESTADO_CONFIG[h.estado_anterior as EstadoActividad]?.label || h.estado_anterior}
                      </span>
                      {' '}a{' '}
                      <span style={{ color: ESTADO_CONFIG[h.estado_nuevo as EstadoActividad]?.color }}>
                        {ESTADO_CONFIG[h.estado_nuevo as EstadoActividad]?.label || h.estado_nuevo}
                      </span>
                    </div>
                    {h.motivo && (
                      <div style={{ fontSize: 13, color: COLORS.textSecondary, fontStyle: 'italic', marginTop: 4 }}>
                        Motivo: {h.motivo}
                      </div>
                    )}
                    <div style={{ fontSize: 11, color: COLORS.textMuted, marginTop: 4 }}>
                      {new Date(h.created_at).toLocaleString()}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'Comentarios' && (
          <div style={{ maxWidth: 600 }}>
            <div style={{
              background: '#fff', borderRadius: 8, padding: 16, marginBottom: 16,
              border: `1px solid ${COLORS.border}`,
            }}>
              <textarea
                placeholder="Escribe un comentario..."
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                style={{ ...webForm.textarea, marginBottom: 8 }}
              />
              <button
                onClick={handleAddComment}
                disabled={!newComment.trim() || isAdding}
                style={{
                  ...webButton.primary, width: '100%',
                  opacity: !newComment.trim() || isAdding ? 0.6 : 1,
                  cursor: !newComment.trim() || isAdding ? 'not-allowed' : 'pointer',
                }}
              >
                {isAdding ? 'Enviando...' : 'Enviar Comentario'}
              </button>
            </div>
            {comentarios.map((c) => (
              <div key={c.id} style={{
                background: '#fff', borderRadius: 8, padding: 14, marginBottom: 8,
                border: `1px solid ${COLORS.border}`,
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{
                      width: 28, height: 28, borderRadius: 14,
                      background: COLORS.primary, color: '#fff',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontWeight: 600, fontSize: 10,
                    }}>
                      {c.usuario_nombre.split(' ').map((n: string) => n[0]).join('').slice(0, 2)}
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{c.usuario_nombre}</div>
                      <div style={{ fontSize: 11, color: COLORS.textMuted }}>{new Date(c.created_at).toLocaleString()}</div>
                    </div>
                  </div>
                  {(user?.rol === 'ADMINISTRADOR' || c.usuario_id === user?.id) && (
                    <button
                      onClick={() => { if (window.confirm('¿Eliminar comentario?')) deleteComentario(c.id); }}
                      style={{ background: 'none', border: 'none', color: COLORS.error, fontSize: 12, fontWeight: 600, cursor: 'pointer', padding: 0 }}
                    >
                      ✕
                    </button>
                  )}
                </div>
                <div style={{ fontSize: 14, color: COLORS.text }}>{c.contenido}</div>
              </div>
            ))}
            {comentarios.length === 0 && (
              <div style={{ textAlign: 'center', padding: 24, color: COLORS.textMuted }}>Sin comentarios</div>
            )}
          </div>
        )}
      </div>

      <WebModal
        visible={showWorkerModal}
        title="Agregar Trabajadores"
        onClose={() => { setShowWorkerModal(false); setSelectedWorkers(new Set()); }}
        maxWidth={450}
        footer={
          selectedWorkers.size > 0 ? (
            <>
              <button
                onClick={() => { setShowWorkerModal(false); setSelectedWorkers(new Set()); }}
                style={webButton.secondary}
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  const ids = Array.from(selectedWorkers);
                  if (ids.length === 1) {
                    assignWorker(ids[0]);
                  } else {
                    assignWorkerBulk(ids);
                  }
                  setShowWorkerModal(false);
                  setSelectedWorkers(new Set());
                }}
                style={webButton.primary}
              >
                Asignar {selectedWorkers.size} {selectedWorkers.size === 1 ? 'trabajador' : 'trabajadores'}
              </button>
            </>
          ) : undefined
        }
      >
        {availableWorkers.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 20, color: COLORS.textMuted }}>No hay trabajadores disponibles</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {availableWorkers.map((w: any) => {
              const isSelected = selectedWorkers.has(w.trabajador_id);
              return (
                <div
                  key={w.id}
                  onClick={() => {
                    setSelectedWorkers(prev => {
                      const next = new Set(prev);
                      if (next.has(w.trabajador_id)) {
                        next.delete(w.trabajador_id);
                      } else {
                        next.add(w.trabajador_id);
                      }
                      return next;
                    });
                  }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 12, padding: 12,
                    borderRadius: 8, background: isSelected ? '#E3F2FD' : '#FAFAFA',
                    cursor: 'pointer', transition: 'background 0.15s',
                    border: isSelected ? `2px solid ${COLORS.primary}` : '2px solid transparent',
                  }}
                  onMouseEnter={(e: React.MouseEvent) => { if (!isSelected) (e.currentTarget as HTMLDivElement).style.background = '#F0F0F0'; }}
                  onMouseLeave={(e: React.MouseEvent) => { if (!isSelected) (e.currentTarget as HTMLDivElement).style.background = '#FAFAFA'; }}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => {}}
                    style={{ width: 18, height: 18, cursor: 'pointer' }}
                  />
                  <div style={{
                    width: 36, height: 36, borderRadius: 18,
                    background: COLORS.primary, color: '#fff',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontWeight: 600, fontSize: 12,
                  }}>
                    {w.nombre[0]}{w.apellido[0]}
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{w.nombre} {w.apellido}</div>
                    <div style={{ fontSize: 12, color: COLORS.textSecondary }}>{w.email}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </WebModal>

      <WebModal
        visible={showMotivoModal}
        title="Cambiar Estado"
        onClose={() => { setShowMotivoModal(false); setPendingEstado(null); }}
        maxWidth={400}
        footer={
          <>
            <button onClick={() => { setShowMotivoModal(false); setPendingEstado(null); }} style={webButton.secondary}>
              Cancelar
            </button>
            <button onClick={confirmEstadoChange} style={webButton.primary}>
              Confirmar
            </button>
          </>
        }
      >
        <p style={{ fontSize: 14, color: COLORS.textSecondary, marginBottom: 12 }}>
          Cambiar a: <strong>{pendingEstado ? ESTADO_CONFIG[pendingEstado]?.label : ''}</strong>
        </p>
        <label style={webForm.label}>Motivo (opcional)</label>
        <textarea
          value={motivoCambio}
          onChange={(e) => setMotivoCambio(e.target.value)}
          placeholder="Describe el motivo del cambio..."
          style={webForm.textarea}
        />
      </WebModal>

      <WebModal
        visible={showDeleteConfirm}
        title="Eliminar Actividad"
        onClose={() => setShowDeleteConfirm(false)}
        maxWidth={400}
        footer={
          <>
            <button onClick={() => setShowDeleteConfirm(false)} style={webButton.secondary}>
              Cancelar
            </button>
            <button
              onClick={() => {
                deleteActividad();
                setShowDeleteConfirm(false);
                onNavigate?.('Board');
              }}
              style={{ ...webButton.primary, background: '#D32F2F' }}
              disabled={isDeletingActividad}
            >
              {isDeletingActividad ? 'Eliminando...' : 'Eliminar'}
            </button>
          </>
        }
      >
        <p style={{ fontSize: 14, color: COLORS.text, margin: 0 }}>
          ¿Estás seguro de eliminar esta actividad? Esta acción no se puede deshacer.
        </p>
      </WebModal>
    </div>
  );
}
