import React, { useState, useCallback } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import { useSweetAlert } from '../components/web/SweetAlert';
import Sidebar from '../components/web/Sidebar';
import LoadingScreen from '../components/LoadingScreen';
import LoginScreen from '../screens/LoginScreen';
import BoardScreen from '../screens/BoardScreen';
import ActivityDetailScreen from '../screens/ActivityDetailScreen';
import CreateActivityScreen from '../screens/CreateActivityScreen';
import EditActivityScreen from '../screens/EditActivityScreen';
import UsersAdminScreen from '../screens/UsersAdminScreen';
import { webLayout } from '../lib/webStyles';

const MODAL_SCREENS = ['CreateActivity', 'EditActivity'];

function MainLayout() {
  const { user, logout } = useAuth();
  const sweetAlert = useSweetAlert();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [currentScreen, setCurrentScreen] = useState('Board');
  const [screenParams, setScreenParams] = useState<any>(null);
  const [modalScreen, setModalScreen] = useState<string | null>(null);
  const [modalParams, setModalParams] = useState<any>(null);

  const handleLogout = useCallback(async () => {
    const ok = await sweetAlert.confirm({
      type: 'warning',
      title: 'Cerrar sesión',
      message: '¿Estás seguro que deseas salir?',
      confirmText: 'Salir',
    });
    if (ok) logout();
  }, [logout, sweetAlert]);

  const handleNavigate = useCallback((screen: string, params?: any) => {
    if (MODAL_SCREENS.includes(screen)) {
      setModalScreen(screen);
      setModalParams(params);
    } else {
      setCurrentScreen(screen);
      setScreenParams(params);
      setModalScreen(null);
      setModalParams(null);
    }
  }, []);

  const handleCloseModal = useCallback(() => {
    setModalScreen(null);
    setModalParams(null);
  }, []);

  const BoardAny = BoardScreen as any;
  const DetailAny = ActivityDetailScreen as any;
  const CreateAny = CreateActivityScreen as any;
  const EditAny = EditActivityScreen as any;
  const UsersAny = UsersAdminScreen as any;

  const renderBaseScreen = () => {
    switch (currentScreen) {
      case 'Board':
        return <BoardAny onNavigate={handleNavigate} />;
      case 'Users':
        return user?.rol === 'ADMINISTRADOR' ? <UsersAny onNavigate={handleNavigate} /> : null;
      case 'ActivityDetail':
        return <DetailAny route={{ params: screenParams }} onNavigate={handleNavigate} />;
      default:
        return <BoardAny onNavigate={handleNavigate} />;
    }
  };

  const renderModal = () => {
    if (!modalScreen) return null;

    switch (modalScreen) {
      case 'CreateActivity':
        return (
          <div style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            animation: 'modalFadeIn 0.2s ease-out',
          }}>
            <CreateAny onNavigate={handleCloseModal} />
          </div>
        );
      case 'EditActivity':
        return (
          <div style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            animation: 'modalFadeIn 0.2s ease-out',
          }}>
            <EditAny route={{ params: modalParams }} onNavigate={handleCloseModal} />
          </div>
        );
      default:
        return null;
    }
  };

  const getScreenTitle = () => {
    if (modalScreen === 'CreateActivity') return 'Nueva Actividad';
    if (modalScreen === 'EditActivity') return 'Editar Actividad';
    switch (currentScreen) {
      case 'Board': return 'Gestión de Actividades';
      case 'Users': return 'Administración de Usuarios';
      case 'ActivityDetail': return 'Detalle de Actividad';
      default: return 'Gestión de Actividades';
    }
  };

  const isModalOpen = !!modalScreen;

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
        <div style={{
          ...webLayout.header,
          ...(isModalOpen ? { filter: 'blur(4px)', pointerEvents: 'none' } : {}),
          transition: 'filter 0.2s ease',
        }}>
          <span style={{ fontSize: 16, fontWeight: 600 }}>
            {getScreenTitle()}
          </span>
          <div style={{ flex: 1 }} />
          <span style={{ fontSize: 13, opacity: 0.8 }}>
            {user?.nombre} {user?.apellido}
          </span>
        </div>
        <div style={{
          ...webLayout.content,
          ...(isModalOpen ? { filter: 'blur(4px)', pointerEvents: 'none' } : {}),
          transition: 'filter 0.2s ease',
        }}>
          {renderBaseScreen()}
        </div>
      </div>

      {renderModal()}

      <style>{`
        @keyframes modalFadeIn { from { opacity: 0; } to { opacity: 1; } }
      `}</style>
    </div>
  );
}

export default function AppNavigator() {
  const { user, isLoading } = useAuth();

  if (isLoading) return <LoadingScreen />;

  if (!user) {
    return (
      <NavigationContainer>
        <LoginScreen />
      </NavigationContainer>
    );
  }

  return <MainLayout />;
}
