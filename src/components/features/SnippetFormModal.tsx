import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Trans, useTranslation } from 'react-i18next';
import { categoryLabel } from '../../i18n';
import { useLock } from '../../context/LockContext';
import { ShareAppPicker } from './ShareAppPicker';
import type { Snippet, SnippetFormData, SnippetType } from '../../types';
import {
  MAX_CATEGORY_LENGTH,
  MAX_CONTENT_LENGTH,
  MAX_TITLE_LENGTH,
  SNIPPET_ACCENT_COLORS,
  SNIPPET_CATEGORIES,
} from '../../types';
import { useTheme } from '../../context/ThemeContext';
import { AppTextInput } from '../common/AppTextInput';
import { RippleButton } from '../common/RippleButton';
import { ColorPicker } from '../common/ColorPicker';
import { validateSnippetForm, type ValidationResult } from '../../utils/validation';
import { Shape, Spacing, Typography } from '../../utils/theme';
import { Icon, type IconName } from '../common/Icon';
import { IconButton } from '../common/IconButton';
import {
  saveSnippetImage,
  pickImageFromGallery,
  pickImageFromCamera,
} from '../../utils/imageStorage';

interface SnippetFormModalProps {
  visible: boolean;
  editTarget: Snippet | null;
  onSubmit: (form: SnippetFormData) => void;
  onCancel: () => void;
}

const TYPE_OPTIONS: { labelKey: string; value: SnippetType; icon: IconName }[] = [
  { labelKey: 'form.typeText',  value: 'text',  icon: 'notes' },
  { labelKey: 'form.typeImage', value: 'image', icon: 'image' },
  { labelKey: 'form.typeBoth',  value: 'both',  icon: 'collections' },
];

const EMPTY_FORM: SnippetFormData = {
  type: 'text',
  title: '',
  content: '',
  imageUri: undefined,
  color: SNIPPET_ACCENT_COLORS[0],
  category: 'General',
  shareApps: [],
};

