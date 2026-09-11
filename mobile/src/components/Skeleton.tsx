import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet, Platform } from 'react-native';
import { COLORS } from '../lib/constants';

interface SkeletonProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: any;
}

function SkeletonWeb({ width = '100%', height = 20, borderRadius = 4, style }: SkeletonProps) {
  return (
    <div style={{
      width: typeof width === 'number' ? `${width}px` : width,
      height: `${height}px`,
      borderRadius: `${borderRadius}px`,
      background: `linear-gradient(90deg, ${COLORS.border} 25%, ${COLORS.borderLight} 50%, ${COLORS.border} 75%)`,
      backgroundSize: '200% 100%',
      animation: 'shimmer 1.5s infinite',
      ...style,
    }}>
      <style>{`
        @keyframes shimmer {
          0% { background-position: 200% 0; }
          100% { background-position: -200% 0; }
        }
      `}</style>
    </div>
  );
}

function SkeletonMobile({ width = '100%', height = 20, borderRadius = 4, style }: SkeletonProps) {
  const pulseAnim = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 0.3, duration: 800, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  return (
    <Animated.View
      style={[
        {
          width: width as any,
          height,
          borderRadius,
          backgroundColor: COLORS.border,
          opacity: pulseAnim,
        },
        style,
      ]}
    />
  );
}

export default function Skeleton(props: SkeletonProps) {
  if (Platform.OS === 'web') {
    return <SkeletonWeb {...props} />;
  }
  return <SkeletonMobile {...props} />;
}

// Compound components for common patterns
export function SkeletonCard({ style }: { style?: any }) {
  return (
    <View style={[{ backgroundColor: COLORS.surface, borderRadius: 12, padding: 16, marginBottom: 12 }, style]}>
      <Skeleton height={18} width="60%" style={{ marginBottom: 12 }} />
      <Skeleton height={14} width="100%" style={{ marginBottom: 8 }} />
      <Skeleton height={14} width="80%" style={{ marginBottom: 16 }} />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Skeleton height={24} width={80} borderRadius={12} />
        <Skeleton height={24} width={60} borderRadius={12} />
      </View>
    </View>
  );
}

export function SkeletonList({ count = 5, style }: { count?: number; style?: any }) {
  return (
    <View style={style}>
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </View>
  );
}
