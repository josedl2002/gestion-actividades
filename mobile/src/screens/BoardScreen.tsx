import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
  Modal,
  TextInput,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigation } from '@react-navigation/native';
import { actividadesApi } from '../api/actividades';
import { useAuth } from '../context/AuthContext';
import { confirm } from '../components/SweetAlertNative';
import { COLORS, ESTADO_CONFIG, WORKER_FLOW } from '../lib/constants';
import Icon from '../components/Icon';
import type { Actividad, EstadoActividad } from '../types';

const COLUMNS: { key: EstadoActividad; label: string; color: string }[] = [
  { key: 'PENDIENTE', label: ESTADO_CONFIG.PENDIENTE.label, color: ESTADO_CONFIG.PENDIENTE.color },
  { key: 'EN_PROCESO', label: ESTADO_CONFIG.EN_PROCESO.label, color: ESTADO_CONFIG.EN_PROCESO.color },
  { key: 'COMPLETADA', label: ESTADO_CONFIG.COMPLETADA.label, color: ESTADO_CONFIG.COMPLETADA.color },
  { key: 'CANCELADA', label: ESTADO_CONFIG.CANCELADA.label, color: ESTADO_CONFIG.CANCELADA.color },
];

const ESTADO_LABELS: Record<EstadoActividad, string> = {
  PENDIENTE: 'Pendiente',
  EN_PROCESO: 'En Proceso',
  COMPLETADA: 'Completada',
  CANCELADA: 'Cancelada',
};

