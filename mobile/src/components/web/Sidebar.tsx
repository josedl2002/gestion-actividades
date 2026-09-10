import React from 'react';
import { webLayout, webSidebarItem } from '../../lib/webStyles';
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
  { key: 'Board', icon: '📋', label: 'Tablero', roles: ['ADMINISTRADOR', 'ENCARGADO', 'TRABAJADOR'] },
  { key: 'Users', icon: '👥', label: 'Usuarios', roles: ['ADMINISTRADOR'] },
];

const moreItems = [
  { key: 'logout', icon: '🚪', label: 'Salir' },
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
        padding: collapsed ? '16px 0' : '16px',
        borderBottom: '1px solid rgba(255,255,255,0.1)',
        minHeight: 56,
      }}>
        {!collapsed && (
          <span style={{ fontSize: 15, fontWeight: 700, color: '#fff', whiteSpace: 'nowrap' }}>
            Gestión Actividades
          </span>
        )}
        <button
          onClick={onToggleCollapse}
          style={{
            background: 'none',
            border: 'none',
            color: 'rgba(255,255,255,0.7)',
            fontSize: 18,
            cursor: 'pointer',
            padding: '4px 8px',
            borderRadius: 4,
          }}
          title={collapsed ? 'Expandir' : 'Colapsar'}
        >
          {collapsed ? '»' : '«'}
        </button>
      </div>

      <nav style={{ flex: 1, padding: '8px 0', display: 'flex', flexDirection: 'column' }}>
        {filteredItems.map((item) => (
          <button
            key={item.key}
            style={getItemStyle(item.key, currentScreen === item.key)}
            onClick={() => onNavigate(item.key)}
            title={collapsed ? item.label : undefined}
          >
            <span style={webSidebarItem.icon}>{item.icon}</span>
            {!collapsed && <span style={webSidebarItem.label}>{item.label}</span>}
          </button>
        ))}
      </nav>

      <div style={{ padding: '8px 0', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
        {!collapsed && (
          <div style={{
            padding: '8px 16px',
            marginBottom: 4,
          }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#fff' }}>
              {user.nombre} {user.apellido}
            </div>
            <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)' }}>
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
            <span style={webSidebarItem.icon}>{item.icon}</span>
            {!collapsed && <span style={webSidebarItem.label}>{item.label}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}
