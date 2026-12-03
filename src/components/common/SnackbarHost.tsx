import i18n from 'i18next';
import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { SnackbarMessage } from '../../types';
import { useTheme } from '../../context/ThemeContext';
import { Shape, Typography } from '../../utils/theme';
import { Icon } from './Icon';

interface SnackbarHostProps {
  current: SnackbarMessage | null;
  onDismiss: (id: string) => void;
  bottomOffset?: number;
}

const DISPLAY_DURATION = 3000;
const ANIMATION_DURATION = 200;

export function SnackbarHost({
  current,
  onDismiss,
  bottomOffset = 80,
}: SnackbarHostProps) {
  const { colors } = useTheme();
  const translateY = useRef(new Animated.Value(120)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!current) return;

    if (timerRef.current) clearTimeout(timerRef.current);

    Animated.parallel([
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        tension: 60,
        friction: 10,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: ANIMATION_DURATION,
        useNativeDriver: true,
      }),
    ]).start();

    timerRef.current = setTimeout(() => {
      dismissCurrent();
    }, DISPLAY_DURATION);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [current?.id]);

  function dismissCurrent() {
    if (!current) return;
    const id = current.id;
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: 120,
        duration: ANIMATION_DURATION,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: ANIMATION_DURATION,
        useNativeDriver: true,
      }),
    ]).start(() => {
      translateY.setValue(120);
      opacity.setValue(0);
      onDismiss(id);
    });
  }

  if (!current) return null;

  const leadingIcon =
    current.severity === 'success' ? 'check-circle-outline'
    : current.severity === 'error' ? 'error-outline'
    : null;

  // M3 snackbar: inverse surface, extra-small corners, level-3 elevation.
  return (
    <Animated.View
      style={[
        styles.container,
        { bottom: bottomOffset, opacity, transform: [{ translateY }] },
      ]}
      pointerEvents="box-none"
    >
      <View style={[styles.snackbar, { backgroundColor: colors.inverseSurface }]}>
        {leadingIcon && (
          <Icon name={leadingIcon} size={20} color={colors.inversePrimary} />
        )}
        <Text
          style={[Typography.bodyMedium, styles.message, { color: colors.inverseOnSurface }]}
          numberOfLines={2}
        >
          {current.message}
        </Text>
        <Pressable
          onPress={dismissCurrent}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={i18n.t('snackbar.dismiss')}
          style={styles.close}
        >
          <Icon name="close" size={20} color={colors.inverseOnSurface} />
        </Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 9999,
    elevation: 6,
  },
  snackbar: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Shape.extraSmall,
    paddingVertical: 14,
    paddingLeft: 16,
    paddingRight: 12,
    gap: 12,
    elevation: 6,
  },
  message: { flex: 1 },
  close: { padding: 2 },
});
