import React from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../context/ThemeContext';
import { Shape, Spacing, StateLayer, Typography, withAlpha } from '../../utils/theme';
import { Icon, type IconName } from '../common/Icon';

interface CopyChoiceModalProps {
  visible: boolean;
  title: string;
  onCopyText: () => void;
  onCopyImage: () => void;
  onShare: () => void;
  onDismiss: () => void;
}

interface OptionProps {
  icon: IconName;
  label: string;
  description: string;
  onPress: () => void;
}

/** M3 two-line list item with a leading icon. */
function Option({ icon, label, description, onPress }: OptionProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      android_ripple={{ color: withAlpha(colors.onSurface, StateLayer.pressed) }}
      style={styles.option}
    >
      <Icon name={icon} color={colors.onSurfaceVariant} />
      <View style={styles.optionText}>
        <Text style={[Typography.bodyLarge, { color: colors.onSurface }]}>{label}</Text>
        <Text style={[Typography.bodyMedium, { color: colors.onSurfaceVariant }]}>
          {description}
        </Text>
      </View>
    </Pressable>
  );
}

/** M3 modal bottom sheet offering text / image / share for "both" snippets. */
export function CopyChoiceModal({
  visible,
  title,
  onCopyText,
  onCopyImage,
  onShare,
  onDismiss,
}: CopyChoiceModalProps) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const { bottom: bottomInset } = useSafeAreaInsets();
  const handle = (fn: () => void) => () => { fn(); onDismiss(); };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onDismiss}
      statusBarTranslucent
    >
      <Pressable style={[styles.backdrop, { backgroundColor: withAlpha(colors.scrim, 0.32) }]} onPress={onDismiss}>
        <Pressable
          style={[
            styles.sheet,
            { backgroundColor: colors.surfaceContainerLow, paddingBottom: Math.max(bottomInset, 16) + 8 },
          ]}
          onPress={() => {}}
        >
          <View style={[styles.dragHandle, { backgroundColor: colors.onSurfaceVariant }]} />

          <Text style={[Typography.titleLarge, styles.title, { color: colors.onSurface }]} numberOfLines={1}>
            {title || t('copyChoice.fallbackTitle')}
          </Text>
          <Text style={[Typography.bodyMedium, styles.subtitle, { color: colors.onSurfaceVariant }]}>
            {t('copyChoice.subtitle')}
          </Text>

          <Option
            icon="notes"
            label={t('copyChoice.copyText')}
            description={t('copyChoice.copyTextDesc')}
            onPress={handle(onCopyText)}
          />
          <Option
            icon="image"
            label={t('copyChoice.copyImage')}
            description={t('copyChoice.copyImageDesc')}
            onPress={handle(onCopyImage)}
          />
          <View style={[styles.divider, { backgroundColor: colors.outlineVariant }]} />
          <Option
            icon="share"
            label={t('copyChoice.share')}
            description={t('copyChoice.shareDesc')}
            onPress={handle(onShare)}
          />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: Shape.extraLarge,
    borderTopRightRadius: Shape.extraLarge,
  },
  dragHandle: {
    width: 32,
    height: 4,
    borderRadius: Shape.full,
    alignSelf: 'center',
    marginTop: 22,
    marginBottom: 22,
    opacity: 0.4,
  },
  title: {
    paddingHorizontal: Spacing.xl,
  },
  subtitle: {
    paddingHorizontal: Spacing.xl,
    marginTop: Spacing.xs,
    marginBottom: Spacing.sm,
  },
  option: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm,
    gap: Spacing.lg,
  },
  optionText: { flex: 1 },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: Spacing.xl,
    marginVertical: Spacing.xs,
  },
});
