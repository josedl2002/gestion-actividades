import React from 'react';
import { View, Text, ActivityIndicator, StyleSheet, Platform } from 'react-native';
import { COLORS } from '../lib/constants';

interface LoadingScreenProps {
  message?: string;
}

function LoadingScreenWeb({ message }: LoadingScreenProps) {
  return (
    <div style={{
      height: '100vh',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      background: `linear-gradient(135deg, ${COLORS.primary} 0%, ${COLORS.primaryDark} 100%)`,
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    }}>
      <div style={{
        width: 80,
        height: 80,
        borderRadius: 20,
        background: 'rgba(255,255,255,0.15)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 24,
        backdropFilter: 'blur(10px)',
      }}>
        <div style={{
          width: 40,
          height: 40,
          border: '3px solid rgba(255,255,255,0.3)',
          borderTopColor: COLORS.surface,
          borderRadius: '50%',
          animation: 'spin 1s linear infinite',
        }} />
      </div>
      <p style={{ color: COLORS.surface, fontSize: 16, margin: 0, opacity: 0.9 }}>
        {message || 'Cargando...'}
      </p>
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

function LoadingScreenMobile({ message }: LoadingScreenProps) {
  return (
    <View style={styles.container}>
      <View style={styles.iconContainer}>
        <ActivityIndicator color={COLORS.surface} size="large" />
      </View>
      <Text style={styles.text}>{message || 'Cargando...'}</Text>
    </View>
  );
}

export default function LoadingScreen({ message }: LoadingScreenProps) {
  if (Platform.OS === 'web') {
    return <LoadingScreenWeb message={message} />;
  }
  return <LoadingScreenMobile message={message} />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  text: {
    color: COLORS.surface,
    fontSize: 16,
    opacity: 0.9,
  },
});
