import React from 'react';
import { Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/context/AuthContext';
import { ToastProvider } from './src/components/web/Toast';
import { SweetAlertProvider } from './src/components/web/SweetAlert';
import SweetAlertNative from './src/components/SweetAlertNative';
import AppNavigator from './src/navigation/AppNavigator';
import { useSocket } from './src/hooks/useSocket';

if (Platform.OS === 'web') {
  try {
    const { enableScreens } = require('react-native-screens');
    enableScreens(false);
  } catch {}
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 5000 },
  },
});

function SocketProvider({ children }: { children: React.ReactNode }) {
  useSocket();
  return <>{children}</>;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <ToastProvider>
            <SweetAlertProvider>
              <SocketProvider>
                <AppNavigator />
                <SweetAlertNative />
                <StatusBar style="light" />
              </SocketProvider>
            </SweetAlertProvider>
          </ToastProvider>
        </AuthProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
