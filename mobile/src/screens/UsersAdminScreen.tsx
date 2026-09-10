import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  TextInput,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { usuariosApi } from '../api/usuarios';
import type { User } from '../types';

export default function UsersAdminScreen() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rol, setRol] = useState('TRABAJADOR');

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['usuarios'],
    queryFn: () => usuariosApi.list().then((r) => r.data),
  });

  const createMutation = useMutation({
    mutationFn: () => usuariosApi.create({ nombre, apellido, email, password, rol }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['usuarios'] });
      resetForm();
    },
    onError: (err: any) => Alert.alert('Error', err.response?.data?.message?.[0] || 'Error'),
  });

  const updateMutation = useMutation({
    mutationFn: () => {
      if (!editingUser) return Promise.resolve();
      const data: any = { nombre, apellido, email, rol };
      if (password) data.password = password;
      return usuariosApi.update(editingUser.id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['usuarios'] });
      resetForm();
    },
    onError: (err: any) => Alert.alert('Error', err.response?.data?.message?.[0] || 'Error'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => usuariosApi.remove(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['usuarios'] }),
  });

  const resetForm = () => {
    setNombre(''); setApellido(''); setEmail(''); setPassword(''); setRol('TRABAJADOR');
    setEditingUser(null); setShowForm(false);
  };

  const openEdit = (u: User) => {
    setEditingUser(u);
    setNombre(u.nombre); setApellido(u.apellido); setEmail(u.email); setRol(u.rol);
    setPassword(''); setShowForm(true);
  };

  const ROLES = ['ADMINISTRADOR', 'ENCARGADO', 'TRABAJADOR'] as const;

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.addBtn} onPress={() => { resetForm(); setShowForm(true); }}>
        <Text style={styles.addBtnText}>+ Nuevo Usuario</Text>
      </TouchableOpacity>

      {isLoading ? <ActivityIndicator size="large" color="#1565C0" style={{ marginTop: 20 }} /> : (
        <FlatList
          data={users}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{item.nombre[0]}{item.apellido[0]}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{item.nombre} {item.apellido}</Text>
                  <Text style={styles.email}>{item.email}</Text>
                  <Text style={[styles.rol, { color: item.rol === 'ADMINISTRADOR' ? '#F44336' : item.rol === 'ENCARGADO' ? '#FF9800' : '#4CAF50' }]}>
                    {item.rol}
                  </Text>
                </View>
              </View>
              <View style={styles.cardActions}>
                <TouchableOpacity style={styles.editBtn} onPress={() => openEdit(item)}>
                  <Text style={styles.editBtnText}>Editar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.deleteBtn}
                  onPress={() => {
                    Alert.alert('Desactivar', `¿Desactivar a ${item.nombre}?`, [
                      { text: 'Cancelar' },
                      { text: 'Desactivar', style: 'destructive', onPress: () => deleteMutation.mutate(item.id) },
                    ]);
                  }}
                >
                  <Text style={styles.deleteBtnText}>{item.activo ? 'Desactivar' : 'Inactivo'}</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}

      <Modal visible={showForm} animationType="slide">
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>{editingUser ? 'Editar Usuario' : 'Nuevo Usuario'}</Text>
          <TextInput style={styles.input} placeholder="Nombre" value={nombre} onChangeText={setNombre} />
          <TextInput style={styles.input} placeholder="Apellido" value={apellido} onChangeText={setApellido} />
          <TextInput style={styles.input} placeholder="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
          <TextInput style={styles.input} placeholder={editingUser ? 'Nueva contraseña (vacía = no cambiar)' : 'Contraseña'} value={password} onChangeText={setPassword} secureTextEntry />

          <Text style={{ fontSize: 14, fontWeight: '600', marginTop: 12, marginBottom: 8 }}>Rol</Text>
          <View style={styles.rolRow}>
            {ROLES.map((r) => (
              <TouchableOpacity
                key={r}
                style={[styles.rolChip, rol === r && styles.rolChipActive]}
                onPress={() => setRol(r)}
              >
                <Text style={[styles.rolText, rol === r && styles.rolTextActive]}>{r}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.modalActions}>
            <TouchableOpacity style={styles.cancelBtn} onPress={resetForm}>
              <Text style={styles.cancelBtnText}>Cancelar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.saveBtn}
              onPress={() => editingUser ? updateMutation.mutate() : createMutation.mutate()}
            >
              <Text style={styles.saveBtnText}>Guardar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5', padding: 12 },
  addBtn: { backgroundColor: '#1565C0', borderRadius: 8, padding: 14, alignItems: 'center', marginBottom: 12 },
  addBtnText: { color: '#fff', fontWeight: '600', fontSize: 15 },
  card: { backgroundColor: '#fff', borderRadius: 8, padding: 14, marginBottom: 10, elevation: 1 },
  cardHeader: { flexDirection: 'row', gap: 12, marginBottom: 10 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#1565C0', justifyContent: 'center', alignItems: 'center' },
  avatarText: { color: '#fff', fontWeight: '600' },
  name: { fontSize: 15, fontWeight: '600' },
  email: { fontSize: 13, color: '#757575' },
  rol: { fontSize: 12, fontWeight: '600', marginTop: 2 },
  cardActions: { flexDirection: 'row', gap: 12 },
  editBtn: { backgroundColor: '#E3F2FD', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 4 },
  editBtnText: { color: '#1565C0', fontWeight: '600', fontSize: 13 },
  deleteBtn: { backgroundColor: '#FFEBEE', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 4 },
  deleteBtnText: { color: '#F44336', fontWeight: '600', fontSize: 13 },
  modalContent: { flex: 1, padding: 20, paddingTop: 60, backgroundColor: '#F5F5F5' },
  modalTitle: { fontSize: 22, fontWeight: 'bold', marginBottom: 20, color: '#212121' },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#E0E0E0', borderRadius: 8, padding: 12, fontSize: 16, marginBottom: 10 },
  rolRow: { flexDirection: 'row', gap: 8 },
  rolChip: { flex: 1, padding: 10, borderRadius: 6, backgroundColor: '#E0E0E0', alignItems: 'center' },
  rolChipActive: { backgroundColor: '#1565C0' },
  rolText: { fontSize: 12, color: '#333' },
  rolTextActive: { color: '#fff', fontWeight: '600' },
  modalActions: { flexDirection: 'row', gap: 12, marginTop: 24 },
  cancelBtn: { flex: 1, padding: 14, borderRadius: 8, backgroundColor: '#E0E0E0', alignItems: 'center' },
  cancelBtnText: { color: '#333', fontWeight: '600' },
  saveBtn: { flex: 1, padding: 14, borderRadius: 8, backgroundColor: '#1565C0', alignItems: 'center' },
  saveBtnText: { color: '#fff', fontWeight: '600' },
});
