import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../context/ThemeContext';
import { Shape, Spacing, StateLayer, Typography, withAlpha } from '../../utils/theme';
import { Icon } from './Icon';

export interface PickerOption<T extends string> {
  value: T;
  label: string;
}

interface OptionPickerDialogProps<T extends string> {
  visible: boolean;
  title: string;
  options: PickerOption<T>[];
  selected: T;
  onSelect: (value: T) => void;
  onDismiss: () => void;
}

/** M3 simple dialog with a single-choice radio list. Picking closes it. */
export function OptionPickerDialog<T extends string>({
  visible,
  title,
  options,
  selected,
  onSelect,
  onDismiss,
}: OptionPickerDialogProps<T>) {
  const { colors } = useTheme();
  const { t } = useTranslation();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onDismiss} statusBarTranslucent>
      <Pressable style={[styles.backdrop, { backgroundColor: withAlpha(colors.scrim, 0.32) }]} onPress={onDismiss}>
        <Pressable style={[styles.dialog, { backgroundColor: colors.surfaceContainerHigh }]} onPress={() => {}}>
          <Text style={[Typography.headlineSmall, styles.title, { color: colors.onSurface }]}>{title}</Text>

          {options.map(opt => {
            const active = opt.value === selected;
            return (
              <Pressable
                key={opt.value}
                onPress={() => { onSelect(opt.value); onDismiss(); }}
                accessibilityRole="radio"
                accessibilityState={{ checked: active }}
                android_ripple={{ color: withAlpha(colors.onSurface, StateLayer.pressed) }}
                style={styles.row}
              >
                <Icon
                  name={active ? 'radio-button-checked' : 'radio-button-unchecked'}
                  color={active ? colors.primary : colors.onSurfaceVariant}
                />
                <Text style={[Typography.bodyLarge, styles.label, { color: colors.onSurface }]}>{opt.label}</Text>
              </Pressable>
            );
          })}

          <View style={styles.actions}>
            <Pressable
              onPress={onDismiss}
              accessibilityRole="button"
              android_ripple={{ color: withAlpha(colors.primary, StateLayer.pressed) }}
              style={styles.textButton}
            >
              <Text style={[Typography.labelLarge, { color: colors.primary }]}>{t('common.cancel')}</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xxl },
  dialog: {
    width: '100%',
    maxWidth: 400,
    borderRadius: Shape.extraLarge,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.md,
    overflow: 'hidden',
  },
  title: { paddingHorizontal: Spacing.xl, marginBottom: Spacing.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    paddingHorizontal: Spacing.xl,
    gap: Spacing.lg,
  },
  label: { flex: 1 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: Spacing.md, marginTop: Spacing.sm },
  textButton: {
    height: 40,
    paddingHorizontal: Spacing.md,
    borderRadius: Shape.full,
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
