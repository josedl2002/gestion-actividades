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
import { useAuth } from '../context/AuthContext';
import type { ActividadDetail, User } from '../types';

const TABS = ['Resumen', 'Personas', 'Resultados', 'Evidencia'] as const;

export default function ActivityDetailScreen() {
  const route = useRoute<any>();
  const navigation = useNavigation();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const activityId = route.params.id;
  const [activeTab, setActiveTab] = useState<typeof TABS[number]>('Resumen');
  const [newResult, setNewResult] = useState('');
  const [newObservacion, setNewObservacion] = useState('');
  const [imgDesc, setImgDesc] = useState('');
  const [showWorkerModal, setShowWorkerModal] = useState(false);
  const [assignError, setAssignError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const { data: actividad, isLoading, refetch } = useQuery({
    queryKey: ['actividad', activityId],
    queryFn: () => actividadesApi.getOne(activityId).then((r) => r.data),
  });

  const { data: allTrabajadores = [] } = useQuery({
    queryKey: ['trabajadores'],
    queryFn: () => usuariosApi.list({ rol: 'TRABAJADOR' }).then((r) => r.data),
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

  const addWorkerMutation = useMutation({
    mutationFn: (trabajadorId: number) => {
      console.log('[ASSIGN] Sending request:', { activityId, trabajadorId });
      return usuariosApi.trabajadores.assign(activityId, trabajadorId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['actividad', activityId] });
      setAssignError(null);
      setShowWorkerModal(false);
    },
    onError: (error: any) => {
      console.error('[ASSIGN] Error:', error);
      console.error('[ASSIGN] Error code:', error?.code);
      console.error('[ASSIGN] Error response:', error?.response);
      console.error('[ASSIGN] Error request:', error?.request);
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
    onError: (error: any) => {
      console.error('[REMOVE] Error:', error);
      const msg = error?.response?.data?.message || 'Error al desasignar trabajador';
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
      console.error('[UPLOAD] Error:', error);
      const msg = error?.response?.data?.message || error?.message || 'Error al subir imagen';
      setUploadError(Array.isArray(msg) ? msg[0] : msg);
    },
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
      console.error('[IMAGE PICKER] Error:', e);
      setUploadError(e?.message || 'Error al abrir selector de imágenes');
    }
  };

  const removeImgMutation = useMutation({
    mutationFn: (id: number) => imagenesApi.remove(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['actividad', activityId] }),
  });

  if (isLoading || !actividad) {
    return <ActivityIndicator size="large" color="#1565C0" style={{ flex: 1, justifyContent: 'center' }} />;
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
      <InfoRow label="Estado" value={actividad.estado} />
      <InfoRow label="Encargado" value={`${actividad.encargado.nombre} ${actividad.encargado.apellido}`} />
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
              <Text style={styles.workerAvatarText}>{t.nombre[0]}{t.apellido[0]}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.workerName}>{t.nombre} {t.apellido}</Text>
              <Text style={styles.workerEmail}>{t.email}</Text>
              <Text style={styles.workerMeta}>Asignado por: {t.asignado_por_nombre}</Text>
            </View>
            {isEncargado && (
              <TouchableOpacity
                style={styles.removeBtnWrap}
                onPress={() => {
                  const ok = window.confirm(`¿Quitar a ${t.nombre} ${t.apellido} de esta actividad?`);
                  if (ok) {
                    setAssignError(null);
                    removeWorkerMutation.mutate(t.id);
                  }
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
                <Text style={styles.modalTitle}>Agregar Trabajador</Text>
                <TouchableOpacity onPress={() => setShowWorkerModal(false)}>
                  <Text style={styles.modalClose}>✕</Text>
                </TouchableOpacity>
              </View>
              {availableWorkers.length === 0 ? (
                <Text style={styles.emptyText}>No hay trabajadores disponibles para asignar</Text>
              ) : (
                <FlatList
                  data={availableWorkers}
                  keyExtractor={(item: any) => String(item.id)}
                  renderItem={({ item }: { item: any }) => (
                    <TouchableOpacity
                      style={styles.workerSelectRow}
                      onPress={() => {
                        setAssignError(null);
                        addWorkerMutation.mutate(item.trabajador_id);
                      }}
                      disabled={addWorkerMutation.isPending}
                    >
                      <View style={styles.workerAvatar}>
                        <Text style={styles.workerAvatarText}>{item.nombre[0]}{item.apellido[0]}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.workerName}>{item.nombre} {item.apellido}</Text>
                        <Text style={styles.workerEmail}>{item.email}</Text>
                      </View>
                      {addWorkerMutation.isPending && <ActivityIndicator size="small" color="#1565C0" />}
                    </TouchableOpacity>
                  )}
                />
              )}
              {assignError ? (
                <View style={{ backgroundColor: '#FFEBEE', borderRadius: 8, padding: 12, marginTop: 8 }}>
                  <Text style={{ color: '#D32F2F', fontSize: 13, fontWeight: '500' }}>
                    {assignError}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>
        </Modal>
      </View>
    );
  };

  const renderResultados = () => (
    <View style={styles.tabContent}>
      {(user?.rol !== 'TRABAJADOR' || actividad.trabajadores.some((t: any) => t.id === user?.id)) && (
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
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.submitBtnText}>Agregar Resultado</Text>
            )}
          </TouchableOpacity>
        </View>
      )}
      {actividad.resultados?.map((r: any) => (
        <View key={r.id} style={styles.resultCard}>
          <Text style={styles.resultText}>{r.resultado}</Text>
          {r.observacion && <Text style={styles.resultObs}>{r.observacion}</Text>}
          <Text style={styles.resultMeta}>por {r.registrado_por_nombre} • {new Date(r.fecha_resultado).toLocaleString()}</Text>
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
          <ActivityIndicator color="#1565C0" />
        ) : (
          <Text style={styles.uploadBtnText}>📷 Tomar/Subir Foto</Text>
        )}
      </TouchableOpacity>
      {uploadError ? (
        <View style={{ backgroundColor: '#FFEBEE', borderRadius: 8, padding: 12, marginTop: 8, marginBottom: 8 }}>
          <Text style={{ color: '#D32F2F', fontSize: 13, fontWeight: '500' }}>
            {uploadError}
          </Text>
        </View>
      ) : null}
      <FlatList
        data={actividad.imagenes || []}
        numColumns={2}
        keyExtractor={(item: any) => String(item.id)}
        renderItem={({ item }: { item: any }) => (
          <View style={styles.imgCard}>
            <Image source={{ uri: `http://localhost:3000${item.ruta}` }} style={styles.imgThumb} />
            {item.descripcion && <Text style={styles.imgDesc}>{item.descripcion}</Text>}
            <Text style={styles.imgMeta}>por {item.subido_por_nombre}</Text>
            {(user?.rol === 'ADMINISTRADOR' || item.subido_por === user?.id) && (
              <TouchableOpacity
                onPress={() => {
                  const ok = window.confirm('¿Eliminar esta imagen?');
                  if (ok) removeImgMutation.mutate(item.id);
                }}
              >
                <Text style={styles.removeBtn}>Eliminar</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
        ListEmptyComponent={<Text style={styles.emptyText}>Sin evidencia fotográfica</Text>}
      />
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.tabBar}>
        {TABS.map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === tab && styles.tabActive]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>{tab}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <ScrollView
        style={{ flex: 1 }}
        refreshControl={<RefreshControl refreshing={false} onRefresh={refetch} />}
      >
        {activeTab === 'Resumen' && renderResumen()}
        {activeTab === 'Personas' && renderPersonas()}
        {activeTab === 'Resultados' && renderResultados()}
        {activeTab === 'Evidencia' && renderEvidencia()}
      </ScrollView>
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
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  tab: { flex: 1, paddingVertical: 14, alignItems: 'center' },
  tabActive: { borderBottomWidth: 3, borderBottomColor: '#1565C0' },
  tabText: { fontSize: 13, color: '#757575' },
  tabTextActive: { color: '#1565C0', fontWeight: '600' },
  tabContent: { padding: 16 },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },
  infoLabel: { fontSize: 14, color: '#757575', flex: 1 },
  infoValue: { fontSize: 14, color: '#212121', flex: 2, textAlign: 'right' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: '#212121' },
  addBtn: { backgroundColor: '#1565C0', borderRadius: 6, paddingHorizontal: 12, paddingVertical: 6 },
  addBtnText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  workerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    gap: 12,
  },
  workerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1565C0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  workerAvatarText: { color: '#fff', fontWeight: '600' },
  workerName: { fontSize: 14, fontWeight: '600' },
  workerEmail: { fontSize: 12, color: '#757575' },
  workerMeta: { fontSize: 11, color: '#9E9E9E' },
  removeBtnWrap: { padding: 8 },
  removeBtn: { color: '#F44336', fontSize: 18 },
  addForm: { backgroundColor: '#fff', borderRadius: 8, padding: 12, marginBottom: 16 },
  input: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 6,
    padding: 10,
    fontSize: 14,
    marginBottom: 8,
    backgroundColor: '#FAFAFA',
  },
  submitBtn: {
    backgroundColor: '#1565C0',
    borderRadius: 6,
    padding: 12,
    alignItems: 'center',
  },
  submitBtnDisabled: { opacity: 0.6 },
  submitBtnText: { color: '#fff', fontWeight: '600' },
  resultCard: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  resultText: { fontSize: 14, color: '#212121', marginBottom: 4 },
  resultObs: { fontSize: 13, color: '#757575', fontStyle: 'italic', marginBottom: 4 },
  resultMeta: { fontSize: 11, color: '#9E9E9E' },
  uploadBtn: {
    backgroundColor: '#E3F2FD',
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
    marginBottom: 12,
  },
  uploadBtnDisabled: { opacity: 0.6 },
  uploadBtnText: { color: '#1565C0', fontWeight: '600' },
  imgCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 8,
    margin: 4,
  },
  imgThumb: { width: '100%', height: 120, borderRadius: 4 },
  imgDesc: { fontSize: 12, color: '#424242', marginTop: 4 },
  imgMeta: { fontSize: 11, color: '#9E9E9E' },
  emptyText: { textAlign: 'center', color: '#999', marginTop: 20, fontSize: 14 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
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
    borderBottomColor: '#E0E0E0',
  },
  modalTitle: { fontSize: 18, fontWeight: '600', color: '#212121' },
  modalClose: { fontSize: 22, color: '#9E9E9E', padding: 4 },
  workerSelectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 4,
    gap: 12,
    backgroundColor: '#FAFAFA',
  },
});
