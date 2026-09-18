import React, { useEffect, useState } from 'react';
import { Image, Platform } from 'react-native';

const logoModule = require('../../assets/icon.png');

interface LogoProps {
  size?: number;
  style?: any;
}

function LogoWeb({ size = 60, style }: LogoProps) {
  const [uri, setUri] = useState<string>('');

  useEffect(() => {
    const Asset = require('expo-asset').Asset;
    const asset = Asset.fromModule(logoModule);
    asset.downloadAsync().then(() => {
      setUri(asset.uri);
    });
  }, []);

  if (!uri) {
    return <div style={{ width: size * 2.5, height: size }} />;
  }

  return (
    <img
      src={uri}
      alt="Logo"
      style={{
        width: `${size * 2.5}px`,
        height: `${size}px`,
        objectFit: 'contain',
        ...style,
      }}
    />
  );
}

export default function Logo({ size = 60, style }: LogoProps) {
  if (Platform.OS === 'web') {
    return <LogoWeb size={size} style={style} />;
  }

  return (
    <Image
      source={logoModule}
      style={[
        { width: size * 2.5, height: size, resizeMode: 'contain' },
        style,
      ]}
    />
  );
}
