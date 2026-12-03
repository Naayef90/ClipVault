import React, { useCallback } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import type { Snippet } from '../../types';
import { useTheme } from '../../context/ThemeContext';
import { Shape, Spacing, StateLayer, Typography, withAlpha } from '../../utils/theme';
import { Icon, type IconName } from '../common/Icon';
import { IconButton } from '../common/IconButton';

interface SnippetCardProps {
  snippet: Snippet;
  expanded: boolean;
  onExpand: (id: string | null) => void;
  onCopy: (snippet: Snippet) => void;
  onEdit: (snippet: Snippet) => void;
  onDelete: (snippet: Snippet) => void;
  onPin: (snippet: Snippet) => void;
}

const CATEGORY_ICONS: Record<string, IconName> = {
  Work: 'work-outline',
  Personal: 'person-outline',
  Finance: 'credit-card',
  Medical: 'local-hospital',
  Legal: 'gavel',
  Travel: 'flight',
  Tech: 'computer',
  General: 'label-outline',
};

/** Icon on top of a user-chosen accent color; accents are mid/light tones. */
const ON_ACCENT = '#1D1B20';

interface CardActionProps {
  icon: IconName;
  label: string;
  color: string;
  onPress: () => void;
}

function CardAction({ icon, label, color, onPress }: CardActionProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      android_ripple={{ color: withAlpha(color, StateLayer.pressed * 2) }}
      style={styles.action}
    >
      <Icon name={icon} size={18} color={color} />
      <Text style={[Typography.labelLarge, { color }]}>{label}</Text>
    </Pressable>
  );
}

export const SnippetCard = React.memo(function SnippetCard({
  snippet,
  expanded,
  onExpand,
  onCopy,
  onEdit,
  onDelete,
  onPin,
}: SnippetCardProps) {
  const { colors } = useTheme();
  const { t } = useTranslation();

  const handlePress  = useCallback(() => onExpand(expanded ? null : snippet.id), [expanded, onExpand, snippet.id]);
  const handleCopy   = useCallback(() => onCopy(snippet),   [onCopy,   snippet]);
  const handleEdit   = useCallback(() => onEdit(snippet),   [onEdit,   snippet]);
  const handleDelete = useCallback(() => onDelete(snippet), [onDelete, snippet]);
  const handlePin    = useCallback(() => onPin(snippet),    [onPin,    snippet]);

  const icon = CATEGORY_ICONS[snippet.category] ?? 'label-outline';
  const hasImage = (snippet.type === 'image' || snippet.type === 'both') && !!snippet.imageUri;

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: expanded ? colors.surfaceContainerHigh : colors.surfaceContainerLow,
        },
      ]}
    >
      {/* ── List item header ── */}
      <Pressable
        onPress={handlePress}
        android_ripple={{ color: withAlpha(colors.onSurface, StateLayer.pressed) }}
        style={styles.header}
        accessibilityRole="button"
        accessibilityLabel={snippet.title}
        accessibilityState={{ expanded }}
      >
        <View style={[styles.avatar, { backgroundColor: snippet.color }]}>
          <Icon name={icon} size={20} color={ON_ACCENT} />
        </View>

        <View style={styles.textBlock}>
          <View style={styles.titleRow}>
            <Text
              style={[Typography.titleMedium, styles.title, { color: colors.onSurface }]}
              numberOfLines={1}
            >
              {snippet.title}
            </Text>
            {snippet.pinned && (
              <Icon name="push-pin" size={16} color={colors.primary} />
            )}
          </View>
          <Text
            style={[Typography.bodyMedium, { color: colors.onSurfaceVariant }]}
            numberOfLines={1}
          >
            {snippet.type === 'image' ? t('card.image') : snippet.content}
          </Text>
        </View>

        {hasImage && (
          <Image
            source={{ uri: snippet.imageUri }}
            style={styles.thumbnail}
            resizeMode="cover"
          />
        )}

        <IconButton
          icon="content-copy"
          variant="tonal"
          onPress={handleCopy}
          accessibilityLabel={t('card.copyA11y', { title: snippet.title })}
        />
        <Icon
          name={expanded ? 'expand-less' : 'expand-more'}
          color={colors.onSurfaceVariant}
        />
      </Pressable>

      {/* ── Expanded section ── */}
      {expanded && (
        <>
          <View style={styles.contentBox}>
            {(snippet.type === 'text' || snippet.type === 'both') && (
              <Text style={[Typography.bodyMedium, { color: colors.onSurface }]} selectable>
                {snippet.content}
              </Text>
            )}
            {hasImage && (
              <Image
                source={{ uri: snippet.imageUri }}
                style={styles.expandedImage}
                resizeMode="contain"
              />
            )}
          </View>

          <View style={[styles.divider, { backgroundColor: colors.outlineVariant }]} />

          <View style={styles.actionBar}>
            <CardAction
              icon="push-pin"
              label={snippet.pinned ? t('card.unpin') : t('card.pin')}
              color={colors.primary}
              onPress={handlePin}
            />
            <CardAction icon="edit" label={t('card.edit')} color={colors.primary} onPress={handleEdit} />
            <CardAction icon="delete-outline" label={t('card.delete')} color={colors.error} onPress={handleDelete} />
          </View>
        </>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    borderRadius: Shape.medium,
    marginHorizontal: Spacing.lg,
    marginVertical: Spacing.xs,
    overflow: 'hidden',
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 72,
    paddingLeft: Spacing.lg,
    paddingRight: Spacing.md,
    paddingVertical: Spacing.sm,
    gap: Spacing.md,
  },

  avatar: {
    width: 40,
    height: 40,
    borderRadius: Shape.full,
    alignItems: 'center',
    justifyContent: 'center',
  },

  textBlock: {
    flex: 1,
    gap: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  title: { flexShrink: 1 },

  thumbnail: {
    width: 40,
    height: 40,
    borderRadius: Shape.small,
  },

  contentBox: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    gap: Spacing.sm,
  },
  expandedImage: {
    width: '100%',
    height: 160,
    borderRadius: Shape.small,
  },

  divider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: Spacing.lg,
  },
  actionBar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.sm,
    gap: Spacing.xs,
  },
  action: {
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: Shape.full,
    overflow: 'hidden',
  },
});
