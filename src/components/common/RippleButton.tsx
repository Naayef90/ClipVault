import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
  type TextStyle,
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { Shape, StateLayer, Typography, withAlpha } from '../../utils/theme';
import { Icon, type IconName } from './Icon';

interface RippleButtonProps extends PressableProps {
  label: string;
  variant?: 'filled' | 'tonal' | 'outlined' | 'text';
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
  labelStyle?: StyleProp<TextStyle>;
  fullWidth?: boolean;
}

/** M3 common button: 40dp tall, fully rounded, label-large text. */
export function RippleButton({
  label,
  variant = 'filled',
  icon,
  style,
  labelStyle,
  fullWidth = false,
  disabled,
  ...rest
}: RippleButtonProps) {
  const { colors } = useTheme();

  const containerColor =
    variant === 'filled' ? colors.primary
    : variant === 'tonal' ? colors.secondaryContainer
    : 'transparent';

  const contentColor =
    variant === 'filled' ? colors.onPrimary
    : variant === 'tonal' ? colors.onSecondaryContainer
    : colors.primary;

  return (
    <Pressable
      {...rest}
      disabled={disabled}
      accessibilityRole="button"
      android_ripple={{ color: withAlpha(contentColor, StateLayer.pressed * 2) }}
      style={[
        styles.base,
        {
          backgroundColor: containerColor,
          borderWidth: variant === 'outlined' ? 1 : 0,
          borderColor: colors.outline,
          opacity: disabled ? 0.38 : 1,
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
        },
        style,
      ]}
    >
      <View style={[styles.inner, { paddingLeft: icon ? 16 : variant === 'text' ? 12 : 24 }]}>
        {icon && <Icon name={icon} size={18} color={contentColor} />}
        <Text style={[Typography.labelLarge, { color: contentColor }, labelStyle]}>
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: Shape.full,
    overflow: 'hidden',
    minWidth: 64,
  },
  inner: {
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingRight: 24,
    gap: 8,
  },
});
