import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  View,
  type ListRenderItem,
} from 'react-native';
import type { Snippet } from '../../types';
import { SnippetCard } from './SnippetCard';
import { useTheme } from '../../context/ThemeContext';
import { Icon } from '../common/Icon';
import { useTranslation } from 'react-i18next';
import { Typography } from '../../utils/theme';

interface SnippetGridProps {
  snippets: Snippet[];
  isLoading: boolean;
  onCopy: (snippet: Snippet) => void;
  onEdit: (snippet: Snippet) => void;
  onDelete: (snippet: Snippet) => void;
  onPin: (snippet: Snippet) => void;
  ListHeaderComponent?: React.ReactElement;
  ListFooterComponent?: React.ReactElement;
}

function EmptyState({ colors }: { colors: { onSurfaceVariant: string; onSurface: string } }) {
  const { t } = useTranslation();
  return (
    <View style={styles.emptyContainer}>
      <Icon name="content-paste" size={56} color={colors.onSurfaceVariant} />
      <Text style={[Typography.titleLarge, { color: colors.onSurface }]}>{t('grid.emptyTitle')}</Text>
      <Text style={[Typography.bodyMedium, styles.emptyBody, { color: colors.onSurfaceVariant }]}>
        {t('grid.emptyBody')}
      </Text>
    </View>
  );
}

export function SnippetGrid({
  snippets,
  isLoading,
  onCopy,
  onEdit,
  onDelete,
  onPin,
  ListHeaderComponent,
  ListFooterComponent,
}: SnippetGridProps) {
  const { colors } = useTheme();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const renderItem = useCallback<ListRenderItem<Snippet>>(
    ({ item }) => (
      <SnippetCard
        snippet={item}
        expanded={expandedId === item.id}
        onExpand={setExpandedId}
        onCopy={onCopy}
        onEdit={onEdit}
        onDelete={onDelete}
        onPin={onPin}
      />
    ),
    [expandedId, onCopy, onEdit, onDelete, onPin],
  );

  const keyExtractor = useCallback((item: Snippet) => item.id, []);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <FlatList
      data={snippets}
      renderItem={renderItem}
      keyExtractor={keyExtractor}
      numColumns={1}
      contentContainerStyle={[
        styles.listContent,
        snippets.length === 0 && styles.listContentEmpty,
      ]}
      ListHeaderComponent={ListHeaderComponent}
      ListFooterComponent={ListFooterComponent}
      ListEmptyComponent={<EmptyState colors={colors} />}
      showsVerticalScrollIndicator={false}
      removeClippedSubviews
      maxToRenderPerBatch={12}
      windowSize={7}
      initialNumToRender={12}
    />
  );
}

const styles = StyleSheet.create({
  listContent: {
    paddingTop: 4,
    paddingBottom: 80,
  },
  listContentEmpty: {
    flexGrow: 1,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    paddingVertical: 64,
    gap: 12,
  },
  emptyBody: { textAlign: 'center' },
});
