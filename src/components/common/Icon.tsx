import React from 'react';
import { MaterialIcons } from '@expo/vector-icons';

export type IconName = React.ComponentProps<typeof MaterialIcons>['name'];

interface IconProps {
  name: IconName;
  size?: number;
  color: string;
}

/** Material Symbols-style icon. Default size is the M3 standard 24dp. */
export function Icon({ name, size = 24, color }: IconProps) {
  return <MaterialIcons name={name} size={size} color={color} />;
}
