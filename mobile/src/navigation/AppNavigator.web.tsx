import React, { useState, useCallback } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/web/Sidebar';
import LoginScreen from '../screens/LoginScreen';
import BoardScreen from '../screens/BoardScreen';
import ActivityDetailScreen from '../screens/ActivityDetailScreen';
import CreateActivityScreen from '../screens/CreateActivityScreen';
import EditActivityScreen from '../screens/EditActivityScreen';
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

  const renderScreen = () => {
    const BoardAny = BoardScreen as any;
    const DetailAny = ActivityDetailScreen as any;
    const CreateAny = CreateActivityScreen as any;
    const EditAny = EditActivityScreen as any;
    const UsersAny = UsersAdminScreen as any;

    switch (currentScreen) {
      case 'Board':
        return <BoardAny onNavigate={handleNavigate} />;
      case 'Users':
        return user?.rol === 'ADMINISTRADOR' ? <UsersAny onNavigate={handleNavigate} /> : null;
      case 'ActivityDetail':
        return <DetailAny route={{ params: screenParams }} onNavigate={handleNavigate} />;
      case 'CreateActivity':
        return <CreateAny onNavigate={handleNavigate} />;
      case 'EditActivity':
        return <EditAny route={{ params: screenParams }} onNavigate={handleNavigate} />;
      default:
        return <BoardAny onNavigate={handleNavigate} />;
    }
  };

  const getScreenTitle = () => {
    switch (currentScreen) {
      case 'Board': return 'Gestión de Actividades';
      case 'Users': return 'Administración de Usuarios';
      case 'ActivityDetail': return 'Detalle de Actividad';
      case 'CreateActivity': return 'Nueva Actividad';
      case 'EditActivity': return 'Editar Actividad';
      default: return 'Gestión de Actividades';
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
            {getScreenTitle()}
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
