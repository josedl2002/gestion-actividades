import React, { useState, useCallback } from 'react';
import { useUsuarios } from '../hooks/useUsuarios';
import WebModal from '../components/web/WebModal';
import ConfirmModal from '../components/web/ConfirmModal';
import Skeleton from '../components/Skeleton';
import { COLORS, ROL_CONFIG, TYPOGRAPHY, SPACE, RADIUS, TRANSITION } from '../lib/constants';
import { webForm, webButton, webTable } from '../lib/webStyles';
import { extractError } from '../lib/errorHandler';
import { validatePassword } from '../lib/passwordValidation';
import { useToast } from '../components/web/Toast';
import { useDebounce } from '../hooks/useDebounce';
import { useResponsive } from '../hooks/useResponsive';
import Icon from '../components/Icon';
import type { User } from '../types';

const ROLES = ['ADMINISTRADOR', 'ENCARGADO', 'TRABAJADOR'] as const;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PAGE_SIZE = 10;

const actionBtnBase: React.CSSProperties = {
  background: 'transparent',
  borderRadius: RADIUS.md,
  padding: `${SPACE[1] + 1}px ${SPACE[3]}px`,
  fontWeight: 500,
  fontSize: TYPOGRAPHY.sm,
  cursor: 'pointer',
  transition: `background ${TRANSITION.fast}`,
  border: 'none',
  minHeight: 32,
};

const editBtn: React.CSSProperties = {
  ...actionBtnBase,
  color: COLORS.textDark,
  border: `1px solid ${COLORS.border}`,
};

const deactivateBtn: React.CSSProperties = {
  ...actionBtnBase,
  color: COLORS.error,
  border: `1px solid ${COLORS.errorBorder}`,
};

const activateBtn: React.CSSProperties = {
  ...actionBtnBase,
  color: COLORS.success,
  border: `1px solid ${COLORS.successBorder}`,
};

