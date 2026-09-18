import React from 'react';
import { Platform } from 'react-native';
import { COLORS } from '../lib/constants';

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
  | 'eye-off-outline'
  | 'arrow-back'
  | 'refresh'
  | 'menu'
  | 'clock'
  | 'activity'
  | 'check-circle'
  | 'x-circle'
  | 'user-plus'
  | 'user-minus'
  | 'image'
  | 'info'
  | 'chevron-down';

interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
  style?: any;
}

// Lucide icon mapping for web
const LUCIDE_MAP: Record<IconName, string> = {
  'clipboard-outline': 'LayoutDashboard',
  'people-outline': 'Users',
  'log-out-outline': 'LogOut',
  'search': 'Search',
  'warning': 'AlertTriangle',
  'location': 'MapPin',
  'calendar': 'Calendar',
  'camera': 'Camera',
  'close': 'X',
  'add': 'Plus',
  'chevron-back': 'ChevronLeft',
  'chevron-forward': 'ChevronRight',
  'document-text': 'FileText',
  'stats-chart': 'BarChart3',
  'checkmark': 'Check',
  'trash-outline': 'Trash2',
  'create-outline': 'Pencil',
  'eye-outline': 'Eye',
  'eye-off-outline': 'EyeOff',
  'arrow-back': 'ArrowLeft',
  'refresh': 'RefreshCw',
  'menu': 'Menu',
  'clock': 'Clock',
  'activity': 'Loader',
  'check-circle': 'CheckCircle',
  'x-circle': 'XCircle',
  'user-plus': 'UserPlus',
  'user-minus': 'UserMinus',
  'image': 'Image',
  'info': 'Info',
  'chevron-down': 'ChevronDown',
};

let lucideIcons: any = null;

function IconWeb({ name, size = 20, color = COLORS.text, style }: IconProps) {
  if (!lucideIcons) {
    try {
      lucideIcons = require('lucide-react');
    } catch {
      return <span style={{ fontSize: size, color, ...style }}>•</span>;
    }
  }

  const lucideName = LUCIDE_MAP[name];
  const LucideIcon = lucideIcons?.[lucideName];

  if (!LucideIcon) {
    return <span style={{ fontSize: size, color, ...style }}>•</span>;
  }

  return (
    <span style={{
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      lineHeight: 0,
      ...style,
    }}>
      <LucideIcon size={size} color={color} strokeWidth={1.75} />
    </span>
  );
}

function IconMobile({ name, size = 20, color = COLORS.text, style }: IconProps) {
  const Ionicons = require('@expo/vector-icons/Ionicons').default;
  return <Ionicons name={name} size={size} color={color} style={style} />;
}

export default function Icon(props: IconProps) {
  if (Platform.OS === 'web') {
    return <IconWeb {...props} />;
  }
  return <IconMobile {...props} />;
}
