import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigation } from '@react-navigation/native';
import { actividadesApi } from '../api/actividades';
import { COLORS } from '../lib/constants';
import { alert } from '../components/SweetAlertNative';

export default function CreateActivityScreen() {
  const navigation = useNavigation();
  const queryClient = useQueryClient();
  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [ubicacion, setUbicacion] = useState('');
  const [fechaInicio, setFechaInicio] = useState(new Date().toISOString().split('T')[0]);
  const [fechaFin, setFechaFin] = useState('');

  const mutation = useMutation({
    mutationFn: () =>
      actividadesApi.create({
        titulo,
        descripcion: descripcion || undefined,
        ubicacion: ubicacion || undefined,
        fecha_inicio: fechaInicio,
        fecha_fin: fechaFin || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['actividades'] });
      navigation.goBack();
    },
    onError: (err: any) => {
      alert({ type: 'error', title: 'Error', message: err.response?.data?.message?.[0] || 'No se pudo crear' });
    },
  });

  const handleSubmit = () => {
    if (!titulo.trim()) { alert({ type: 'warning', title: 'El título es requerido' }); return; }
    if (!fechaInicio) { alert({ type: 'warning', title: 'La fecha de inicio es requerida' }); return; }
    if (fechaFin && new Date(fechaFin) < new Date(fechaInicio)) {
      alert({ type: 'warning', title: 'La fecha fin no puede ser anterior a la inicio' });
      return;
    }
    mutation.mutate();
  };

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
        <Text style={styles.title}>Nueva Actividad</Text>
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
            <Text style={styles.submitBtnText}>Crear Actividad</Text>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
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