export function SnippetFormModal({
  visible,
  editTarget,
  onSubmit,
  onCancel,
}: SnippetFormModalProps) {
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  const { pauseLock } = useLock();
  const insets = useSafeAreaInsets();
  const [form, setForm] = useState<SnippetFormData>(EMPTY_FORM);
  const [errors, setErrors] = useState<ValidationResult['errors']>({});
  const contentRef = useRef<import('react-native').TextInput>(null);

  useEffect(() => {
    if (visible) {
      if (editTarget) {
        setForm({
          type: editTarget.type ?? 'text',
          title: editTarget.title,
          content: editTarget.content,
          imageUri: editTarget.imageUri,
          color: editTarget.color,
          category: editTarget.category,
          shareApps: editTarget.shareApps ?? [],
        });
      } else {
        setForm(EMPTY_FORM);
      }
      setErrors({});
    }
  }, [visible, editTarget]);

  const handleSubmit = useCallback(() => {
    const result = validateSnippetForm(form);
    if (!result.valid) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    onSubmit(form);
  }, [form, onSubmit]);

  const setField = useCallback(
    <K extends keyof SnippetFormData>(key: K, value: SnippetFormData[K]) => {
      setForm((prev) => ({ ...prev, [key]: value }));
      if (errors[key]) {
        setErrors((prev) => {
          const next = { ...prev };
          delete next[key];
          return next;
        });
      }
    },
    [errors],
  );

  const handlePickImage = useCallback(() => {
    Alert.alert(t('form.imageSource'), undefined, [
      {
        text: t('form.camera'),
        onPress: async () => {
          pauseLock();
          const uri = await pickImageFromCamera();
          if (uri) {
            const saved = await saveSnippetImage(uri);
            setField('imageUri', saved);
          }
        },
      },
      {
        text: t('form.gallery'),
        onPress: async () => {
          pauseLock();
          const uri = await pickImageFromGallery();
          if (uri) {
            const saved = await saveSnippetImage(uri);
            setField('imageUri', saved);
          }
        },
      },
      { text: t('common.cancel'), style: 'cancel' },
    ]);
  }, [setField, t, pauseLock]);

  const isEditing = editTarget !== null;
  const showContent = form.type === 'text' || form.type === 'both';
  const showImage   = form.type === 'image' || form.type === 'both';

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onCancel}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        style={[styles.root, { backgroundColor: colors.surface }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
        {/* Full-screen dialog top app bar */}
        <View style={[styles.header, { paddingTop: Math.max(insets.top, 32) + 4 }]}>
          <IconButton icon="close" onPress={onCancel} accessibilityLabel={t('common.cancel')} color={colors.onSurface} />
          <Text style={[Typography.titleLarge, styles.headerTitle, { color: colors.onSurface }]}>
            {isEditing ? t('form.editTitle') : t('form.newTitle')}
          </Text>
          <RippleButton label={isEditing ? t('form.save') : t('form.create')} onPress={handleSubmit} />
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Type selector */}
          <View style={styles.section}>
            <Text style={[Typography.titleSmall, { color: colors.onSurfaceVariant }]}>
              {t('form.type')}
            </Text>
            <View style={[styles.segmented, { borderColor: colors.outline }]}>
              {TYPE_OPTIONS.map((opt, i) => {
                const active = form.type === opt.value;
                return (
                  <Pressable
                    key={opt.value}
                    onPress={() => setField('type', opt.value)}
                    android_ripple={{ color: `${colors.onSurface}1A` }}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active }}
                    style={[
                      styles.segment,
                      i > 0 && { borderLeftWidth: 1, borderLeftColor: colors.outline },
                      active && { backgroundColor: colors.secondaryContainer },
                    ]}
                  >
                    <Icon
                      name={active ? 'check' : opt.icon}
                      size={18}
                      color={active ? colors.onSecondaryContainer : colors.onSurface}
                    />
                    <Text
                      style={[
                        Typography.labelLarge,
                        { color: active ? colors.onSecondaryContainer : colors.onSurface },
                      ]}
                    >
                      {t(opt.labelKey)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {form.type === 'both' && (
              <View style={[styles.infoNote, { backgroundColor: colors.tertiaryContainer }]}>
                <Icon name="info-outline" size={20} color={colors.onTertiaryContainer} />
                <Text style={[Typography.bodySmall, styles.infoNoteText, { color: colors.onTertiaryContainer }]}>
                  <Trans i18nKey="form.bothNote" components={{ b: <Text style={styles.infoNoteEmphasis} /> }} />
                </Text>
              </View>
            )}
          </View>

          {/* Title */}
          <AppTextInput
            label={t('form.title')}
            value={form.title}
            onChangeText={(v) => setField('title', v)}
            maxLength={MAX_TITLE_LENGTH}
            error={errors.title}
            placeholder={t('form.titlePlaceholder')}
            returnKeyType="next"
            onSubmitEditing={() => contentRef.current?.focus()}
            autoFocus={!isEditing}
          />

          {/* Content — text and both only */}
          {showContent && (
            <AppTextInput
              ref={contentRef}
              label={t('form.content')}
              value={form.content}
              onChangeText={(v) => setField('content', v)}
              maxLength={MAX_CONTENT_LENGTH}
              error={errors.content}
              placeholder={t('form.contentPlaceholder')}
              multiline
              numberOfLines={6}
              style={styles.contentInput}
              returnKeyType="default"
            />
          )}

          {/* Image picker — image and both only */}
          {showImage && (
            <View style={styles.section}>
              <Text style={[Typography.titleSmall, { color: colors.onSurfaceVariant }]}>
                {t('form.image')}
              </Text>
              <RippleButton label={t('form.chooseImage')} icon="add-photo-alternate" variant="tonal" onPress={handlePickImage} />
              {errors.imageUri && (
                <Text style={[Typography.bodySmall, { color: colors.error }]}>
                  {errors.imageUri}
                </Text>
              )}
              {form.imageUri && (
                <View style={styles.imagePreviewWrap}>
                  <Image
                    source={{ uri: form.imageUri }}
                    style={styles.imagePreview}
                    resizeMode="cover"
                  />
                  <Pressable
                    onPress={() => setField('imageUri', undefined)}
                    style={[styles.imageRemoveBtn, { backgroundColor: colors.inverseSurface }]}
                    hitSlop={8}
                    accessibilityLabel={t('form.removeImage')}
                  >
                    <Icon name="close" size={16} color={colors.inverseOnSurface} />
                  </Pressable>
                </View>
              )}
            </View>
          )}

          {/* Color */}
          <View style={styles.section}>
            <Text style={[Typography.titleSmall, { color: colors.onSurfaceVariant }]}>
              {t('form.accentColor')}
            </Text>
            <ColorPicker
              selected={form.color}
              onSelect={(c) => setField('color', c)}
            />
            {errors.color && (
              <Text style={[Typography.bodySmall, { color: colors.error }]}>
                {errors.color}
              </Text>
            )}
          </View>

          {/* Category */}
          <View style={styles.section}>
            <Text style={[Typography.titleSmall, { color: colors.onSurfaceVariant }]}>
              {t('form.category')}
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoryRow}
            >
              {SNIPPET_CATEGORIES.map((cat) => {
                const active = form.category === cat;
                return (
                  <Pressable
                    key={cat}
                    onPress={() => setField('category', cat)}
                    android_ripple={{ color: `${colors.onSurface}1A` }}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active }}
                    style={[
                      styles.chip,
                      active
                        ? { backgroundColor: colors.secondaryContainer, borderColor: colors.secondaryContainer, paddingLeft: 8 }
                        : { borderColor: colors.outlineVariant },
                    ]}
                  >
                    {active && <Icon name="check" size={18} color={colors.onSecondaryContainer} />}
                    <Text
                      style={[
                        Typography.labelLarge,
                        { color: active ? colors.onSecondaryContainer : colors.onSurfaceVariant },
                      ]}
                    >
                      {categoryLabel(cat)}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Custom category input */}
            <AppTextInput
              label={t('form.customCategory')}
              value={categoryLabel(form.category)}
              onChangeText={(v) => setField('category', v)}
              maxLength={MAX_CATEGORY_LENGTH}
              error={errors.category}
              placeholder={t('form.customCategoryPlaceholder')}
            />
          </View>

          {/* Quick share apps (shown in the widget popup) */}
          <ShareAppPicker
            selected={form.shareApps ?? []}
            onChange={(ids) => setField('shareApps', ids)}
          />

          {/* Preview */}
          {form.title.trim().length > 0 && (
            <View style={styles.section}>
              <Text style={[Typography.titleSmall, { color: colors.onSurfaceVariant }]}>
                {t('form.preview')}
              </Text>
              <View
                style={[styles.preview, { backgroundColor: colors.surfaceContainerLow }]}
              >
                <View style={[styles.previewDot, { backgroundColor: form.color }]} />
                <Text style={[Typography.titleMedium, { color: colors.onSurface }]}>
                  {form.title || t('form.untitled')}
                </Text>
                {showContent && (
                  <Text
                    style={[Typography.bodyMedium, { color: colors.onSurfaceVariant }]}
                    numberOfLines={3}
                  >
                    {form.content || t('form.empty')}
                  </Text>
                )}
                {showImage && form.imageUri && (
                  <Image
                    source={{ uri: form.imageUri }}
                    style={styles.previewImage}
                    resizeMode="cover"
                  />
                )}
                {showImage && !form.imageUri && (
                  <Text style={[Typography.bodyMedium, { color: colors.onSurfaceVariant }]}>
                    {t('form.noImage')}
                  </Text>
                )}
              </View>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: Spacing.xs,
    paddingRight: Spacing.lg,
    paddingBottom: Spacing.sm,
    gap: Spacing.xs,
  },
  headerTitle: {
    flex: 1,
    marginLeft: Spacing.xs,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    gap: Spacing.xl,
    paddingBottom: 48,
  },
  segmented: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: Shape.full,
    overflow: 'hidden',
  },
  segment: {
    flex: 1,
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  infoNote: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.md,
    padding: Spacing.lg,
    borderRadius: Shape.medium,
  },
  infoNoteText: {
    flex: 1,
  },
  infoNoteEmphasis: {
    fontWeight: '700',
  },
  contentInput: {
    minHeight: 120,
  },
  section: {
    gap: Spacing.sm,
  },
  categoryRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  chip: {
    height: 32,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    borderRadius: Shape.small,
    borderWidth: 1,
    overflow: 'hidden',
  },
  imagePreviewWrap: {
    alignSelf: 'flex-start',
    position: 'relative',
  },
  imagePreview: {
    width: 120,
    height: 120,
    borderRadius: Shape.medium,
  },
  imageRemoveBtn: {
    position: 'absolute',
    top: -8,
    right: -8,
    width: 28,
    height: 28,
    borderRadius: Shape.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  preview: {
    borderRadius: Shape.medium,
    padding: Spacing.lg,
    gap: Spacing.xs,
  },
  previewDot: {
    width: 24,
    height: 4,
    borderRadius: Shape.full,
    marginBottom: Spacing.xs,
  },
  previewImage: {
    width: '100%',
    height: 80,
    borderRadius: Shape.small,
  },
});