export default function BoardScreen() {
  const { user } = useAuth();
  const navigation = useNavigation<any>();
  const queryClient = useQueryClient();
  const [selectedEstado, setSelectedEstado] = useState<EstadoActividad | null>(null);
  const [showEstadoModal, setShowEstadoModal] = useState(false);
  const [selectedActividad, setSelectedActividad] = useState<Actividad | null>(null);
  const [estadoError, setEstadoError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [motivo, setMotivo] = useState('');

  const isEncargado = user?.rol === 'ENCARGADO' || user?.rol === 'ADMINISTRADOR';

  const { data: response, isLoading, refetch } = useQuery({
    queryKey: ['actividades', search],
    queryFn: () => actividadesApi.list(search ? { search } : undefined).then((r) => r.data),
  });

  const actividades = response?.data || [];

  const estadoMutation = useMutation({
    mutationFn: ({ id, estado, motivo }: { id: number; estado: string; motivo?: string }) =>
      actividadesApi.updateEstado(id, estado, motivo),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['actividades'] });
      queryClient.invalidateQueries({ queryKey: ['actividad', variables.id] });
      setShowEstadoModal(false);
      setSelectedActividad(null);
      setEstadoError(null);
      setMotivo('');
    },
    onError: (error: any) => {
      const msg = error?.response?.data?.message || 'Error al cambiar estado';
      setEstadoError(Array.isArray(msg) ? msg[0] : msg);
    },
  });

  const filteredActividades = selectedEstado
    ? actividades.filter((a) => a.estado === selectedEstado)
    : actividades;

  const getAvailableStates = (actividad: Actividad): EstadoActividad[] => {
    if (['COMPLETADA', 'CANCELADA'].includes(actividad.estado)) return [];
    if (user?.rol === 'TRABAJADOR') {
      return [...WORKER_FLOW[actividad.estado]];
    }
    return COLUMNS.filter((c) => c.key !== actividad.estado).map((c) => c.key);
  };

  const handleOpenEstadoModal = (actividad: Actividad) => {
    setSelectedActividad(actividad);
    setShowEstadoModal(true);
  };

  const handleConfirmEstado = async (newEstado: EstadoActividad) => {
    if (!selectedActividad) return;
    setEstadoError(null);
    const requiresMotivo = newEstado === 'CANCELADA' || newEstado === 'COMPLETADA';
    if (requiresMotivo && !motivo.trim()) {
      setEstadoError('El motivo es requerido para este cambio de estado');
      return;
    }
    const ok = await confirm({
      type: 'info',
      title: 'Cambiar Estado',
      message: `¿Cambiar estado de "${selectedActividad.titulo}" a ${ESTADO_LABELS[newEstado]}?`,
      confirmText: 'Cambiar',
    });
    if (ok) {
      estadoMutation.mutate({ id: selectedActividad.id, estado: newEstado, motivo: motivo.trim() || undefined });
    }
  };

  const isOverdue = (actividad: Actividad): boolean => {
    if (!actividad.fecha_fin) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const fechaFin = new Date(actividad.fecha_fin);
    fechaFin.setHours(0, 0, 0, 0);
    return fechaFin < today && actividad.estado !== 'COMPLETADA' && actividad.estado !== 'CANCELADA';
  };

  const getDaysOverdue = (actividad: Actividad): number => {
    if (!actividad.fecha_fin) return 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const fechaFin = new Date(actividad.fecha_fin);
    fechaFin.setHours(0, 0, 0, 0);
    const diff = today.getTime() - fechaFin.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  };

  const renderCard = (actividad: Actividad) => {
    const available = getAvailableStates(actividad);
    const estadoActual = COLUMNS.find((c) => c.key === actividad.estado);
    const overdue = isOverdue(actividad);

    return (
      <TouchableOpacity
        key={actividad.id}
        style={[styles.card, overdue && styles.cardOverdue]}
        onPress={() => navigation.navigate('ActivityDetail', { id: actividad.id })}
      >
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle} numberOfLines={1}>{actividad.titulo}</Text>
          <View style={[styles.estadoBadge, { backgroundColor: estadoActual?.color || COLORS.textMuted }]}>
            <Text style={styles.estadoBadgeText}>{estadoActual?.label}</Text>
          </View>
        </View>
        {overdue && (
          <View style={styles.overdueBadge}>
            <Icon name="warning" size={14} color={COLORS.error} />
            <Text style={styles.overdueText}>
              {getDaysOverdue(actividad)} días atrasada
            </Text>
          </View>
        )}
        {actividad.ubicacion && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 2 }}>
            <Icon name="location" size={14} color={COLORS.textSecondary} />
            <Text style={styles.cardLocation} numberOfLines={1}>{actividad.ubicacion}</Text>
          </View>
        )}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 8 }}>
          <Icon name="calendar" size={14} color={COLORS.textMuted} />
          <Text style={styles.cardDate}>
            {new Date(actividad.fecha_inicio).toLocaleDateString()}
            {actividad.fecha_fin ? ` - ${new Date(actividad.fecha_fin).toLocaleDateString()}` : ''}
          </Text>
        </View>
        {actividad.trabajadores.length > 0 && (
          <View style={styles.avatarRow}>
            {actividad.trabajadores.slice(0, 3).map((t) => (
              <View key={t.id} style={styles.avatar}>
                <Text style={styles.avatarText}>{t.nombre?.[0] || '?'}{t.apellido?.[0] || '?'}</Text>
              </View>
            ))}
            {actividad.trabajadores.length > 3 && (
              <Text style={styles.moreText}>+{actividad.trabajadores.length - 3}</Text>
            )}
          </View>
        )}
        {available.length > 0 && (
          <TouchableOpacity
            style={styles.changeEstadoBtn}
            onPress={() => handleOpenEstadoModal(actividad)}
          >
            <Text style={styles.changeEstadoBtnText}>Cambiar estado →</Text>
          </TouchableOpacity>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar actividades..."
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <View style={styles.filterRow}>
        <TouchableOpacity
          style={[styles.filterChip, !selectedEstado && styles.filterChipActive]}
          onPress={() => setSelectedEstado(null)}
        >
          <Text style={[styles.filterText, !selectedEstado && styles.filterTextActive]}>Todas</Text>
        </TouchableOpacity>
        {COLUMNS.map((col) => (
          <TouchableOpacity
            key={col.key}
            style={[styles.filterChip, selectedEstado === col.key && { backgroundColor: col.color }]}
            onPress={() => setSelectedEstado(selectedEstado === col.key ? null : col.key)}
          >
            <Text style={[styles.filterText, selectedEstado === col.key && styles.filterTextActive]}>
              {col.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {isLoading ? (
        <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 40 }} />
      ) : (
        <ScrollView
          style={styles.scrollView}
          refreshControl={<RefreshControl refreshing={false} onRefresh={refetch} />}
        >
          {filteredActividades.length === 0 ? (
            <Text style={styles.emptyText}>No hay actividades</Text>
          ) : (
            filteredActividades.map(renderCard)
          )}
        </ScrollView>
      )}

      {isEncargado && (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => navigation.navigate('CreateActivity')}
        >
          <Text style={styles.fabText}>+</Text>
        </TouchableOpacity>
      )}

      <Modal visible={showEstadoModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Cambiar estado</Text>
              <TouchableOpacity onPress={() => setShowEstadoModal(false)}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>
            {selectedActividad && (
              <Text style={styles.modalSubtitle}>{selectedActividad.titulo}</Text>
            )}
            {selectedActividad && getAvailableStates(selectedActividad).map((estado) => {
              const col = COLUMNS.find((c) => c.key === estado);
              const requiresMotivo = estado === 'CANCELADA' || estado === 'COMPLETADA';
              return (
                <View key={estado}>
                  <TouchableOpacity
                    style={[styles.estadoOption, { borderLeftColor: col?.color, borderLeftWidth: 4 }]}
                    onPress={() => handleConfirmEstado(estado)}
                    disabled={estadoMutation.isPending}
                  >
                    <View style={[styles.estadoDot, { backgroundColor: col?.color }]} />
                    <Text style={styles.estadoOptionText}>{col?.label}</Text>
                    {requiresMotivo && <Text style={{ fontSize: 10, color: COLORS.textMuted }}>*requiere motivo</Text>}
                    {estadoMutation.isPending && <ActivityIndicator size="small" color={COLORS.primary} />}
                  </TouchableOpacity>
                </View>
              );
            })}
            <View style={{ marginTop: 8 }}>
              <TextInput
                style={styles.motivoInput}
                placeholder="Motivo (opcional, requerido para Cancelar/Completar)"
                value={motivo}
                onChangeText={setMotivo}
                multiline
                numberOfLines={2}
              />
            </View>
            {estadoError ? (
              <View style={{ backgroundColor: COLORS.errorLight, borderRadius: 8, padding: 12, marginTop: 8 }}>
                <Text style={{ color: COLORS.error, fontSize: 13, fontWeight: '500' }}>
                  {estadoError}
                </Text>
              </View>
            ) : null}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  searchContainer: { padding: 12, paddingBottom: 0 },
  searchInput: {
    backgroundColor: COLORS.surface,
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterRow: {
    flexDirection: 'row',
    padding: 12,
    gap: 8,
    flexWrap: 'wrap',
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: COLORS.border,
  },
  filterChipActive: { backgroundColor: COLORS.primary },
  filterText: { fontSize: 12, color: COLORS.textDark },
  filterTextActive: { color: COLORS.surface, fontWeight: '600' },
  scrollView: { flex: 1, padding: 12 },
  emptyText: { textAlign: 'center', color: COLORS.textMuted, marginTop: 40, fontSize: 16 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 8,
    padding: 14,
    marginBottom: 10,
    elevation: 2,
    shadowColor: COLORS.text,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  cardOverdue: {
    borderLeftWidth: 4,
    borderLeftColor: COLORS.error,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  cardTitle: { fontSize: 16, fontWeight: '600', color: COLORS.text, flex: 1, marginRight: 8 },
  estadoBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  estadoBadgeText: { color: COLORS.surface, fontSize: 11, fontWeight: '600' },
  overdueBadge: {
    backgroundColor: COLORS.errorLight,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginBottom: 6,
  },
  overdueText: { color: COLORS.error, fontSize: 12, fontWeight: '600', flex: 1 },
  cardLocation: { fontSize: 13, color: COLORS.textSecondary, flex: 1 },
  cardDate: { fontSize: 12, color: COLORS.textMuted, flex: 1 },
  avatarRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 8 },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { color: COLORS.surface, fontSize: 10, fontWeight: '600' },
  moreText: { fontSize: 12, color: COLORS.textSecondary, marginLeft: 4 },
  changeEstadoBtn: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  changeEstadoBtnText: { color: COLORS.primary, fontSize: 13, fontWeight: '600' },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 6,
  },
  fabText: { color: COLORS.surface, fontSize: 28, lineHeight: 30 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 16,
    paddingBottom: 32,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  modalTitle: { fontSize: 18, fontWeight: '600', color: COLORS.text },
  modalClose: { fontSize: 22, color: COLORS.textMuted, padding: 4 },
  modalSubtitle: { fontSize: 14, color: COLORS.textSecondary, marginBottom: 16 },
  estadoOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 8,
    marginBottom: 8,
    backgroundColor: COLORS.background,
    gap: 12,
  },
  estadoDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  estadoOptionText: { fontSize: 16, fontWeight: '500', color: COLORS.text, flex: 1 },
  motivoInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 10,
    fontSize: 13,
    backgroundColor: COLORS.background,
    minHeight: 50,
    textAlignVertical: 'top',
  },
});
