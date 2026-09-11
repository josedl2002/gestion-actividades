import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRoute, useNavigation } from '@react-navigation/native';
import { actividadesApi } from '../api/actividades';
import { COLORS } from '../lib/constants';
import { alert } from '../components/SweetAlertNative';

export default function EditActivityScreen() {
  const route = useRoute<any>();
  const navigation = useNavigation();
  const queryClient = useQueryClient();
  const activityId = route.params.id;

  const { data: actividad, isLoading } = useQuery({
    queryKey: ['actividad', activityId],
    queryFn: () => actividadesApi.getOne(activityId).then((r) => r.data),
  });

  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [ubicacion, setUbicacion] = useState('');
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');

  useEffect(() => {
    if (actividad) {
      setTitulo(actividad.titulo);
      setDescripcion(actividad.descripcion || '');
      setUbicacion(actividad.ubicacion || '');
      setFechaInicio(actividad.fecha_inicio.split('T')[0]);
      setFechaFin(actividad.fecha_fin ? actividad.fecha_fin.split('T')[0] : '');
    }
  }, [actividad]);

  const mutation = useMutation({
    mutationFn: () =>
      actividadesApi.update(activityId, {
        titulo,
        descripcion: descripcion || undefined,
        ubicacion: ubicacion || undefined,
        fecha_inicio: fechaInicio,
        fecha_fin: fechaFin || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['actividades'] });
      queryClient.invalidateQueries({ queryKey: ['actividad', activityId] });
      navigation.goBack();
    },
    onError: (err: any) => {
      alert({ type: 'error', title: 'Error', message: err.response?.data?.message?.[0] || 'No se pudo actualizar' });
    },
  });

  const handleSubmit = () => {
    if (!titulo.trim()) { alert({ type: 'warning', title: 'El título es requerido' }); return; }
    if (!fechaInicio) { alert({ type: 'warning', title: 'La fecha de inicio es requerida' }); return; }
    mutation.mutate();
  };

  if (isLoading || !actividad) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.closeBtn}>
          <Text style={styles.closeBtnText}>✕</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Editar Actividad</Text>
        <View style={{ width: 32 }} />
      </View>

      <Text style={styles.label}>Título *</Text>
      <TextInput style={styles.input} value={titulo} onChangeText={setTitulo} placeholder="Título de la actividad" />

      <Text style={styles.label}>Descripción</Text>
      <TextInput style={[styles.input, styles.textArea]} value={descripcion} onChangeText={setDescripcion} multiline numberOfLines={3} placeholder="Descripción" />

      <Text style={styles.label}>Ubicación</Text>
      <TextInput style={styles.input} value={ubicacion} onChangeText={setUbicacion} placeholder="Ej: Edificio A, Piso 3" />

      <Text style={styles.label}>Fecha inicio *</Text>
      <TextInput style={styles.input} value={fechaInicio} onChangeText={setFechaInicio} placeholder="YYYY-MM-DD" />

      <Text style={styles.label}>Fecha fin</Text>
      <TextInput style={styles.input} value={fechaFin} onChangeText={setFechaFin} placeholder="YYYY-MM-DD (opcional)" />

      <View style={styles.footer}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.cancelBtn}>
          <Text style={styles.cancelBtnText}>Cancelar</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.submitBtn, mutation.isPending && styles.buttonDisabled]}
          onPress={handleSubmit}
          disabled={mutation.isPending}
        >
          {mutation.isPending ? (
            <ActivityIndicator color={COLORS.surface} />
          ) : (
            <Text style={styles.submitBtnText}>Guardar Cambios</Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    backgroundColor: COLORS.surface,
    margin: 16,
    borderRadius: 16,
    padding: 20,
    shadowColor: COLORS.text,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 8,
    maxHeight: '90%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    fontSize: 16,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.textDark, marginBottom: 6, marginTop: 12 },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    color: COLORS.text,
  },
  textArea: { height: 80, textAlignVertical: 'top' },
  footer: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 24,
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
  },
  cancelBtnText: {
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
  submitBtn: {
    flex: 1,
    backgroundColor: COLORS.primary,
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
  },
  submitBtnText: {
    color: COLORS.surface,
    fontSize: 14,
    fontWeight: '600',
  },
  buttonDisabled: { opacity: 0.6 },
});
