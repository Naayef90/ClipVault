import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  BackHandler,
  Dimensions,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../context/ThemeContext';
import { Shape, Spacing, Typography } from '../utils/theme';
import { IconButton } from '../components/common/IconButton';

const SCREEN_HEIGHT = Dimensions.get('window').height;

interface PrivacyPolicyScreenProps {
  visible: boolean;
  onClose: () => void;
}

/** Keys under `privacy.` in the locale files: `<key>Title` and `<key>Body`. */
const SECTIONS = [
  'overview',
  'collect',
  'storage',
  'camera',
  'clipboard',
  'widget',
  'lock',
  'share',
  'ads',
  'purchases',
  'internet',
  'children',
  'changes',
  'contact',
] as const;

export function PrivacyPolicyScreen({ visible, onClose }: PrivacyPolicyScreenProps) {
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  // Stays true while the slide-out animation runs, so the sheet unmounts only
  // once it is fully off screen.
  const [mounted, setMounted] = useState(visible);

  useEffect(() => {
    if (visible) setMounted(true);
    Animated.spring(slideAnim, {
      toValue: visible ? 0 : SCREEN_HEIGHT,
      useNativeDriver: true,
      bounciness: 0,
      speed: 14,
    }).start(({ finished }) => {
      if (finished && !visible) setMounted(false);
    });
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [visible, onClose]);

  if (!visible && !mounted) return null;

  return (
    <Animated.View
      style={[
        StyleSheet.absoluteFill,
        { backgroundColor: colors.surface, transform: [{ translateY: slideAnim }], elevation: 32 },
      ]}
    >
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* Top app bar */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 32) + 4 }]}>
        <IconButton icon="arrow-back" onPress={onClose} accessibilityLabel={t('common.back')} color={colors.onSurface} />
        <Text style={[Typography.titleLarge, { color: colors.onSurface }]}>{t('privacy.title')}</Text>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={[Typography.bodySmall, styles.lastUpdated, { color: colors.onSurfaceVariant }]}>
          {t('privacy.lastUpdated')}
        </Text>

        {SECTIONS.map((section) => (
          <View key={section} style={[styles.card, { backgroundColor: colors.surfaceContainerLow }]}>
            <Text style={[Typography.titleMedium, { color: colors.onSurface }]}>
              {t(`privacy.${section}Title`)}
            </Text>
            <Text style={[Typography.bodyMedium, { color: colors.onSurfaceVariant }]}>
              {t(`privacy.${section}Body`)}
            </Text>
          </View>
        ))}

        <View style={{ height: 40 }} />
      </ScrollView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: Spacing.xs,
    paddingRight: Spacing.lg,
    paddingBottom: Spacing.sm,
    gap: Spacing.xs,
  },
  scroll: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.sm, gap: Spacing.md },
  lastUpdated: { marginLeft: Spacing.xs },
  card: { borderRadius: Shape.large, padding: Spacing.lg, gap: Spacing.sm },
});
