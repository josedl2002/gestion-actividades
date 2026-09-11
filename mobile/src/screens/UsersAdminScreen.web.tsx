import React, { useState, useCallback } from 'react';
import { useUsuarios } from '../hooks/useUsuarios';
import WebModal from '../components/web/WebModal';
import ConfirmModal from '../components/web/ConfirmModal';
import Skeleton from '../components/Skeleton';
import { COLORS, ROL_CONFIG } from '../lib/constants';
import { webForm, webButton } from '../lib/webStyles';
import { extractError } from '../lib/errorHandler';
import { useToast } from '../components/web/Toast';
import { useDebounce } from '../hooks/useDebounce';
import type { User } from '../types';

const ROLES = ['ADMINISTRADOR', 'ENCARGADO', 'TRABAJADOR'] as const;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PAGE_SIZE = 10;

export default function UsersAdminScreen() {
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const { users, total, totalPages, isLoading, create, update, remove, isCreating, isUpdating } = useUsuarios({
    page,
    limit: PAGE_SIZE,
    search: debouncedSearch || undefined,
  });
  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rol, setRol] = useState<string>('TRABAJADOR');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const resetForm = () => {
    setNombre(''); setApellido(''); setEmail(''); setPassword(''); setRol('TRABAJADOR');
    setEditingUser(null); setShowForm(false); setErrors({}); setTouched({});
  };

  const openEdit = (u: User) => {
    setEditingUser(u);
    setNombre(u.nombre); setApellido(u.apellido); setEmail(u.email); setRol(u.rol);
    setPassword(''); setShowForm(true); setErrors({}); setTouched({});
  };

  const validate = useCallback(() => {
    const errs: Record<string, string> = {};
    if (!nombre.trim()) errs.nombre = 'El nombre es requerido';
    if (!apellido.trim()) errs.apellido = 'El apellido es requerido';
    if (!email.trim()) errs.email = 'El email es requerido';
    else if (!EMAIL_REGEX.test(email)) errs.email = 'Formato de email inválido';
    if (!editingUser && !password) errs.password = 'La contraseña es requerida';
    else if (password && password.length < 6) errs.password = 'Mínimo 6 caracteres';
    return errs;
  }, [nombre, apellido, email, password, editingUser]);

  const handleBlur = (field: string) => () => {
    setTouched(prev => ({ ...prev, [field]: true }));
    const errs = validate();
    setErrors(prev => ({ ...prev, [field]: errs[field] || '' }));
  };

  const getInputStyle = (field: string): React.CSSProperties => {
    const base: React.CSSProperties = { ...webForm.input };
    if (touched[field] && errors[field]) {
      return { ...base, ...webForm.errorInput };
    }
    return base;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    setTouched({ nombre: true, apellido: true, email: true, password: true });
    if (Object.keys(errs).length > 0) return;

    try {
      if (editingUser) {
        const data: any = { nombre: nombre.trim(), apellido: apellido.trim(), email: email.trim(), rol };
        if (password) data.password = password;
        await update(editingUser.id, data);
        toast.success('Usuario actualizado');
      } else {
        await create({ nombre: nombre.trim(), apellido: apellido.trim(), email: email.trim(), password, rol });
        toast.success('Usuario creado');
      }
      resetForm();
    } catch (err: any) {
      const parsed = extractError(err);
      toast.error(parsed.message);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await remove(deleteTarget.id);
      toast.success('Usuario desactivado');
      setDeleteTarget(null);
    } catch (err: any) {
      const parsed = extractError(err);
      toast.error(parsed.message);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        marginBottom: 20, gap: 12, flexWrap: 'wrap',
      }}>
        <div style={{ fontSize: 18, fontWeight: 600, color: '#111827' }}>
          Administrar Usuarios
        </div>
        <button onClick={() => { resetForm(); setShowForm(true); }} style={webButton.primary}>
          + Nuevo Usuario
        </button>
      </div>

      <div style={{ display: 'flex', gap: 12, marginBottom: 16, alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: 1, maxWidth: 360 }}>
          <span style={{
            position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)',
            color: '#9CA3AF', fontSize: 14, pointerEvents: 'none',
          }}>🔍</span>
          <input
            type="text"
            placeholder="Buscar por nombre, apellido o email..."
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            style={{ ...webForm.input, paddingLeft: 36, width: '100%' }}
          />
        </div>
        <div style={{ fontSize: 13, color: '#6B7280', whiteSpace: 'nowrap' }}>
          {total} usuario{total !== 1 ? 's' : ''}
        </div>
      </div>

      {isLoading ? (
        <div style={{ background: '#fff', borderRadius: 10, border: '1px solid #E5E7EB', padding: 16 }}>
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} style={{ display: 'flex', gap: 16, padding: '14px 0', borderBottom: i < 5 ? '1px solid #F3F4F6' : 'none' }}>
              <Skeleton width={40} height={16} />
              <Skeleton width="25%" height={16} />
              <Skeleton width="30%" height={16} />
              <Skeleton width={80} height={16} />
            </div>
          ))}
        </div>
      ) : (
        <>
          <div style={{
            background: '#fff', borderRadius: 10, border: '1px solid #E5E7EB',
            overflow: 'hidden', flex: 1,
          }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #E5E7EB' }}>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 12, fontWeight: 500, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>#</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 12, fontWeight: 500, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Nombre</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 12, fontWeight: 500, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Email</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 12, fontWeight: 500, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Rol</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 12, fontWeight: 500, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Estado</th>
                  <th style={{ padding: '12px 16px', textAlign: 'center', fontSize: 12, fontWeight: 500, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u, idx) => {
                  const rolConfig = ROL_CONFIG[u.rol as keyof typeof ROL_CONFIG];
                  return (
                    <tr key={u.id} style={{
                      borderBottom: '1px solid #F3F4F6',
                      background: idx % 2 === 0 ? '#fff' : '#F9FAFB',
                    }}>
                      <td style={{ padding: '14px 16px', fontSize: 13, color: '#9CA3AF' }}>{u.id}</td>
                      <td style={{ padding: '14px 16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{
                            width: 32, height: 32, borderRadius: 16,
                            background: '#E5E7EB', color: '#374151',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: 11, fontWeight: 500, flexShrink: 0,
                          }}>
                            {u.nombre[0]}{u.apellido[0]}
                          </div>
                          <span style={{ fontWeight: 500, fontSize: 14, color: '#111827' }}>{u.nombre} {u.apellido}</span>
                        </div>
                      </td>
                      <td style={{ padding: '14px 16px', fontSize: 13, color: '#6B7280' }}>{u.email}</td>
                      <td style={{ padding: '14px 16px' }}>
                        <span style={{
                          padding: '3px 10px', borderRadius: 6, fontSize: 12, fontWeight: 500,
                          color: rolConfig?.color || '#6B7280',
                          background: rolConfig?.bg || '#F3F4F6',
                        }}>
                          {rolConfig?.label || u.rol}
                        </span>
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        <span style={{
                          padding: '3px 10px', borderRadius: 6, fontSize: 12, fontWeight: 500,
                          color: u.activo ? '#059669' : '#DC2626',
                          background: u.activo ? '#D1FAE5' : '#FEF2F2',
                        }}>
                          {u.activo ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td style={{ padding: '14px 16px', textAlign: 'center' }}>
                        <div style={{ display: 'flex', gap: 6, justifyContent: 'center' }}>
                          <button
                            onClick={() => openEdit(u)}
                            style={{
                              background: 'transparent', border: '1px solid #E5E7EB', borderRadius: 6,
                              padding: '5px 12px', color: '#374151', fontWeight: 500,
                              fontSize: 12, cursor: 'pointer', transition: 'all 0.15s',
                            }}
                            onMouseEnter={(e) => { e.currentTarget.style.background = '#F3F4F6'; }}
                            onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
                          >
                            Editar
                          </button>
                          <button
                            onClick={() => setDeleteTarget(u)}
                            style={{
                              background: 'transparent', border: '1px solid #FECACA', borderRadius: 6,
                              padding: '5px 12px', color: '#DC2626', fontWeight: 500,
                              fontSize: 12, cursor: 'pointer', transition: 'all 0.15s',
                            }}
                            onMouseEnter={(e) => { e.currentTarget.style.background = '#FEF2F2'; }}
                            onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
                          >
                            {u.activo ? 'Desactivar' : 'Inactivo'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {users.length === 0 && (
              <div style={{ textAlign: 'center', padding: 40, color: '#9CA3AF' }}>
                {search ? 'No se encontraron usuarios' : 'No hay usuarios registrados'}
              </div>
            )}
          </div>

          {totalPages > 1 && (
            <div style={{
              display: 'flex', justifyContent: 'center', alignItems: 'center',
              gap: 8, marginTop: 16, paddingBottom: 8,
            }}>
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                style={{
                  ...webButton.secondary, padding: '6px 14px', fontSize: 13,
                  ...(page === 1 ? webButton.disabled : {}),
                }}
              >
                ← Anterior
              </button>
              <div style={{ display: 'flex', gap: 4, alignItems: 'center', fontSize: 13, color: '#6B7280' }}>
                <span style={{ color: '#111827', fontWeight: 500 }}>{page}</span>
                <span>de</span>
                <span style={{ color: '#111827', fontWeight: 500 }}>{totalPages}</span>
              </div>
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                style={{
                  ...webButton.secondary, padding: '6px 14px', fontSize: 13,
                  ...(page >= totalPages ? webButton.disabled : {}),
                }}
              >
                Siguiente →
              </button>
            </div>
          )}
        </>
      )}

      <WebModal
        visible={showForm}
        title={editingUser ? 'Editar Usuario' : 'Nuevo Usuario'}
        onClose={resetForm}
        size="md"
        loading={isCreating || isUpdating}
        footer={
          <>
            <button onClick={resetForm} style={webButton.secondary} disabled={isCreating || isUpdating}>
              Cancelar
            </button>
            <button
              onClick={handleSubmit}
              disabled={isCreating || isUpdating}
              style={{
                ...webButton.primary,
                ...(isCreating || isUpdating ? webButton.disabled : {}),
              }}
            >
              {isCreating || isUpdating ? 'Guardando...' : 'Guardar'}
            </button>
          </>
        }
      >
        <form onSubmit={handleSubmit}>
          <div style={webForm.group}>
            <label style={webForm.label}>
              Nombre<span style={webForm.requiredStar}>*</span>
            </label>
            <input
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              onBlur={handleBlur('nombre')}
              style={getInputStyle('nombre')}
              autoComplete="given-name"
            />
            {touched.nombre && errors.nombre && <div style={webForm.errorText}>{errors.nombre}</div>}
          </div>

          <div style={webForm.group}>
            <label style={webForm.label}>
              Apellido<span style={webForm.requiredStar}>*</span>
            </label>
            <input
              value={apellido}
              onChange={(e) => setApellido(e.target.value)}
              onBlur={handleBlur('apellido')}
              style={getInputStyle('apellido')}
              autoComplete="family-name"
            />
            {touched.apellido && errors.apellido && <div style={webForm.errorText}>{errors.apellido}</div>}
          </div>

          <div style={webForm.group}>
            <label style={webForm.label}>
              Email<span style={webForm.requiredStar}>*</span>
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={handleBlur('email')}
              style={getInputStyle('email')}
              autoComplete="email"
            />
            {touched.email && errors.email && <div style={webForm.errorText}>{errors.email}</div>}
          </div>

          <div style={webForm.group}>
            <label style={webForm.label}>
              {editingUser ? 'Nueva contraseña (vacía = no cambiar)' : 'Contraseña'}
              {!editingUser && <span style={webForm.requiredStar}>*</span>}
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onBlur={handleBlur('password')}
              style={getInputStyle('password')}
              autoComplete={editingUser ? 'new-password' : 'new-password'}
              minLength={6}
            />
            {touched.password && errors.password && <div style={webForm.errorText}>{errors.password}</div>}
          </div>

          <div style={webForm.group}>
            <label style={webForm.label}>Rol</label>
            <div style={{ display: 'flex', gap: 8 }}>
              {ROLES.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRol(r)}
                  style={{
                    flex: 1, padding: '10px',
                    border: `1px solid ${rol === r ? '#111827' : '#E5E7EB'}`,
                    borderRadius: 8, background: rol === r ? '#111827' : '#fff',
                    color: rol === r ? '#fff' : '#374151',
                    fontWeight: rol === r ? 500 : 400, fontSize: 12,
                    cursor: 'pointer', transition: 'all 0.15s',
                  }}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
        </form>
      </WebModal>

      <ConfirmModal
        visible={!!deleteTarget}
        title="Desactivar Usuario"
        message={`¿Estás seguro de desactivar a ${deleteTarget?.nombre} ${deleteTarget?.apellido}? El usuario no podrá iniciar sesión.`}
        confirmText="Desactivar"
        variant="danger"
        loading={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
