import React from 'react';
import { webLayout, webSidebarItem } from '../../lib/webStyles';
import { COLORS, TYPOGRAPHY, SPACE, TRANSITION, SHADOWS, RADIUS } from '../../lib/constants';
import Icon from '../Icon';
import type { User } from '../../types';

interface SidebarProps {
  user: User;
  currentScreen: string;
  onNavigate: (screen: string) => void;
  onLogout: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  isMobile: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const menuItems = [
  { key: 'Board', icon: 'clipboard-outline' as const, label: 'Tablero', roles: ['ADMINISTRADOR', 'ENCARGADO', 'TRABAJADOR'] },
  { key: 'Users', icon: 'people-outline' as const, label: 'Usuarios', roles: ['ADMINISTRADOR'] },
];

const moreItems = [
  { key: 'logout', icon: 'log-out-outline' as const, label: 'Salir' },
];

export default function Sidebar({ user, currentScreen, onNavigate, onLogout, collapsed, onToggleCollapse, isMobile, mobileOpen, onCloseMobile }: SidebarProps) {
  const filteredItems = menuItems.filter((item) => item.roles.includes(user.rol));

  const getItemStyle = (key: string, isActive: boolean): React.CSSProperties => ({
    ...webSidebarItem.base,
    ...(isActive ? webSidebarItem.active : {}),
  });

  const handleItemClick = (key: string) => {
    if (key === 'logout') {
      onLogout();
    } else {
      onNavigate(key);
      if (isMobile) onCloseMobile();
    }
  };

  const sidebarContent = (
    <>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: collapsed && !isMobile ? 'center' : 'space-between',
        padding: collapsed && !isMobile ? `${SPACE[5]}px 0` : `${SPACE[5]}px ${SPACE[5]}px`,
        borderBottom: '1px solid rgba(255,255,255,0.1)',
        minHeight: 64,
      }}>
        {!collapsed || isMobile ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: SPACE[2] + 2 }}>
            <div style={{
              width: 32, height: 32, borderRadius: RADIUS.lg,
              background: 'rgba(255,255,255,0.15)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Icon name="clipboard-outline" size={16} color={COLORS.surface} />
            </div>
            <span style={{ fontSize: TYPOGRAPHY.md, fontWeight: 600, color: COLORS.surface, whiteSpace: 'nowrap' }}>
              Gestión Actividades
            </span>
          </div>
        ) : (
          <div style={{
            width: 32, height: 32, borderRadius: RADIUS.lg,
            background: COLORS.textDark,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto',
          }}>
            <Icon name="clipboard-outline" size={16} color={COLORS.surface} />
          </div>
        )}
        {!isMobile && (
          <button
            onClick={onToggleCollapse}
            style={{
              background: 'none',
              border: 'none',
              color: COLORS.textMuted,
              fontSize: TYPOGRAPHY.xl,
              cursor: 'pointer',
              padding: `${SPACE[1]}px ${SPACE[2]}px`,
              borderRadius: RADIUS.md,
              transition: `color ${TRANSITION.fast}`,
              minHeight: 36,
              minWidth: 36,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
            title={collapsed ? 'Expandir' : 'Colapsar'}
          >
            <Icon name={collapsed ? 'chevron-forward' : 'chevron-back'} size={16} color={COLORS.textMuted} />
          </button>
        )}
        {isMobile && (
          <button
            onClick={onCloseMobile}
            style={{
              background: 'none',
              border: 'none',
              color: COLORS.textMuted,
              fontSize: TYPOGRAPHY.xl,
              cursor: 'pointer',
              padding: `${SPACE[1]}px ${SPACE[2]}px`,
              borderRadius: RADIUS.md,
              minHeight: 36,
              minWidth: 36,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon name="close" size={18} color={COLORS.textMuted} />
          </button>
        )}
      </div>

      <nav style={{ flex: 1, padding: `${SPACE[3]}px 0`, display: 'flex', flexDirection: 'column' }} aria-label="Navegación principal">
        {filteredItems.map((item) => (
          <button
            key={item.key}
            style={getItemStyle(item.key, currentScreen === item.key)}
            onClick={() => handleItemClick(item.key)}
            title={collapsed && !isMobile ? item.label : undefined}
            aria-current={currentScreen === item.key ? 'page' : undefined}
          >
            <span style={webSidebarItem.icon}>
              <Icon name={item.icon} size={18} color="currentColor" />
            </span>
            {(!collapsed || isMobile) && <span style={webSidebarItem.label}>{item.label}</span>}
          </button>
        ))}
      </nav>

      <div style={{ padding: `${SPACE[2]}px 0`, borderTop: `1px solid ${COLORS.surfaceDark}` }}>
        {(!collapsed || isMobile) && (
          <div style={{
            padding: `${SPACE[3]}px ${SPACE[5]}px`,
            marginBottom: SPACE[1],
          }}>
            <div style={{ fontSize: TYPOGRAPHY.base, fontWeight: 500, color: COLORS.surface }}>
              {user.nombre} {user.apellido}
            </div>
            <div style={{ fontSize: TYPOGRAPHY.xs, color: COLORS.textMuted, marginTop: 2 }}>
              {user.rol}
            </div>
          </div>
        )}
        {moreItems.map((item) => (
          <button
            key={item.key}
            style={getItemStyle(item.key, false)}
            onClick={() => handleItemClick(item.key)}
            title={collapsed && !isMobile ? item.label : undefined}
          >
            <span style={webSidebarItem.icon}>
              <Icon name={item.icon} size={18} color="currentColor" />
            </span>
            {(!collapsed || isMobile) && <span style={webSidebarItem.label}>{item.label}</span>}
          </button>
        ))}
      </div>
    </>
  );

  if (isMobile) {
    return (
      <>
        {mobileOpen && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              background: COLORS.overlay,
              zIndex: 999,
              animation: 'overlayFadeIn 0.2s ease-out',
            }}
            onClick={onCloseMobile}
          />
        )}
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          bottom: 0,
          width: 260,
          background: COLORS.primary,
          color: COLORS.background,
          display: 'flex',
          flexDirection: 'column',
          zIndex: 1000,
          transform: mobileOpen ? 'translateX(0)' : 'translateX(-100%)',
          transition: `transform ${TRANSITION.normal} ease`,
          boxShadow: mobileOpen ? SHADOWS.xl : 'none',
        }}>
          {sidebarContent}
        </div>
        <style>{`
          @keyframes overlayFadeIn { from { opacity: 0; } to { opacity: 1; } }
        `}</style>
      </>
    );
  }

  return (
    <div style={{ ...webLayout.sidebar, ...(collapsed ? webLayout.sidebarCollapsed : {}) }}>
      {sidebarContent}
    </div>
  );
}
