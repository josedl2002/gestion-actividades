import React, { useState } from 'react';
import { useUsuarios } from '../hooks/useUsuarios';
import WebModal from '../components/web/WebModal';
import { COLORS, ROL_CONFIG } from '../lib/constants';
import { webForm, webButton } from '../lib/webStyles';
import type { User } from '../types';

const ROLES = ['ADMINISTRADOR', 'ENCARGADO', 'TRABAJADOR'] as const;

export default function UsersAdminScreen() {
  const { users, isLoading, create, update, remove, isCreating, isUpdating } = useUsuarios();
  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rol, setRol] = useState<string>('TRABAJADOR');
  const [error, setError] = useState('');

  const resetForm = () => {
    setNombre(''); setApellido(''); setEmail(''); setPassword(''); setRol('TRABAJADOR');
    setEditingUser(null); setShowForm(false); setError('');
  };

  const openEdit = (u: User) => {
    setEditingUser(u);
    setNombre(u.nombre); setApellido(u.apellido); setEmail(u.email); setRol(u.rol);
    setPassword(''); setShowForm(true); setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre.trim() || !apellido.trim() || !email.trim()) {
      setError('Nombre, apellido y email son requeridos');
      return;
    }
    if (!editingUser && !password) {
      setError('La contraseña es requerida para nuevos usuarios');
      return;
    }

    try {
      if (editingUser) {
        const data: any = { nombre, apellido, email, rol };
        if (password) data.password = password;
        await update(editingUser.id, data);
      } else {
        await create({ nombre, apellido, email, password, rol });
      }
      resetForm();
    } catch (err: any) {
      setError(err.response?.data?.message?.[0] || 'Error al guardar');
    }
  };

  const handleDelete = async (user: User) => {
    if (window.confirm(`¿Desactivar a ${user.nombre}?`)) {
      await remove(user.id);
    }
  };

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
      }}>
        <div style={{ fontSize: 20, fontWeight: 700, color: COLORS.text }}>
          Administrar Usuarios
        </div>
        <button
          onClick={() => { resetForm(); setShowForm(true); }}
          style={webButton.primary}
        >
          + Nuevo Usuario
        </button>
      </div>

      {isLoading ? (
        <div style={{ textAlign: 'center', padding: 40, color: COLORS.textSecondary }}>
          Cargando usuarios...
        </div>
      ) : (
        <div style={{
          background: '#fff',
          borderRadius: 10,
          border: `1px solid ${COLORS.border}`,
          overflow: 'hidden',
        }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: `2px solid ${COLORS.border}` }}>
                <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: 13, fontWeight: 600, color: COLORS.textSecondary }}>#</th>
                <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: 13, fontWeight: 600, color: COLORS.textSecondary }}>Nombre</th>
                <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: 13, fontWeight: 600, color: COLORS.textSecondary }}>Email</th>
                <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: 13, fontWeight: 600, color: COLORS.textSecondary }}>Rol</th>
                <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: 13, fontWeight: 600, color: COLORS.textSecondary }}>Estado</th>
                <th style={{ padding: '14px 16px', textAlign: 'center', fontSize: 13, fontWeight: 600, color: COLORS.textSecondary }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} style={{ borderBottom: `1px solid ${COLORS.borderLight}` }}>
                  <td style={{ padding: '12px 16px', fontSize: 13, color: COLORS.textSecondary }}>{u.id}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{
                        width: 32,
                        height: 32,
                        borderRadius: 16,
                        background: COLORS.primary,
                        color: '#fff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 11,
                        fontWeight: 600,
                        flexShrink: 0,
                      }}>
                        {u.nombre[0]}{u.apellido[0]}
                      </div>
                      <span style={{ fontWeight: 600, fontSize: 14 }}>{u.nombre} {u.apellido}</span>
                    </div>
                  </td>
                  <td style={{ padding: '12px 16px', fontSize: 13, color: COLORS.textSecondary }}>{u.email}</td>
                  <td style={{ padding: '12px 16px' }}>
                    <span style={{
                      padding: '3px 10px',
                      borderRadius: 12,
                      fontSize: 11,
                      fontWeight: 600,
                      color: '#fff',
                      background: ROL_CONFIG[u.rol as keyof typeof ROL_CONFIG]?.color || '#999',
                    }}>
                      {u.rol}
                    </span>
                  </td>
                  <td style={{ padding: '12px 16px' }}>
                    <span style={{
                      padding: '3px 10px',
                      borderRadius: 12,
                      fontSize: 11,
                      fontWeight: 600,
                      color: u.activo ? COLORS.success : COLORS.error,
                      background: u.activo ? '#E8F5E9' : COLORS.errorLight,
                    }}>
                      {u.activo ? 'Activo' : 'Inactivo'}
                    </span>
                  </td>
                  <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                    <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
                      <button
                        onClick={() => openEdit(u)}
                        style={{
                          background: '#E3F2FD',
                          border: 'none',
                          borderRadius: 4,
                          padding: '5px 12px',
                          color: COLORS.primary,
                          fontWeight: 600,
                          fontSize: 12,
                          cursor: 'pointer',
                        }}
                      >
                        Editar
                      </button>
                      <button
                        onClick={() => handleDelete(u)}
                        style={{
                          background: COLORS.errorLight,
                          border: 'none',
                          borderRadius: 4,
                          padding: '5px 12px',
                          color: COLORS.error,
                          fontWeight: 600,
                          fontSize: 12,
                          cursor: 'pointer',
                        }}
                      >
                        {u.activo ? 'Desactivar' : 'Inactivo'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {users.length === 0 && (
            <div style={{ textAlign: 'center', padding: 40, color: COLORS.textMuted }}>
              No hay usuarios registrados
            </div>
          )}
        </div>
      )}

      <WebModal
        visible={showForm}
        title={editingUser ? 'Editar Usuario' : 'Nuevo Usuario'}
        onClose={resetForm}
        maxWidth={500}
        footer={
          <>
            <button onClick={resetForm} style={webButton.secondary}>
              Cancelar
            </button>
            <button
              onClick={handleSubmit}
              disabled={isCreating || isUpdating}
              style={{
                ...webButton.primary,
                opacity: isCreating || isUpdating ? 0.6 : 1,
              }}
            >
              {isCreating || isUpdating ? 'Guardando...' : 'Guardar'}
            </button>
          </>
        }
      >
        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 14 }}>
            <label style={webForm.label}>Nombre</label>
            <input value={nombre} onChange={(e) => setNombre(e.target.value)} style={webForm.input} />
          </div>
          <div style={{ marginBottom: 14 }}>
            <label style={webForm.label}>Apellido</label>
            <input value={apellido} onChange={(e) => setApellido(e.target.value)} style={webForm.input} />
          </div>
          <div style={{ marginBottom: 14 }}>
            <label style={webForm.label}>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={webForm.input}
            />
          </div>
          <div style={{ marginBottom: 14 }}>
            <label style={webForm.label}>
              {editingUser ? 'Nueva contraseña (vacía = no cambiar)' : 'Contraseña'}
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={webForm.input}
            />
          </div>
          <div style={{ marginBottom: 14 }}>
            <label style={webForm.label}>Rol</label>
            <div style={{ display: 'flex', gap: 8 }}>
              {ROLES.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRol(r)}
                  style={{
                    flex: 1,
                    padding: '10px',
                    border: `1px solid ${rol === r ? COLORS.primary : COLORS.border}`,
                    borderRadius: 6,
                    background: rol === r ? COLORS.primary : '#fff',
                    color: rol === r ? '#fff' : COLORS.text,
                    fontWeight: rol === r ? 600 : 400,
                    fontSize: 12,
                    cursor: 'pointer',
                    transition: 'all 0.15s',
                  }}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div style={{
              background: COLORS.errorLight,
              border: `1px solid ${COLORS.errorBorder}`,
              borderRadius: 8,
              padding: 12,
              marginBottom: 16,
              color: '#C62828',
              fontSize: 13,
            }}>
              {error}
            </div>
          )}
        </form>
      </WebModal>
    </div>
  );
}
