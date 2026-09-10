import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text, TouchableOpacity } from 'react-native';
import { useAuth } from '../context/AuthContext';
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

  const handleLogout = () => {
    const confirmed = window.confirm('¿Estás seguro que deseas salir?');
    if (confirmed) {
      logout();
    }
  };

  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: '#1565C0',
        tabBarInactiveTintColor: '#9E9E9E',
        headerStyle: { backgroundColor: '#1565C0' },
        headerTintColor: '#fff',
        headerRight: () => (
          <TouchableOpacity onPress={handleLogout} style={{ marginRight: 16, paddingVertical: 4, paddingHorizontal: 10 }}>
            <Text style={{ color: '#fff', fontSize: 14, fontWeight: '600' }}>Salir</Text>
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
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>📋</Text>,
        }}
      />
      {isAdmin && (
        <Tab.Screen
          name="Users"
          component={UsersAdminScreen}
          options={{
            title: 'Usuarios',
            tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>👥</Text>,
          }}
        />
      )}
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { user, isLoading } = useAuth();

  if (isLoading) return null;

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
                headerStyle: { backgroundColor: '#1565C0' },
                headerTintColor: '#fff',
              }}
            />
            <Stack.Screen
              name="CreateActivity"
              component={CreateActivityScreen}
              options={{
                title: 'Nueva Actividad',
                headerStyle: { backgroundColor: '#1565C0' },
                headerTintColor: '#fff',
              }}
            />
            <Stack.Screen
              name="EditActivity"
              component={EditActivityScreen}
              options={{
                title: 'Editar Actividad',
                headerStyle: { backgroundColor: '#1565C0' },
                headerTintColor: '#fff',
              }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
