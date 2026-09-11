import React, { useState, useRef, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useActividadDetail, useHistorial } from '../hooks/useActividades';
import { useUsuarios } from '../hooks/useUsuarios';
import { useImageUpload } from '../hooks/useImageUpload';
import { imagenesApi } from '../api/imagenes';
import { useAuth } from '../context/AuthContext';
import WebModal from '../components/web/WebModal';
import ConfirmModal from '../components/web/ConfirmModal';
import Skeleton from '../components/Skeleton';
import { COLORS, ESTADO_CONFIG, ROL_LABELS } from '../lib/constants';
import { webForm, webButton } from '../lib/webStyles';
import { extractError } from '../lib/errorHandler';
import { useToast } from '../components/web/Toast';
import { getBaseUrl } from '../api/client';
import type { EstadoActividad, Resultado } from '../types';

const TABS = ['Resumen', 'Personas', 'Resultados', 'Evidencia', 'Historial'] as const;

interface ActivityDetailScreenProps {
  route?: { params?: { id?: number } };
  onNavigate?: (screen: string, params?: any) => void;
}

export default function ActivityDetailScreen({ route, onNavigate }: ActivityDetailScreenProps) {
  const { user } = useAuth();
  const toast = useToast();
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
  const { users: allTrabajadores } = useUsuarios({ rol: 'TRABAJADOR', limit: 100 });
  const { upload, isUploading, uploadError, remove: removeImg } = useImageUpload(activityId);
  const { historial } = useHistorial(activityId);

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
  const [motivoCambio, setMotivoCambio] = useState('');
  const [showMotivoModal, setShowMotivoModal] = useState(false);
  const [pendingEstado, setPendingEstado] = useState<EstadoActividad | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [selectedWorkers, setSelectedWorkers] = useState<Set<number>>(new Set());
  const [workerSearch, setWorkerSearch] = useState('');
  const [editingImgId, setEditingImgId] = useState<number | null>(null);
  const [editingImgDesc, setEditingImgDesc] = useState('');
  const [confirmState, setConfirmState] = useState<{
    visible: boolean;
    title: string;
    message: string;
    variant: 'danger' | 'warning' | 'info';
    onConfirm: () => void;
    loading: boolean;
  }>({ visible: false, title: '', message: '', variant: 'danger', onConfirm: () => {}, loading: false });
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (isLoading || !actividad) {
    return (
      <div style={{ padding: 20 }}>
        <Skeleton height={28} width="40%" style={{ marginBottom: 20 }} />
        <Skeleton height={200} borderRadius={12} style={{ marginBottom: 16 }} />
        <Skeleton height={16} width="80%" style={{ marginBottom: 8 }} />
        <Skeleton height={16} width="60%" />
      </div>
    );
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
    setConfirmState({
      visible: true,
      title: 'Eliminar Resultado',
      message: '¿Estás seguro de eliminar este resultado? Esta acción no se puede deshacer.',
      variant: 'danger',
      loading: false,
      onConfirm: async () => {
        setConfirmState(prev => ({ ...prev, loading: true }));
        try {
          await deleteResult(r.id);
          toast.success('Resultado eliminado');
          setConfirmState(prev => ({ ...prev, visible: false, loading: false }));
        } catch (err: any) {
          toast.error(extractError(err).message);
          setConfirmState(prev => ({ ...prev, loading: false }));
        }
      },
    });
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
      confirmEstadoChangeDirect(newEstado);
    }
  };

  const confirmEstadoChangeDirect = async (newEstado: EstadoActividad) => {
    try {
      const { actividadesApi } = await import('../api/actividades');
      await actividadesApi.updateEstado(activityId, newEstado);
      queryClient.invalidateQueries({ queryKey: ['actividad', activityId] });
      queryClient.invalidateQueries({ queryKey: ['actividades'] });
      toast.success('Estado actualizado');
    } catch (err: any) {
      toast.error(extractError(err).message);
    }
  };

  const confirmEstadoChange = async () => {
    if (!pendingEstado) return;
    try {
      const { actividadesApi } = await import('../api/actividades');
      await actividadesApi.updateEstado(activityId, pendingEstado, motivoCambio || undefined);
      queryClient.invalidateQueries({ queryKey: ['actividad', activityId] });
      queryClient.invalidateQueries({ queryKey: ['actividades'] });
      toast.success('Estado actualizado');
    } catch (err: any) {
      toast.error(extractError(err).message);
    }
    setShowMotivoModal(false);
    setPendingEstado(null);
  };

  const getAvailableStates = (): EstadoActividad[] => {
    if (actividad.estado === 'COMPLETADA') return [];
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
    <>
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <button
          onClick={() => onNavigate?.('Board')}
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            padding: '6px 10px', color: '#6B7280', fontSize: 14,
            borderRadius: 6, transition: 'background 0.15s',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = '#F3F4F6'; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
        >
          ←
        </button>
        <div style={{ flex: 1 }}>
          <h2 style={{ fontSize: 20, fontWeight: 600, color: '#111827', margin: 0 }}>
            {actividad.titulo}
          </h2>
          {actividad.descripcion && (
            <p style={{ fontSize: 13, color: '#6B7280', margin: '4px 0 0', lineHeight: 1.4 }}>
              {actividad.descripcion}
            </p>
          )}
        </div>
        {isEncargado && (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <button
              onClick={() => onNavigate?.('EditActivity', { id: activityId })}
              style={webButton.secondary}
            >
              Editar
            </button>
            <button
              onClick={() => setShowDeleteConfirm(true)}
              style={{ ...webButton.ghost, color: '#DC2626' }}
              disabled={isDeletingActividad}
            >
              Eliminar
            </button>
            {getAvailableStates().length > 0 && (
              <select
                value=""
                onChange={(e) => {
                  if (e.target.value) handleEstadoChange(e.target.value as EstadoActividad);
                }}
                style={{
                  ...webForm.input,
                  width: 'auto',
                  padding: '9px 12px',
                  fontSize: 13,
                  cursor: 'pointer',
                }}
              >
                <option value="">Estado...</option>
                {getAvailableStates().map((s) => (
                  <option key={s} value={s}>{ESTADO_CONFIG[s]?.label || s}</option>
                ))}
              </select>
            )}
          </div>
        )}
      </div>

      <div style={{ display: 'flex', gap: 24, flex: 1, overflow: 'hidden' }}>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          <div style={{
            display: 'flex', gap: 0, borderBottom: '1px solid #E5E7EB',
            marginBottom: 20, overflowX: 'auto',
          }}>
            {TABS.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                style={{
                  padding: '10px 16px',
                  background: 'none',
                  border: 'none',
                  borderBottom: activeTab === tab ? '2px solid #111827' : '2px solid transparent',
                  color: activeTab === tab ? '#111827' : '#6B7280',
                  fontWeight: activeTab === tab ? 500 : 400,
                  fontSize: 13,
                  cursor: 'pointer',
                  transition: 'all 0.15s',
                  whiteSpace: 'nowrap',
                }}
              >
                {tab}
              </button>
            ))}
          </div>

          <div style={{ flex: 1, overflow: 'auto' }}>
        {activeTab === 'Resumen' && (
          <div style={{ maxWidth: 700 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div style={{ background: '#F9FAFB', borderRadius: 8, padding: 16, border: '1px solid #E5E7EB' }}>
                <div style={{ fontSize: 12, fontWeight: 500, color: '#6B7280', marginBottom: 4 }}>Fecha Inicio</div>
                <div style={{ fontSize: 14, fontWeight: 500, color: '#111827' }}>
                  {new Date(actividad.fecha_inicio).toLocaleDateString()}
                </div>
              </div>
              <div style={{ background: '#F9FAFB', borderRadius: 8, padding: 16, border: '1px solid #E5E7EB' }}>
                <div style={{ fontSize: 12, fontWeight: 500, color: '#6B7280', marginBottom: 4 }}>Fecha Fin</div>
                <div style={{ fontSize: 14, fontWeight: 500, color: '#111827' }}>
                  {actividad.fecha_fin ? new Date(actividad.fecha_fin).toLocaleDateString() : 'Sin fecha fin'}
                </div>
              </div>
              <div style={{ background: '#F9FAFB', borderRadius: 8, padding: 16, border: '1px solid #E5E7EB' }}>
                <div style={{ fontSize: 12, fontWeight: 500, color: '#6B7280', marginBottom: 4 }}>Ubicación</div>
                <div style={{ fontSize: 14, fontWeight: 500, color: '#111827' }}>
                  {actividad.ubicacion || 'Sin ubicación'}
                </div>
              </div>
              <div style={{ background: '#F9FAFB', borderRadius: 8, padding: 16, border: '1px solid #E5E7EB' }}>
                <div style={{ fontSize: 12, fontWeight: 500, color: '#6B7280', marginBottom: 4 }}>Encargado</div>
                <div style={{ fontSize: 14, fontWeight: 500, color: '#111827' }}>
                  {actividad.encargado.nombre} {actividad.encargado.apellido}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'Personas' && (
          <div style={{ maxWidth: 700 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <span style={{ fontSize: 15, fontWeight: 500, color: '#111827' }}>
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
                display: 'flex', alignItems: 'center', gap: 12,
                padding: 14, background: '#fff', borderRadius: 8,
                marginBottom: 8, border: '1px solid #E5E7EB',
              }}>
                <div style={{
                  width: 36, height: 36, borderRadius: 18,
                  background: '#E5E7EB', color: '#374151',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontWeight: 500, fontSize: 13, flexShrink: 0,
                }}>
                  {t.nombre[0]}{t.apellido[0]}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 500, fontSize: 14, color: '#111827' }}>{t.nombre} {t.apellido}</div>
                  <div style={{ fontSize: 12, color: '#6B7280' }}>{t.email}</div>
                </div>
                {isEncargado && (
                  <button
                    onClick={() => {
                      setConfirmState({
                        visible: true,
                        title: 'Quitar Trabajador',
                        message: `¿Quitar a ${t.nombre} ${t.apellido} de esta actividad?`,
                        variant: 'warning',
                        loading: false,
                        onConfirm: async () => {
                          setConfirmState(prev => ({ ...prev, loading: true }));
                          try {
                            await removeWorker(t.id);
                            toast.success('Trabajador removido');
                            setConfirmState(prev => ({ ...prev, visible: false, loading: false }));
                          } catch (err: any) {
                            toast.error(extractError(err).message);
                            setConfirmState(prev => ({ ...prev, loading: false }));
                          }
                        },
                      });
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
              {actividad.imagenes?.map((img: any) => {
                const isEditing = editingImgId === img.id;
                return (
                <div key={img.id} style={{
                  background: '#fff', borderRadius: 8, overflow: 'hidden',
                  border: `1px solid ${COLORS.border}`,
                }}>
                  <img src={`${getBaseUrl()}${img.ruta}`} alt={img.descripcion || 'Evidencia'}
                    style={{ width: '100%', height: 140, objectFit: 'cover' }} />
                  <div style={{ padding: 10 }}>
                    {isEditing ? (
                      <div style={{ marginBottom: 6 }}>
                        <input
                          value={editingImgDesc}
                          onChange={(e) => setEditingImgDesc(e.target.value)}
                          placeholder="Descripción..."
                          autoFocus
                          style={{
                            width: '100%', padding: '6px 8px', fontSize: 12,
                            border: `1px solid ${COLORS.primary}`, borderRadius: 4,
                            outline: 'none', boxSizing: 'border-box',
                          }}
                          onKeyDown={async (e) => {
                            if (e.key === 'Enter') {
                              try {
                                await imagenesApi.update(img.id, editingImgDesc);
                                queryClient.invalidateQueries({ queryKey: ['actividad', activityId] });
                                toast.success('Descripción actualizada');
                                setEditingImgId(null);
                              } catch (err: any) {
                                toast.error(extractError(err).message);
                              }
                            }
                            if (e.key === 'Escape') setEditingImgId(null);
                          }}
                        />
                        <div style={{ display: 'flex', gap: 4, marginTop: 4 }}>
                          <button
                            onClick={async () => {
                              try {
                                await imagenesApi.update(img.id, editingImgDesc);
                                queryClient.invalidateQueries({ queryKey: ['actividad', activityId] });
                                toast.success('Descripción actualizada');
                                setEditingImgId(null);
                              } catch (err: any) {
                                toast.error(extractError(err).message);
                              }
                            }}
                            style={{
                              background: COLORS.primary, border: 'none', borderRadius: 4,
                              padding: '3px 10px', color: '#fff', fontSize: 11, fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            Guardar
                          </button>
                          <button
                            onClick={() => setEditingImgId(null)}
                            style={{
                              background: '#F5F5F5', border: 'none', borderRadius: 4,
                              padding: '3px 10px', color: COLORS.textSecondary, fontSize: 11,
                              cursor: 'pointer',
                            }}
                          >
                            Cancelar
                          </button>
                        </div>
                      </div>
                    ) : (
                      img.descripcion && (
                        <div style={{ fontSize: 12, color: '#424242', marginBottom: 4 }}>{img.descripcion}</div>
                      )
                    )}
                    <div style={{ fontSize: 11, color: COLORS.textMuted, marginBottom: 4 }}>
                      por {img.subido_por_nombre}
                    </div>
                    {(user?.rol === 'ADMINISTRADOR' || img.subido_por === user?.id) && (
                      <div style={{ display: 'flex', gap: 8 }}>
                        {!isEditing && (
                          <button onClick={() => {
                            setEditingImgId(img.id);
                            setEditingImgDesc(img.descripcion || '');
                          }}
                            style={{ background: 'none', border: 'none', color: COLORS.primary, fontSize: 12, fontWeight: 600, cursor: 'pointer', padding: 0 }}>
                            Editar
                          </button>
                        )}
                        <button onClick={() => {
                          setConfirmState({
                            visible: true,
                            title: 'Eliminar Evidencia',
                            message: '¿Eliminar esta imagen de evidencia?',
                            variant: 'danger',
                            loading: false,
                            onConfirm: async () => {
                              setConfirmState(prev => ({ ...prev, loading: true }));
                              try {
                                await removeImg(img.id);
                                toast.success('Imagen eliminada');
                                setConfirmState(prev => ({ ...prev, visible: false, loading: false }));
                              } catch (err: any) {
                                toast.error(extractError(err).message);
                                setConfirmState(prev => ({ ...prev, loading: false }));
                              }
                            },
                          });
                        }}
                          style={{ background: 'none', border: 'none', color: COLORS.error, fontSize: 12, fontWeight: 600, cursor: 'pointer', padding: 0 }}>
                          Eliminar
                        </button>
                      </div>
                    )}
                  </div>
                </div>
                );
              })}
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

      </div>
        </div>

      <div style={{
        width: 280, flexShrink: 0, background: '#fff', borderRadius: 10,
        border: '1px solid #E5E7EB', padding: 20, alignSelf: 'flex-start',
        position: 'sticky', top: 0,
      }}>
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 12, fontWeight: 500, color: '#6B7280', marginBottom: 6 }}>Estado</div>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            padding: '4px 10px', borderRadius: 6,
            background: `${ESTADO_CONFIG[actividad.estado as EstadoActividad]?.color}15`,
            color: ESTADO_CONFIG[actividad.estado as EstadoActividad]?.color,
            fontSize: 13, fontWeight: 500,
          }}>
            <div style={{
              width: 6, height: 6, borderRadius: 3,
              background: ESTADO_CONFIG[actividad.estado as EstadoActividad]?.color,
            }} />
            {ESTADO_CONFIG[actividad.estado as EstadoActividad]?.label || actividad.estado}
          </div>
        </div>

        {[
          { label: 'Encargado', value: `${actividad.encargado.nombre} ${actividad.encargado.apellido}` },
          { label: 'Ubicación', value: actividad.ubicacion || 'Sin ubicación' },
          { label: 'Inicio', value: new Date(actividad.fecha_inicio).toLocaleDateString() },
          { label: 'Fin', value: actividad.fecha_fin ? new Date(actividad.fecha_fin).toLocaleDateString() : 'Sin fecha fin' },
        ].map((item) => (
          <div key={item.label} style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 12, fontWeight: 500, color: '#6B7280', marginBottom: 4 }}>{item.label}</div>
            <div style={{ fontSize: 14, fontWeight: 500, color: '#111827' }}>{item.value}</div>
          </div>
        ))}

        {actividad.trabajadores && actividad.trabajadores.length > 0 && (
          <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid #E5E7EB' }}>
            <div style={{ fontSize: 12, fontWeight: 500, color: '#6B7280', marginBottom: 8 }}>
              Trabajadores ({actividad.trabajadores.length})
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {actividad.trabajadores.slice(0, 5).map((t: any) => (
                <div key={t.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{
                    width: 24, height: 24, borderRadius: 12,
                    background: '#E5E7EB', color: '#374151',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 10, fontWeight: 500, flexShrink: 0,
                  }}>
                    {t.nombre[0]}{t.apellido[0]}
                  </div>
                  <span style={{ fontSize: 13, color: '#374151' }}>{t.nombre} {t.apellido}</span>
                </div>
              ))}
              {actividad.trabajadores.length > 5 && (
                <div style={{ fontSize: 12, color: '#9CA3AF' }}>
                  +{actividad.trabajadores.length - 5} más
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      </div>
      </div>

      <WebModal
        visible={showWorkerModal}
        title={`Agregar Trabajadores${selectedWorkers.size > 0 ? ` (${selectedWorkers.size})` : ''}`}
        onClose={() => { setShowWorkerModal(false); setSelectedWorkers(new Set()); setWorkerSearch(''); }}
        size="sm"
      >
        <div style={{ marginBottom: 12 }}>
          <div style={{ position: 'relative' }}>
            <span style={{
              position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)',
              color: COLORS.textMuted, fontSize: 13, pointerEvents: 'none',
            }}>🔍</span>
            <input
              type="text"
              placeholder="Buscar trabajador..."
              value={workerSearch}
              onChange={(e) => setWorkerSearch(e.target.value)}
              autoFocus
              style={{
                width: '100%', padding: '8px 12px 8px 32px',
                border: `1px solid ${COLORS.border}`, borderRadius: 8,
                fontSize: 13, outline: 'none', boxSizing: 'border-box',
                transition: 'border-color 0.15s',
              }}
            />
          </div>
        </div>
        <div style={{ maxHeight: 320, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
          {availableWorkers.filter((w: any) => {
            if (!workerSearch.trim()) return true;
            const q = workerSearch.toLowerCase();
            return w.nombre.toLowerCase().includes(q) ||
              w.apellido.toLowerCase().includes(q) ||
              w.email.toLowerCase().includes(q);
          }).length === 0 ? (
            <div style={{ textAlign: 'center', padding: 20, color: COLORS.textMuted, fontSize: 13 }}>
              {workerSearch ? 'No se encontraron trabajadores' : 'No hay trabajadores disponibles'}
            </div>
          ) : (
            availableWorkers.filter((w: any) => {
              if (!workerSearch.trim()) return true;
              const q = workerSearch.toLowerCase();
              return w.nombre.toLowerCase().includes(q) ||
                w.apellido.toLowerCase().includes(q) ||
                w.email.toLowerCase().includes(q);
            }).map((w: any) => {
              const isSelected = selectedWorkers.has(w.trabajador_id);
              return (
                <div
                  key={w.id}
                  onClick={() => {
                    setSelectedWorkers(prev => {
                      const next = new Set(prev);
                      if (next.has(w.trabajador_id)) next.delete(w.trabajador_id);
                      else next.add(w.trabajador_id);
                      return next;
                    });
                  }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px',
                    borderRadius: 6, cursor: 'pointer', transition: 'background 0.1s',
                    background: isSelected ? '#E3F2FD' : 'transparent',
                    border: isSelected ? `1px solid ${COLORS.primary}` : '1px solid transparent',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => {}}
                    style={{ width: 16, height: 16, cursor: 'pointer', flexShrink: 0 }}
                  />
                  <div style={{
                    width: 28, height: 28, borderRadius: 14,
                    background: COLORS.primary, color: '#fff',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontWeight: 600, fontSize: 10, flexShrink: 0,
                  }}>
                    {w.nombre[0]}{w.apellido[0]}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {w.nombre} {w.apellido}
                    </div>
                    <div style={{ fontSize: 11, color: COLORS.textMuted, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {w.email}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
        {selectedWorkers.size > 0 && (
          <div style={{
            display: 'flex', justifyContent: 'flex-end', gap: 10,
            marginTop: 12, paddingTop: 12, borderTop: `1px solid ${COLORS.borderLight}`,
          }}>
            <button
              onClick={() => { setShowWorkerModal(false); setSelectedWorkers(new Set()); setWorkerSearch(''); }}
              style={webButton.secondary}
            >
              Cancelar
            </button>
            <button
              onClick={() => {
                const ids = Array.from(selectedWorkers);
                if (ids.length === 1) assignWorker(ids[0]);
                else assignWorkerBulk(ids);
                setShowWorkerModal(false);
                setSelectedWorkers(new Set());
                setWorkerSearch('');
              }}
              style={webButton.primary}
            >
              Asignar {selectedWorkers.size} {selectedWorkers.size === 1 ? 'trabajador' : 'trabajadores'}
            </button>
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

      <ConfirmModal
        visible={showDeleteConfirm}
        title="Eliminar Actividad"
        message="¿Estás seguro de eliminar esta actividad? Esta acción no se puede deshacer."
        confirmText="Eliminar"
        variant="danger"
        loading={isDeletingActividad}
        onConfirm={() => {
          deleteActividad();
          setShowDeleteConfirm(false);
          onNavigate?.('Board');
        }}
        onCancel={() => setShowDeleteConfirm(false)}
      />

      <ConfirmModal
        visible={confirmState.visible}
        title={confirmState.title}
        message={confirmState.message}
        variant={confirmState.variant}
        loading={confirmState.loading}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState(prev => ({ ...prev, visible: false, loading: false }))}
      />
    </>
  );
}
