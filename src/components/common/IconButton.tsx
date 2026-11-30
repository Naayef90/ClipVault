import React from 'react';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { StateLayer, withAlpha } from '../../utils/theme';
import { Icon, type IconName } from './Icon';

interface IconButtonProps {
  icon: IconName;
  onPress?: () => void;
  accessibilityLabel: string;
  variant?: 'standard' | 'filled' | 'tonal' | 'outlined';
  /** Icon color override for the standard variant. */
  color?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** M3 icon button: 40dp container, 24dp icon, 48dp touch target. */
export function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  variant = 'standard',
  color,
  disabled,
  style,
}: IconButtonProps) {
  const { colors } = useTheme();

  const containerColor =
    variant === 'filled' ? colors.primary
    : variant === 'tonal' ? colors.secondaryContainer
    : 'transparent';

  const iconColor =
    variant === 'filled' ? colors.onPrimary
    : variant === 'tonal' ? colors.onSecondaryContainer
    : color ?? colors.onSurfaceVariant;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      android_ripple={{ color: withAlpha(iconColor, StateLayer.pressed * 2), borderless: false }}
      style={[
        styles.base,
        {
          backgroundColor: containerColor,
          borderWidth: variant === 'outlined' ? 1 : 0,
          borderColor: colors.outlineVariant,
          opacity: disabled ? 0.38 : 1,
        },
        style,
      ]}
    >
      <Icon name={icon} color={iconColor} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
