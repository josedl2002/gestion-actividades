import React from 'react';
import { webLayout, webSidebarItem } from '../../lib/webStyles';
import Icon from '../Icon';
import type { User } from '../../types';

interface SidebarProps {
  user: User;
  currentScreen: string;
  onNavigate: (screen: string) => void;
  onLogout: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

const menuItems = [
  { key: 'Board', icon: 'clipboard-outline' as const, label: 'Tablero', roles: ['ADMINISTRADOR', 'ENCARGADO', 'TRABAJADOR'] },
  { key: 'Users', icon: 'people-outline' as const, label: 'Usuarios', roles: ['ADMINISTRADOR'] },
];

const moreItems = [
  { key: 'logout', icon: 'log-out-outline' as const, label: 'Salir' },
];

export default function Sidebar({ user, currentScreen, onNavigate, onLogout, collapsed, onToggleCollapse }: SidebarProps) {
  const filteredItems = menuItems.filter((item) => item.roles.includes(user.rol));

  const getItemStyle = (key: string, isActive: boolean): React.CSSProperties => ({
    ...webSidebarItem.base,
    ...(isActive ? webSidebarItem.active : {}),
  });

  return (
    <div style={{ ...webLayout.sidebar, ...(collapsed ? webLayout.sidebarCollapsed : {}) }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: collapsed ? 'center' : 'space-between',
        padding: collapsed ? '20px 0' : '20px 20px',
        borderBottom: '1px solid #1F2937',
        minHeight: 64,
      }}>
        {!collapsed && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 32, height: 32, borderRadius: 8,
              background: '#374151',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Icon name="clipboard-outline" size={16} color="#F9FAFB" />
            </div>
            <span style={{ fontSize: 14, fontWeight: 600, color: '#F9FAFB', whiteSpace: 'nowrap' }}>
              Gestión Actividades
            </span>
          </div>
        )}
        <button
          onClick={onToggleCollapse}
          style={{
            background: 'none',
            border: 'none',
            color: '#6B7280',
            fontSize: 18,
            cursor: 'pointer',
            padding: '4px 8px',
            borderRadius: 6,
            transition: 'color 0.15s',
          }}
          title={collapsed ? 'Expandir' : 'Colapsar'}
        >
          <Icon name={collapsed ? 'chevron-forward' : 'chevron-back'} size={16} color="#6B7280" />
        </button>
      </div>

      <nav style={{ flex: 1, padding: '12px 0', display: 'flex', flexDirection: 'column' }}>
        {filteredItems.map((item) => (
          <button
            key={item.key}
            style={getItemStyle(item.key, currentScreen === item.key)}
            onClick={() => onNavigate(item.key)}
            title={collapsed ? item.label : undefined}
          >
            <span style={webSidebarItem.icon}>
              <Icon name={item.icon} size={18} color="currentColor" />
            </span>
            {!collapsed && <span style={webSidebarItem.label}>{item.label}</span>}
          </button>
        ))}
      </nav>

      <div style={{ padding: '8px 0', borderTop: '1px solid #1F2937' }}>
        {!collapsed && (
          <div style={{
            padding: '12px 20px',
            marginBottom: 4,
          }}>
            <div style={{ fontSize: 13, fontWeight: 500, color: '#F9FAFB' }}>
              {user.nombre} {user.apellido}
            </div>
            <div style={{ fontSize: 11, color: '#6B7280', marginTop: 2 }}>
              {user.rol}
            </div>
          </div>
        )}
        {moreItems.map((item) => (
          <button
            key={item.key}
            style={getItemStyle(item.key, false)}
            onClick={item.key === 'logout' ? onLogout : () => onNavigate(item.key)}
            title={collapsed ? item.label : undefined}
          >
            <span style={webSidebarItem.icon}>
              <Icon name={item.icon} size={18} color="currentColor" />
            </span>
            {!collapsed && <span style={webSidebarItem.label}>{item.label}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}
