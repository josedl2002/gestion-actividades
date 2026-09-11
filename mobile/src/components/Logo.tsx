import React from 'react';
import { Image, StyleSheet, Platform } from 'react-native';

const logoAsset = require('../../assets/icon.png');

interface LogoProps {
  size?: number;
  style?: any;
}

export default function Logo({ size = 60, style }: LogoProps) {
  if (Platform.OS === 'web') {
    return (
      <img
        src={logoAsset}
        alt="Logo"
        style={{
          width: `${size}px`,
          height: `${size}px`,
          objectFit: 'contain',
          ...style,
        }}
      />
    );
  }

  return (
    <Image
      source={logoAsset}
      style={[
        { width: size, height: size, resizeMode: 'contain' },
        style,
      ]}
    />
  );
}
