import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { TouchableOpacity } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { confirm } from '../components/SweetAlertNative';
import LoadingScreen from '../components/LoadingScreen';
import { COLORS } from '../lib/constants';
import Icon from '../components/Icon';
import LoginScreen from '../screens/LoginScreen';
import BoardScreen from '../screens/BoardScreen';
import ActivityDetailScreen from '../screens/ActivityDetailScreen';
import CreateActivityScreen from '../screens/CreateActivityScreen';
import EditActivityScreen from '../screens/EditActivityScreen';
import UsersAdminScreen from '../screens/UsersAdminScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function BoardTabs() {
  const { user, logout } = useAuth();
  const isAdmin = user?.rol === 'ADMINISTRADOR';

  const handleLogout = async () => {
    const ok = await confirm({
      type: 'warning',
      title: 'Cerrar sesión',
      message: '¿Estás seguro que deseas salir?',
      confirmText: 'Salir',
    });
    if (ok) logout();
  };

  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textMuted,
        headerStyle: { backgroundColor: COLORS.primary },
        headerTintColor: COLORS.surface,
        headerRight: () => (
          <TouchableOpacity onPress={handleLogout} style={{ marginRight: 16, paddingVertical: 4, paddingHorizontal: 10 }}>
            <Icon name="log-out-outline" size={20} color={COLORS.surface} />
          </TouchableOpacity>
        ),
      }}
    >
      <Tab.Screen
        name="Board"
        component={BoardScreen}
        options={{
          title: 'Tablero',
          headerTitle: 'Gestión de Actividades',
          tabBarIcon: ({ color }) => <Icon name="clipboard-outline" size={22} color={color} />,
        }}
      />
      {isAdmin && (
        <Tab.Screen
          name="Users"
          component={UsersAdminScreen}
          options={{
            title: 'Usuarios',
            tabBarIcon: ({ color }) => <Icon name="people-outline" size={22} color={color} />,
          }}
        />
      )}
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { user, isLoading } = useAuth();

  if (isLoading) return <LoadingScreen />;

  return (
    <NavigationContainer>
      <Stack.Navigator>
        {!user ? (
          <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
        ) : (
          <>
            <Stack.Screen name="Main" component={BoardTabs} options={{ headerShown: false }} />
            <Stack.Screen
              name="ActivityDetail"
              component={ActivityDetailScreen}
              options={{
                title: 'Detalle de Actividad',
                headerStyle: { backgroundColor: COLORS.primary },
                headerTintColor: COLORS.surface,
              }}
            />
            <Stack.Screen
              name="CreateActivity"
              component={CreateActivityScreen}
              options={{
                title: 'Nueva Actividad',
                presentation: 'transparentModal',
                headerShown: false,
                contentStyle: { backgroundColor: 'rgba(0,0,0,0.4)' },
              }}
            />
            <Stack.Screen
              name="EditActivity"
              component={EditActivityScreen}
              options={{
                title: 'Editar Actividad',
                presentation: 'transparentModal',
                headerShown: false,
                contentStyle: { backgroundColor: 'rgba(0,0,0,0.4)' },
              }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
