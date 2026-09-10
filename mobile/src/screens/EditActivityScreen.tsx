import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRoute, useNavigation } from '@react-navigation/native';
import { actividadesApi } from '../api/actividades';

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
      Alert.alert('Error', err.response?.data?.message?.[0] || 'No se pudo actualizar');
    },
  });

  const handleSubmit = () => {
    if (!titulo.trim()) { Alert.alert('Error', 'El título es requerido'); return; }
    if (!fechaInicio) { Alert.alert('Error', 'La fecha de inicio es requerida'); return; }
    mutation.mutate();
  };

  if (isLoading || !actividad) {
    return <ActivityIndicator size="large" color="#1565C0" style={{ flex: 1, justifyContent: 'center' }} />;
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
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

      <TouchableOpacity
        style={[styles.button, mutation.isPending && styles.buttonDisabled]}
        onPress={handleSubmit}
        disabled={mutation.isPending}
      >
        {mutation.isPending ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Guardar Cambios</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  content: { padding: 20 },
  label: { fontSize: 14, fontWeight: '600', color: '#424242', marginBottom: 6, marginTop: 12 },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  textArea: { height: 80, textAlignVertical: 'top' },
  button: {
    backgroundColor: '#1565C0',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginTop: 24,
  },
  buttonDisabled: { opacity: 0.7 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
