import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  TextInput,
  FlatList,
  Image,
  RefreshControl,
  Modal,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRoute, useNavigation } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { actividadesApi } from '../api/actividades';
import { resultadosApi } from '../api/resultados';
import { imagenesApi } from '../api/imagenes';
import { usuariosApi } from '../api/usuarios';
import { historialApi } from '../api/historial';
import type { HistorialEntry } from '../types';
import { useAuth } from '../context/AuthContext';
import { confirm, alert } from '../components/SweetAlertNative';
import { getBaseUrl } from '../api/client';
import { ESTADO_CONFIG, COLORS } from '../lib/constants';
import Icon from '../components/Icon';
import type { ActividadDetail, Resultado, EstadoActividad } from '../types';

const TABS = ['Resumen', 'Personas', 'Resultados', 'Evidencia', 'Historial'] as const;

export default function ActivityDetailScreen() {
  const route = useRoute<any>();
  const navigation = useNavigation();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const activityId = route.params.id;
  const [activeTab, setActiveTab] = useState<typeof TABS[number]>('Resumen');
  const [newResult, setNewResult] = useState('');
  const [newObservacion, setNewObservacion] = useState('');
  const [editingResult, setEditingResult] = useState<Resultado | null>(null);
  const [editResultText, setEditResultText] = useState('');
  const [editResultObs, setEditResultObs] = useState('');
  const [imgDesc, setImgDesc] = useState('');
  const [editingImgId, setEditingImgId] = useState<number | null>(null);
  const [editingImgDesc, setEditingImgDesc] = useState('');
  const [showWorkerModal, setShowWorkerModal] = useState(false);
  const [assignError, setAssignError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [selectedWorkers, setSelectedWorkers] = useState<Set<number>>(new Set());
  const [workerSearch, setWorkerSearch] = useState('');

  const { data: actividad, isLoading, refetch } = useQuery({
    queryKey: ['actividad', activityId],
    queryFn: () => actividadesApi.getOne(activityId).then((r) => r.data),
  });

  const { data: historial = [], isLoading: loadingHistorial } = useQuery({
    queryKey: ['historial', activityId],
    queryFn: () => historialApi.list(activityId).then((r) => r.data),
    enabled: activeTab === 'Historial',
  });

  const { data: allTrabajadores = [] } = useQuery({
    queryKey: ['trabajadores'],
    queryFn: () => usuariosApi.list({ rol: 'TRABAJADOR', limit: 100 }).then((r) => r.data.data ?? r.data),
    enabled: showWorkerModal,
  });

  const resultMutation = useMutation({
    mutationFn: (data: { resultado: string; observacion?: string }) =>
      resultadosApi.create(activityId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['actividad', activityId] });
      setNewResult('');
      setNewObservacion('');
    },
  });

  const updateResultMutation = useMutation({
    mutationFn: ({ resultadoId, data }: { resultadoId: number; data: Partial<{ resultado: string; observacion: string }> }) =>
      resultadosApi.update(activityId, resultadoId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['actividad', activityId] });
      setEditingResult(null);
    },
  });

  const deleteResultMutation = useMutation({
    mutationFn: (resultadoId: number) => resultadosApi.delete(activityId, resultadoId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['actividad', activityId] });
    },
  });

  const addWorkerMutation = useMutation({
    mutationFn: (trabajadorId: number) =>
      usuariosApi.trabajadores.assign(activityId, trabajadorId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['actividad', activityId] });
      setAssignError(null);
      setShowWorkerModal(false);
    },
    onError: (error: any) => {
      const msg = error?.response?.data?.message || 'Error al asignar trabajador';
      setAssignError(Array.isArray(msg) ? msg[0] : msg);
    },
  });

  const removeWorkerMutation = useMutation({
    mutationFn: (trabajadorId: number) => usuariosApi.trabajadores.remove(activityId, trabajadorId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['actividad', activityId] });
      setAssignError(null);
    },
  });

  const deleteActividadMutation = useMutation({
    mutationFn: () => actividadesApi.delete(activityId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['actividades'] });
      queryClient.invalidateQueries({ queryKey: ['estadisticas'] });
      navigation.goBack();
    },
  });

  const assignBulkMutation = useMutation({
    mutationFn: (trabajadorIds: number[]) =>
      usuariosApi.trabajadores.assignBulk(activityId, trabajadorIds),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['actividad', activityId] });
      setAssignError(null);
      setSelectedWorkers(new Set());
      setShowWorkerModal(false);
    },
    onError: (error: any) => {
      const msg = error?.response?.data?.message || 'Error al asignar trabajadores';
      setAssignError(Array.isArray(msg) ? msg[0] : msg);
    },
  });

  const uploadMutation = useMutation({
    mutationFn: ({ uri, descripcion }: { uri: string; descripcion?: string }) =>
      imagenesApi.uploadWithFormData(activityId, uri, descripcion),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['actividad', activityId] });
      setImgDesc('');
      setUploadError(null);
    },
    onError: (error: any) => {
      const msg = error?.response?.data?.message || error?.message || 'Error al subir imagen';
      setUploadError(Array.isArray(msg) ? msg[0] : msg);
    },
  });

  const removeImgMutation = useMutation({
    mutationFn: (id: number) => imagenesApi.remove(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['actividad', activityId] }),
  });

  const handlePickImage = async () => {
    setUploadError(null);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.8,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      uploadMutation.mutate({ uri: asset.uri, descripcion: imgDesc || undefined });
    } catch (e: any) {
      setUploadError(e?.message || 'Error al abrir selector de imágenes');
    }
  };

  if (isLoading || !actividad) {
    return <ActivityIndicator size="large" color={COLORS.primary} style={{ flex: 1, justifyContent: 'center' }} />;
  }

  const isEncargado = user?.rol === 'ENCARGADO' || user?.rol === 'ADMINISTRADOR';
  const assignedIds = (actividad.trabajadores || []).map((t: any) => t.id);
  const availableWorkers = allTrabajadores.filter((w: any) => w.trabajador_id && !assignedIds.includes(w.trabajador_id));

  const renderResumen = () => (
    <View style={styles.tabContent}>
      <InfoRow label="Título" value={actividad.titulo} />
      <InfoRow label="Descripción" value={actividad.descripcion || 'Sin descripción'} />
      <InfoRow label="Ubicación" value={actividad.ubicacion || 'Sin ubicación'} />
      <InfoRow label="Fecha inicio" value={new Date(actividad.fecha_inicio).toLocaleDateString()} />
      <InfoRow label="Fecha fin" value={actividad.fecha_fin ? new Date(actividad.fecha_fin).toLocaleDateString() : 'Sin fecha fin'} />
      <InfoRow label="Estado" value={ESTADO_CONFIG[actividad.estado]?.label || actividad.estado} />
      <InfoRow label="Encargado" value={`${actividad.encargado.nombre} ${actividad.encargado.apellido}`} />
      {isEncargado && (
        <TouchableOpacity
          style={[styles.submitBtn, { backgroundColor: COLORS.error, marginTop: 16 }]}
          onPress={() => setShowDeleteConfirm(true)}
        >
          <Text style={styles.submitBtnText}>Eliminar Actividad</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  const renderPersonas = () => {
    const workers = actividad.trabajadores || [];
    return (
      <View style={styles.tabContent}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Asignados ({workers.length})</Text>
          {isEncargado && (
            <TouchableOpacity style={styles.addBtn} onPress={() => { setAssignError(null); setShowWorkerModal(true); }}>
              <Text style={styles.addBtnText}>+ Agregar</Text>
            </TouchableOpacity>
          )}
        </View>
        {workers.map((t: any) => (
           <View key={t.id} style={styles.workerRow}>
             <View style={styles.workerAvatar}>
               <Text style={styles.workerAvatarText}>{t.nombre?.[0] || '?'}{t.apellido?.[0] || '?'}</Text>
             </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.workerName}>{t.nombre} {t.apellido}</Text>
              <Text style={styles.workerEmail}>{t.email}</Text>
              <Text style={styles.workerMeta}>Asignado por: {t.asignado_por_nombre}</Text>
            </View>
            {isEncargado && (
              <TouchableOpacity
                style={styles.removeBtnWrap}
                onPress={async () => {
                  const ok = await confirm({ type: 'danger', title: 'Quitar Trabajador', message: `¿Quitar a ${t.nombre} ${t.apellido}?`, confirmText: 'Quitar' });
                  if (ok) removeWorkerMutation.mutate(t.id);
                }}
              >
                <Text style={styles.removeBtn}>✕</Text>
              </TouchableOpacity>
            )}
          </View>
        ))}
        {workers.length === 0 && <Text style={styles.emptyText}>Sin trabajadores asignados</Text>}

        <Modal visible={showWorkerModal} animationType="slide" transparent>
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  Agregar Trabajadores{selectedWorkers.size > 0 ? ` (${selectedWorkers.size})` : ''}
                </Text>
                <TouchableOpacity onPress={() => { setShowWorkerModal(false); setSelectedWorkers(new Set()); setWorkerSearch(''); }}>
                  <Text style={styles.modalClose}>✕</Text>
                </TouchableOpacity>
              </View>

              <View style={{ marginBottom: 10 }}>
                <TextInput
                  style={{
                    backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.border,
                    borderRadius: 8, padding: 10, fontSize: 14,
                  }}
                  placeholder="Buscar trabajador..."
                  value={workerSearch}
                  onChangeText={setWorkerSearch}
                  autoCapitalize="none"
                />
              </View>

              {(() => {
                const filtered = availableWorkers.filter((w: any) => {
                  if (!workerSearch.trim()) return true;
                  const q = workerSearch.toLowerCase();
                  return (w.nombre || '').toLowerCase().includes(q) ||
                    (w.apellido || '').toLowerCase().includes(q) ||
                    (w.email || '').toLowerCase().includes(q);
                });
                if (filtered.length === 0) {
                  return <Text style={styles.emptyText}>{workerSearch ? 'No se encontraron trabajadores' : 'No hay trabajadores disponibles'}</Text>;
                }
                return (
                  <FlatList
                    data={filtered}
                    keyExtractor={(item: any) => String(item.id)}
                    renderItem={({ item }: { item: any }) => {
                      const isSelected = selectedWorkers.has(item.trabajador_id);
                      return (
                        <TouchableOpacity
                          style={[styles.workerSelectRow, isSelected && { backgroundColor: COLORS.primaryLight, borderColor: COLORS.primary }]}
                          onPress={() => {
                            setSelectedWorkers(prev => {
                              const next = new Set(prev);
                              if (next.has(item.trabajador_id)) next.delete(item.trabajador_id);
                              else next.add(item.trabajador_id);
                              return next;
                            });
                          }}
                         >
                           <View style={[styles.workerAvatar, { width: 32, height: 32, borderRadius: 16 }, isSelected && { backgroundColor: COLORS.primary }]}>
                             <Text style={[styles.workerAvatarText, { fontSize: 11 }]}>{item.nombre?.[0] || '?'}{item.apellido?.[0] || '?'}</Text>
                           </View>
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.workerName, { fontSize: 14 }]}>{item.nombre} {item.apellido}</Text>
                            <Text style={[styles.workerEmail, { fontSize: 11 }]}>{item.email}</Text>
                          </View>
                          <View style={[styles.checkbox, isSelected && styles.checkboxChecked]}>
                            {isSelected && <Text style={styles.checkmark}>✓</Text>}
                          </View>
                        </TouchableOpacity>
                      );
                    }}
                  />
                );
              })()}

              {assignError && (
                <View style={{ backgroundColor: COLORS.errorLight, borderRadius: 8, padding: 12, marginTop: 8 }}>
                  <Text style={{ color: COLORS.error, fontSize: 13 }}>{assignError}</Text>
                </View>
              )}
              {selectedWorkers.size > 0 && (
                <TouchableOpacity
                  style={[styles.submitBtn, { marginTop: 12 }]}
                  onPress={() => {
                    assignBulkMutation.mutate(Array.from(selectedWorkers));
                    setWorkerSearch('');
                  }}
                  disabled={assignBulkMutation.isPending}
                >
                  {assignBulkMutation.isPending ? (
                    <ActivityIndicator color={COLORS.surface} />
                  ) : (
                    <Text style={styles.submitBtnText}>
                      Asignar {selectedWorkers.size} {selectedWorkers.size === 1 ? 'trabajador' : 'trabajadores'}
                    </Text>
                  )}
                </TouchableOpacity>
              )}
            </View>
          </View>
        </Modal>
      </View>
    );
  };

  const renderResultados = () => (
    <View style={styles.tabContent}>
      <View style={styles.addForm}>
        <TextInput
          style={styles.input}
          placeholder="Resultado *"
          value={newResult}
          onChangeText={setNewResult}
          multiline
        />
        <TextInput
          style={styles.input}
          placeholder="Observación (opcional)"
          value={newObservacion}
          onChangeText={setNewObservacion}
          multiline
        />
        <TouchableOpacity
          style={[styles.submitBtn, (!newResult.trim() || resultMutation.isPending) && styles.submitBtnDisabled]}
          onPress={() => {
            if (!newResult.trim()) return;
            resultMutation.mutate({ resultado: newResult, observacion: newObservacion || undefined });
          }}
          disabled={!newResult.trim() || resultMutation.isPending}
        >
          {resultMutation.isPending ? (
            <ActivityIndicator color={COLORS.surface} />
          ) : (
            <Text style={styles.submitBtnText}>Agregar Resultado</Text>
          )}
        </TouchableOpacity>
      </View>

      {editingResult && (
        <View style={styles.addForm}>
          <Text style={{ fontWeight: '600', marginBottom: 8 }}>Editando resultado</Text>
          <TextInput
            style={styles.input}
            value={editResultText}
            onChangeText={setEditResultText}
            multiline
          />
          <TextInput
            style={styles.input}
            placeholder="Observación"
            value={editResultObs}
            onChangeText={setEditResultObs}
            multiline
          />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TouchableOpacity
              style={[styles.submitBtn, { flex: 1 }]}
              onPress={() => {
                if (!editResultText.trim()) return;
                updateResultMutation.mutate({
                  resultadoId: editingResult.id,
                  data: { resultado: editResultText, observacion: editResultObs || undefined },
                });
              }}
            >
              <Text style={styles.submitBtnText}>Guardar</Text>
            </TouchableOpacity>
            <TouchableOpacity
                style={[styles.submitBtn, { flex: 1, backgroundColor: COLORS.textMuted }]}
              onPress={() => setEditingResult(null)}
            >
              <Text style={styles.submitBtnText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {actividad.resultados?.map((r: any) => (
        <View key={r.id} style={styles.resultCard}>
          <Text style={styles.resultText}>{r.resultado}</Text>
          {r.observacion && <Text style={styles.resultObs}>{r.observacion}</Text>}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={styles.resultMeta}>por {r.registrado_por_nombre} • {new Date(r.fecha_resultado).toLocaleString()}</Text>
            {(user?.rol === 'ADMINISTRADOR' || r.registrado_por === user?.id) && (
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TouchableOpacity onPress={() => {
                  setEditingResult(r);
                  setEditResultText(r.resultado);
                  setEditResultObs(r.observacion || '');
                }}>
                    <Text style={{ color: COLORS.primary, fontSize: 12, fontWeight: '600' }}>Editar</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={async () => {
                  const ok = await confirm({ type: 'danger', title: 'Eliminar Resultado', message: '¿Eliminar resultado?', confirmText: 'Eliminar' });
                  if (ok) deleteResultMutation.mutate(r.id);
                }}>
                  <Text style={{ color: COLORS.error, fontSize: 12, fontWeight: '600' }}>Eliminar</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      ))}
      {(!actividad.resultados || actividad.resultados.length === 0) && (
        <Text style={styles.emptyText}>Sin resultados registrados</Text>
      )}
    </View>
  );

  const renderEvidencia = () => (
    <View style={styles.tabContent}>
      <TouchableOpacity
        style={[styles.uploadBtn, uploadMutation.isPending && styles.uploadBtnDisabled]}
        onPress={handlePickImage}
        disabled={uploadMutation.isPending}
      >
        {uploadMutation.isPending ? (
          <ActivityIndicator color={COLORS.primary} />
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon name="camera" size={16} color={COLORS.surface} />
            <Text style={styles.uploadBtnText}>Tomar/Subir Foto</Text>
          </View>
        )}
      </TouchableOpacity>
      {uploadError && (
        <View style={{ backgroundColor: COLORS.errorLight, borderRadius: 8, padding: 12, marginBottom: 8 }}>
          <Text style={{ color: COLORS.error, fontSize: 13 }}>{uploadError}</Text>
        </View>
      )}
      <FlatList
        data={actividad.imagenes || []}
        numColumns={2}
        keyExtractor={(item: any) => String(item.id)}
        renderItem={({ item }: { item: any }) => {
          const isEditing = editingImgId === item.id;
          return (
          <View style={styles.imgCard}>
            <Image source={{ uri: `${getBaseUrl()}${item.ruta}` }} style={styles.imgThumb} />
            {isEditing ? (
              <View style={{ marginTop: 4 }}>
                <TextInput
                  style={{
                    backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.primary,
                    borderRadius: 4, padding: 6, fontSize: 12,
                  }}
                  value={editingImgDesc}
                  onChangeText={setEditingImgDesc}
                  placeholder="Descripción..."
                  autoFocus
                />
                <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}>
                  <TouchableOpacity
                    style={{ backgroundColor: COLORS.primary, borderRadius: 4, paddingHorizontal: 10, paddingVertical: 4 }}
                    onPress={async () => {
                      try {
                        await imagenesApi.update(item.id, editingImgDesc);
                        queryClient.invalidateQueries({ queryKey: ['actividad', activityId] });
                        alert({ type: 'success', title: 'Descripción actualizada' });
                        setEditingImgId(null);
                      } catch (err: any) {
                        alert({ type: 'error', title: 'Error', message: err.response?.data?.message?.[0] || 'Error al guardar' });
                      }
                    }}
                  >
                    <Text style={{ color: COLORS.surface, fontSize: 11, fontWeight: '600' }}>Guardar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={{ backgroundColor: COLORS.background, borderRadius: 4, paddingHorizontal: 10, paddingVertical: 4 }}
                    onPress={() => setEditingImgId(null)}
                  >
                    <Text style={{ color: COLORS.textSecondary, fontSize: 11 }}>Cancelar</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              item.descripcion && <Text style={styles.imgDesc}>{item.descripcion}</Text>
            )}
            <Text style={styles.imgMeta}>por {item.subido_por_nombre}</Text>
            {(user?.rol === 'ADMINISTRADOR' || item.subido_por === user?.id) && (
              <View style={{ flexDirection: 'row', gap: 10 }}>
                {!isEditing && (
                  <TouchableOpacity onPress={() => {
                    setEditingImgId(item.id);
                    setEditingImgDesc(item.descripcion || '');
                  }}>
                  <Text style={{ color: COLORS.primary, fontSize: 12, fontWeight: '600' }}>Editar</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity onPress={async () => {
                  const ok = await confirm({ type: 'danger', title: 'Eliminar Evidencia', message: '¿Eliminar imagen?', confirmText: 'Eliminar' });
                  if (ok) removeImgMutation.mutate(item.id);
                }}>
                  <Text style={styles.removeBtn}>Eliminar</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
          );
        }}
        ListEmptyComponent={<Text style={styles.emptyText}>Sin evidencia fotográfica</Text>}
      />
    </View>
  );

  const renderHistorial = () => (
    <View style={styles.tabContent}>
      {loadingHistorial ? (
        <ActivityIndicator size="small" color={COLORS.primary} />
      ) : historial.length === 0 ? (
        <Text style={styles.emptyText}>Sin cambios registrados</Text>
      ) : (
        historial.map((h: HistorialEntry) => (
          <View key={h.id} style={styles.workerRow}>
            <View style={styles.workerAvatar}>
              <Text style={styles.workerAvatarText}>
                {h.usuario_nombre.split(' ').map((n: string) => n[0]).join('').slice(0, 2)}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.workerName}>
                {h.usuario_nombre} cambió de{' '}
                <Text style={{ color: (ESTADO_CONFIG as any)[h.estado_anterior]?.color }}>
                  {(ESTADO_CONFIG as any)[h.estado_anterior]?.label || h.estado_anterior}
                </Text>
                {' '}a{' '}
                <Text style={{ color: (ESTADO_CONFIG as any)[h.estado_nuevo]?.color }}>
                  {(ESTADO_CONFIG as any)[h.estado_nuevo]?.label || h.estado_nuevo}
                </Text>
              </Text>
              {h.motivo && (
                <Text style={{ fontSize: 13, color: COLORS.textSecondary, fontStyle: 'italic', marginTop: 4 }}>
                  Motivo: {h.motivo}
                </Text>
              )}
              <Text style={styles.workerMeta}>{new Date(h.created_at).toLocaleString()}</Text>
            </View>
          </View>
        ))
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        style={styles.tabBar}
        showsHorizontalScrollIndicator={false}
      >
        {TABS.map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === tab && styles.tabActive]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
              {tab}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      <ScrollView
        style={{ flex: 1 }}
        refreshControl={<RefreshControl refreshing={false} onRefresh={refetch} />}
      >
        {activeTab === 'Resumen' && renderResumen()}
        {activeTab === 'Personas' && renderPersonas()}
        {activeTab === 'Resultados' && renderResultados()}
        {activeTab === 'Evidencia' && renderEvidencia()}
        {activeTab === 'Historial' && renderHistorial()}
      </ScrollView>

      <Modal visible={showDeleteConfirm} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { margin: 20, marginTop: 'auto', marginBottom: 'auto' }]}>
            <Text style={styles.modalTitle}>Eliminar Actividad</Text>
            <Text style={{ fontSize: 14, color: COLORS.textSecondary, marginBottom: 20 }}>
              ¿Estás seguro de eliminar esta actividad? Esta acción no se puede deshacer.
            </Text>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <TouchableOpacity
              style={[styles.submitBtn, { flex: 1, backgroundColor: COLORS.textMuted }]}
                onPress={() => setShowDeleteConfirm(false)}
              >
                <Text style={styles.submitBtnText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.submitBtn, { flex: 1, backgroundColor: COLORS.error }]}
                onPress={() => {
                  deleteActividadMutation.mutate();
                  setShowDeleteConfirm(false);
                }}
                disabled={deleteActividadMutation.isPending}
              >
                {deleteActividadMutation.isPending ? (
                  <ActivityIndicator color={COLORS.surface} />
                ) : (
                  <Text style={styles.submitBtnText}>Eliminar</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  tab: { paddingVertical: 14, paddingHorizontal: 16, alignItems: 'center' },
  tabActive: { borderBottomWidth: 3, borderBottomColor: COLORS.primary },
  tabText: { fontSize: 13, color: COLORS.textSecondary },
  tabTextActive: { color: COLORS.primary, fontWeight: '600' },
  tabContent: { padding: 16 },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  infoLabel: { fontSize: 14, color: COLORS.textSecondary, flex: 1 },
  infoValue: { fontSize: 14, color: COLORS.text, flex: 2, textAlign: 'right' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: COLORS.text },
  addBtn: { backgroundColor: COLORS.primary, borderRadius: 6, paddingHorizontal: 12, paddingVertical: 6 },
  addBtnText: { color: COLORS.surface, fontSize: 13, fontWeight: '600' },
  workerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    gap: 12,
  },
  workerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  workerAvatarText: { color: COLORS.surface, fontWeight: '600' },
  workerName: { fontSize: 14, fontWeight: '600' },
  workerEmail: { fontSize: 12, color: COLORS.textSecondary },
  workerMeta: { fontSize: 11, color: COLORS.textMuted },
  removeBtnWrap: { padding: 8 },
  removeBtn: { color: COLORS.error, fontSize: 18 },
  addForm: { backgroundColor: COLORS.surface, borderRadius: 8, padding: 12, marginBottom: 16 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 6,
    padding: 10,
    fontSize: 14,
    marginBottom: 8,
    backgroundColor: COLORS.background,
  },
  submitBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 6,
    padding: 12,
    alignItems: 'center',
  },
  submitBtnDisabled: { opacity: 0.6 },
  submitBtnText: { color: COLORS.surface, fontWeight: '600' },
  resultCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  resultText: { fontSize: 14, color: COLORS.text, marginBottom: 4 },
  resultObs: { fontSize: 13, color: COLORS.textSecondary, fontStyle: 'italic', marginBottom: 4 },
  resultMeta: { fontSize: 11, color: COLORS.textMuted },
  uploadBtn: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
    marginBottom: 12,
  },
  uploadBtnDisabled: { opacity: 0.6 },
  uploadBtnText: { color: COLORS.primary, fontWeight: '600' },
  imgCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 8,
    padding: 8,
    margin: 4,
  },
  imgThumb: { width: '100%', height: 120, borderRadius: 4 },
  imgDesc: { fontSize: 12, color: COLORS.text, marginTop: 4 },
  imgMeta: { fontSize: 11, color: COLORS.textMuted },
  emptyText: { textAlign: 'center', color: COLORS.textMuted, marginTop: 20, fontSize: 14 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    maxHeight: '60%',
    padding: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalTitle: { fontSize: 18, fontWeight: '600', color: COLORS.text },
  modalClose: { fontSize: 22, color: COLORS.textMuted, padding: 4 },
  workerSelectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 4,
    gap: 12,
    backgroundColor: COLORS.background,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  checkmark: {
    color: COLORS.surface,
    fontSize: 14,
    fontWeight: '700',
  },
});
