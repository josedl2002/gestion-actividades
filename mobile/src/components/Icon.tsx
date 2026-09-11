import React from 'react';
import { Platform } from 'react-native';

// Ionicons name type for type safety
export type IconName =
  | 'clipboard-outline'
  | 'people-outline'
  | 'log-out-outline'
  | 'search'
  | 'warning'
  | 'location'
  | 'calendar'
  | 'camera'
  | 'close'
  | 'add'
  | 'chevron-back'
  | 'chevron-forward'
  | 'document-text'
  | 'stats-chart'
  | 'checkmark'
  | 'trash-outline'
  | 'create-outline'
  | 'eye-outline'
  | 'arrow-back'
  | 'refresh';

interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
  style?: any;
}

// Web: Use Unicode symbols mapped to icon names as fallback
const WEB_ICON_MAP: Record<IconName, string> = {
  'clipboard-outline': '📋',
  'people-outline': '👥',
  'log-out-outline': '🚪',
  'search': '🔍',
  'warning': '⚠️',
  'location': '📍',
  'calendar': '📅',
  'camera': '📷',
  'close': '✕',
  'add': '+',
  'chevron-back': '«',
  'chevron-forward': '»',
  'document-text': '📄',
  'stats-chart': '📊',
  'checkmark': '✓',
  'trash-outline': '🗑️',
  'create-outline': '✏️',
  'eye-outline': '👁️',
  'arrow-back': '←',
  'refresh': '🔄',
};

function IconWeb({ name, size = 20, color = '#212121', style }: IconProps) {
  return (
    <span style={{
      fontSize: size,
      color,
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      lineHeight: 1,
      ...style,
    }}>
      {WEB_ICON_MAP[name] || '•'}
    </span>
  );
}

function IconMobile({ name, size = 20, color = '#212121', style }: IconProps) {
  // Dynamic import to avoid issues on web
  const Ionicons = require('@expo/vector-icons/Ionicons').default;
  return <Ionicons name={name} size={size} color={color} style={style} />;
}

export default function Icon(props: IconProps) {
  if (Platform.OS === 'web') {
    return <IconWeb {...props} />;
  }
  return <IconMobile {...props} />;
}
