import React from 'react';
import { Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/context/AuthContext';
import { ToastProvider } from './src/components/ToastProvider';
import { SweetAlertWrapper } from './src/components/SweetAlertWrapper';
import SweetAlertNative from './src/components/SweetAlertNative';
import AppNavigator from './src/navigation/AppNavigator';
import ErrorBoundary from './src/components/ErrorBoundary';
import { useSocket } from './src/hooks/useSocket';

if (Platform.OS === 'web') {
  try {
    const { enableScreens } = require('react-native-screens');
    enableScreens(false);
  } catch {}
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30000 },
  },
});

function SocketProvider({ children }: { children: React.ReactNode }) {
  useSocket();
  return <>{children}</>;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <ToastProvider>
            <SweetAlertWrapper>
              <SocketProvider>
                <AppNavigator />
                <SweetAlertNative />
                <StatusBar style="light" />
              </SocketProvider>
            </SweetAlertWrapper>
          </ToastProvider>
        </AuthProvider>
      </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
