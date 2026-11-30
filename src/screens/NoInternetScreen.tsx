import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { Spacing, Typography } from '../utils/theme';
import { Icon } from '../components/common/Icon';
import { RippleButton } from '../components/common/RippleButton';

interface NoInternetScreenProps {
  onRetry: () => void;
}

export function NoInternetScreen({ onRetry }: NoInternetScreenProps) {
  const { colors } = useTheme();
  return (
    <View style={[styles.root, { backgroundColor: colors.surface }]}>
      <Icon name="wifi-off" size={56} color={colors.onSurfaceVariant} />
      <Text style={[Typography.headlineSmall, styles.center, { color: colors.onSurface }]}>
        No internet connection
      </Text>
      <Text style={[Typography.bodyMedium, styles.center, { color: colors.onSurfaceVariant }]}>
        ClipVault requires an internet connection to run.{'\n'}
        Please connect to Wi-Fi or mobile data and try again.
      </Text>
      <RippleButton label="Try again" icon="refresh" onPress={onRetry} style={styles.button} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xxl,
    gap: Spacing.lg,
  },
  center: { textAlign: 'center' },
  button: { alignSelf: 'center', marginTop: Spacing.sm },
});
