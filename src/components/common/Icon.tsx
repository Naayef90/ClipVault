import React from 'react';
import { I18nManager } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

export type IconName = React.ComponentProps<typeof MaterialIcons>['name'];

interface IconProps {
  name: IconName;
  size?: number;
  color: string;
}

/** Icons that point "forward" or "back" and must mirror in right-to-left layouts. */
const RTL_MIRROR: Partial<Record<IconName, IconName>> = {
  'arrow-back': 'arrow-forward',
  'arrow-forward': 'arrow-back',
  'chevron-right': 'chevron-left',
  'chevron-left': 'chevron-right',
};

/** Material Symbols-style icon. Default size is the M3 standard 24dp. */
export function Icon({ name, size = 24, color }: IconProps) {
  const glyph = I18nManager.isRTL ? RTL_MIRROR[name] ?? name : name;
  return <MaterialIcons name={glyph} size={size} color={color} />;
}
