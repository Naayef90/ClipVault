import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, Modal, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../context/ThemeContext';
import { Shape, Spacing, Typography } from '../utils/theme';
import { Icon } from '../components/common/Icon';
import { RippleButton } from '../components/common/RippleButton';

interface LockScreenProps {
  visible: boolean;
  onUnlock: () => Promise<boolean>;
}

/**
 * Full-screen cover shown while Snippy is locked. A Modal, so it sits above
 * every other screen and dialog. Opens the system unlock prompt by itself.
 */
export function LockScreen({ visible, onUnlock }: LockScreenProps) {
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);

  const tryUnlock = useCallback(async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      await onUnlock();
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, [onUnlock]);

  // Prompt as soon as the lock shows while Snippy is on screen.
  useEffect(() => {
    if (visible && AppState.currentState === 'active') void tryUnlock();
  }, [visible, tryUnlock]);

  return (
    <Modal
      visible={visible}
      animationType="none"
      statusBarTranslucent
      onRequestClose={() => BackHandler.exitApp()}
    >
      <View style={[styles.root, { backgroundColor: colors.surface }]}>
        <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
        <View style={[styles.iconWrap, { backgroundColor: colors.primaryContainer }]}>
          <Icon name="lock-outline" size={40} color={colors.onPrimaryContainer} />
        </View>
        <Text style={[Typography.headlineSmall, styles.center, { color: colors.onSurface }]}>
          {t('lock.title')}
        </Text>
        <Text style={[Typography.bodyMedium, styles.center, { color: colors.onSurfaceVariant }]}>
          {t('lock.body')}
        </Text>
        <RippleButton
          label={t('lock.unlock')}
          icon="fingerprint"
          onPress={() => { void tryUnlock(); }}
          disabled={busy}
          style={styles.button}
        />
      </View>
    </Modal>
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
  iconWrap: {
    width: 80,
    height: 80,
    borderRadius: Shape.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  center: { textAlign: 'center' },
  button: { alignSelf: 'center', marginTop: Spacing.sm },
});