export default function UsersAdminScreen() {
  const toast = useToast();
  const { isMobile } = useResponsive();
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
    else if (password) errs.password = validatePassword(password, !editingUser) || '';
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

  const handleActivate = async (u: User) => {
    try {
      await update(u.id, { activo: true });
      toast.success('Usuario activado');
    } catch (err: any) {
      toast.error(extractError(err).message);
    }
  };

  const renderUserCard = (u: User) => {
    const rolConfig = ROL_CONFIG[u.rol as keyof typeof ROL_CONFIG];
    return (
      <div key={u.id} style={{
        background: COLORS.surface,
        borderRadius: RADIUS.lg,
        border: `1px solid ${COLORS.border}`,
        padding: SPACE[4],
        marginBottom: SPACE[3],
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: SPACE[3], marginBottom: SPACE[3] }}>
          <div style={{
            width: 40, height: 40, borderRadius: 20,
            background: COLORS.primaryLight, color: COLORS.textDark,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: TYPOGRAPHY.sm, fontWeight: 500, flexShrink: 0,
          }}>
            {(u.nombre?.[0] || '')}{(u.apellido?.[0] || '')}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 500, fontSize: TYPOGRAPHY.md, color: COLORS.text }}>
              {u.nombre} {u.apellido}
            </div>
            <div style={{ fontSize: TYPOGRAPHY.sm, color: COLORS.textSecondary, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {u.email}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: SPACE[2], marginBottom: SPACE[3] }}>
          <span style={{
            padding: `2px ${SPACE[2]}px`, borderRadius: RADIUS.md, fontSize: TYPOGRAPHY.xs, fontWeight: 500,
            color: rolConfig?.color || COLORS.textSecondary,
            background: rolConfig?.bg || COLORS.borderLight,
          }}>
            {rolConfig?.label || u.rol}
          </span>
          <span style={{
            padding: `2px ${SPACE[2]}px`, borderRadius: RADIUS.md, fontSize: TYPOGRAPHY.xs, fontWeight: 500,
            color: u.activo ? COLORS.success : COLORS.error,
            background: u.activo ? COLORS.successLight : COLORS.errorLight,
          }}>
            {u.activo ? 'Activo' : 'Inactivo'}
          </span>
        </div>
        <div style={{ display: 'flex', gap: SPACE[2], flexWrap: 'wrap' }}>
          <button onClick={() => openEdit(u)} style={editBtn}>
            Editar
          </button>
          {u.activo ? (
            <button onClick={() => setDeleteTarget(u)} style={deactivateBtn}>
              Desactivar
            </button>
          ) : (
            <button onClick={() => handleActivate(u)} style={activateBtn}>
              Activar
            </button>
          )}
        </div>
      </div>
    );
  };

  const renderSkeleton = () => (
    <div style={{ background: COLORS.surface, borderRadius: RADIUS.xl, border: `1px solid ${COLORS.border}`, padding: SPACE[4] }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} style={{ display: 'flex', gap: SPACE[4], padding: `${SPACE[3] + 2}px 0`, borderBottom: i < 5 ? `1px solid ${COLORS.borderLight}` : 'none' }}>
          <Skeleton width={40} height={16} />
          <Skeleton width="25%" height={16} />
          <Skeleton width="30%" height={16} />
          <Skeleton width={80} height={16} />
        </div>
      ))}
    </div>
  );

  const renderTable = () => (
    <div style={{
      background: COLORS.surface, borderRadius: RADIUS.xl, border: `1px solid ${COLORS.border}`,
      overflow: 'hidden', flex: 1,
    }}>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: isMobile ? 600 : '100%' }}>
          <thead>
            <tr style={{ borderBottom: `1px solid ${COLORS.border}` }}>
              <th style={webTable.header}>Nombre</th>
              <th style={webTable.header}>Email</th>
              <th style={webTable.header}>Rol</th>
              <th style={webTable.header}>Estado</th>
              <th style={{ ...webTable.header, textAlign: 'center' }}>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u, idx) => {
              const rolConfig = ROL_CONFIG[u.rol as keyof typeof ROL_CONFIG];
              return (
                <tr key={u.id} style={{
                  ...webTable.row,
                  ...(idx % 2 === 0 ? webTable.rowEven : webTable.rowOdd),
                }}>
                  <td style={webTable.cell}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: SPACE[2] + 2 }}>
                      <div style={{
                        width: 32, height: 32, borderRadius: 16,
                        background: COLORS.primaryLight, color: COLORS.textDark,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: TYPOGRAPHY.xs, fontWeight: 500, flexShrink: 0,
                      }}>
                        {(u.nombre?.[0] || '')}{(u.apellido?.[0] || '')}
                      </div>
                      <span style={{ fontWeight: 500, fontSize: TYPOGRAPHY.md }}>{u.nombre} {u.apellido}</span>
                    </div>
                  </td>
                  <td style={{ ...webTable.cell, color: COLORS.textSecondary }}>{u.email}</td>
                  <td style={webTable.cell}>
                    <span style={{
                      padding: `2px ${SPACE[2]}px`, borderRadius: RADIUS.md, fontSize: TYPOGRAPHY.sm, fontWeight: 500,
                      color: rolConfig?.color || COLORS.textSecondary,
                      background: rolConfig?.bg || COLORS.borderLight,
                    }}>
                      {rolConfig?.label || u.rol}
                    </span>
                  </td>
                  <td style={webTable.cell}>
                    <span style={{
                      padding: `2px ${SPACE[2]}px`, borderRadius: RADIUS.md, fontSize: TYPOGRAPHY.sm, fontWeight: 500,
                      color: u.activo ? COLORS.success : COLORS.error,
                      background: u.activo ? COLORS.successLight : COLORS.errorLight,
                    }}>
                      {u.activo ? 'Activo' : 'Inactivo'}
                    </span>
                  </td>
                  <td style={{ ...webTable.cell, textAlign: 'center' }}>
                    <div style={{ display: 'flex', gap: SPACE[1] + 2, justifyContent: 'center' }}>
                      <button onClick={() => openEdit(u)} style={editBtn}>
                        Editar
                      </button>
                      {u.activo ? (
                        <button onClick={() => setDeleteTarget(u)} style={deactivateBtn}>
                          Desactivar
                        </button>
                      ) : (
                        <button onClick={() => handleActivate(u)} style={activateBtn}>
                          Activar
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {users.length === 0 && (
        <div style={{ textAlign: 'center', padding: SPACE[8], color: COLORS.textMuted }}>
          {search ? 'No se encontraron usuarios' : 'No hay usuarios registrados'}
        </div>
      )}
    </div>
  );

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        marginBottom: SPACE[5], gap: SPACE[3], flexWrap: 'wrap',
      }}>
        <div style={{ fontSize: TYPOGRAPHY.xl, fontWeight: 600, color: COLORS.text }}>
          Administrar Usuarios
        </div>
        <button onClick={() => { resetForm(); setShowForm(true); }} style={webButton.primary}>
          + Nuevo Usuario
        </button>
      </div>

      <div style={{ display: 'flex', gap: SPACE[3], marginBottom: SPACE[4], alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: isMobile ? '100%' : 200, maxWidth: 360 }}>
          <span style={{
            position: 'absolute', left: SPACE[3], top: '50%', transform: 'translateY(-50%)',
            pointerEvents: 'none', display: 'flex', alignItems: 'center',
          }}>
            <Icon name="search" size={16} color={COLORS.textMuted} />
          </span>
          <input
            type="text"
            placeholder="Buscar..."
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            style={{ ...webForm.input, paddingLeft: 36, width: '100%' }}
          />
        </div>
        <div style={{ fontSize: TYPOGRAPHY.base, color: COLORS.textSecondary, whiteSpace: 'nowrap' }}>
          {total} usuario{total !== 1 ? 's' : ''}
        </div>
      </div>

      {isLoading ? (
        renderSkeleton()
      ) : (
        <>
          {isMobile ? (
            <div style={{ flex: 1, overflow: 'auto' }}>
              {users.map(renderUserCard)}
              {users.length === 0 && (
                <div style={{ textAlign: 'center', padding: SPACE[8], color: COLORS.textMuted }}>
                  {search ? 'No se encontraron usuarios' : 'No hay usuarios registrados'}
                </div>
              )}
            </div>
          ) : (
            renderTable()
          )}

          {totalPages > 1 && (
            <div style={{
              display: 'flex', justifyContent: 'center', alignItems: 'center',
              gap: SPACE[2], marginTop: SPACE[4], paddingBottom: SPACE[2],
            }}>
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                style={{
                  ...webButton.secondary, padding: `${SPACE[1] + 2}px ${SPACE[3] + 2}px`, fontSize: TYPOGRAPHY.base,
                  ...(page === 1 ? webButton.disabled : {}),
                }}
              >
                ← Anterior
              </button>
              <div style={{ display: 'flex', gap: SPACE[1], alignItems: 'center', fontSize: TYPOGRAPHY.base, color: COLORS.textSecondary }}>
                <span style={{ color: COLORS.text, fontWeight: 500 }}>{page}</span>
                <span>de</span>
                <span style={{ color: COLORS.text, fontWeight: 500 }}>{totalPages}</span>
              </div>
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                style={{
                  ...webButton.secondary, padding: `${SPACE[1] + 2}px ${SPACE[3] + 2}px`, fontSize: TYPOGRAPHY.base,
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
              minLength={10}
            />
            {touched.password && errors.password && <div style={webForm.errorText}>{errors.password}</div>}
          </div>

          <div style={webForm.group}>
            <label style={webForm.label}>Rol</label>
            <div style={{ display: 'flex', gap: SPACE[2] }}>
              {ROLES.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRol(r)}
                  role="radio"
                  aria-checked={rol === r}
                  style={{
                    flex: 1, padding: `${SPACE[2] + 2}px`,
                    border: `1px solid ${rol === r ? COLORS.primary : COLORS.border}`,
                    borderRadius: RADIUS.lg, background: rol === r ? COLORS.primary : COLORS.surface,
                    color: rol === r ? COLORS.surface : COLORS.textDark,
                    fontWeight: rol === r ? 500 : 400, fontSize: TYPOGRAPHY.sm,
                    cursor: 'pointer', transition: `all ${TRANSITION.fast}`,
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
