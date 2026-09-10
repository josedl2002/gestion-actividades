import React, { useState, useCallback } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/web/Sidebar';
import LoginScreen from '../screens/LoginScreen';
import BoardScreen from '../screens/BoardScreen';
import ActivityDetailScreen from '../screens/ActivityDetailScreen';
import CreateActivityScreen from '../screens/CreateActivityScreen';
import UsersAdminScreen from '../screens/UsersAdminScreen';
import { webLayout } from '../lib/webStyles';

function MainLayout() {
  const { user, logout } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [currentScreen, setCurrentScreen] = useState('Board');
  const [screenParams, setScreenParams] = useState<any>(null);

  const handleLogout = useCallback(() => {
    if (window.confirm('¿Estás seguro que deseas salir?')) {
      logout();
    }
  }, [logout]);

  const handleNavigate = useCallback((screen: string, params?: any) => {
    setCurrentScreen(screen);
    setScreenParams(params);
  }, []);

  const BoardScreenAny = BoardScreen as any;
  const ActivityDetailScreenAny = ActivityDetailScreen as any;
  const CreateActivityScreenAny = CreateActivityScreen as any;
  const UsersAdminScreenAny = UsersAdminScreen as any;

  const renderScreen = () => {
    switch (currentScreen) {
      case 'Board':
        return <BoardScreenAny onNavigate={handleNavigate} />;
      case 'Users':
        return user?.rol === 'ADMINISTRADOR' ? <UsersAdminScreenAny /> : null;
      case 'ActivityDetail':
        return <ActivityDetailScreenAny route={{ params: screenParams }} onNavigate={handleNavigate} />;
      case 'CreateActivity':
        return <CreateActivityScreenAny onNavigate={handleNavigate} />;
      default:
        return <BoardScreenAny onNavigate={handleNavigate} />;
    }
  };

  return (
    <div style={webLayout.container}>
      <Sidebar
        user={user!}
        currentScreen={currentScreen}
        onNavigate={handleNavigate}
        onLogout={handleLogout}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
      />
      <div style={webLayout.main}>
        <div style={webLayout.header}>
          <button
            onClick={() => { setCurrentScreen('Board'); setScreenParams(null); }}
            style={{
              background: 'none',
              border: 'none',
              color: '#fff',
              fontSize: 18,
              cursor: 'pointer',
              padding: '4px 8px',
            }}
          >
            ←
          </button>
          <span style={{ fontSize: 16, fontWeight: 600 }}>
            {currentScreen === 'Board' && 'Gestión de Actividades'}
            {currentScreen === 'Users' && 'Administración de Usuarios'}
            {currentScreen === 'ActivityDetail' && 'Detalle de Actividad'}
            {currentScreen === 'CreateActivity' && 'Nueva Actividad'}
          </span>
          <div style={{ flex: 1 }} />
          <span style={{ fontSize: 13, opacity: 0.8 }}>
            {user?.nombre} {user?.apellido}
          </span>
        </div>
        <div style={webLayout.content}>
          {renderScreen()}
        </div>
      </div>
    </div>
  );
}

export default function AppNavigator() {
  const { user, isLoading } = useAuth();

  if (isLoading) return null;

  if (!user) {
    return (
      <NavigationContainer>
        <LoginScreen />
      </NavigationContainer>
    );
  }

  return <MainLayout />;
}
