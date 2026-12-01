import React, { useCallback, useRef, useState } from 'react';
import {
  Alert,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Snippet, SnippetFormData } from '../types';
import { useSnippets } from '../context/SnippetContext';
import { useTheme } from '../context/ThemeContext';
import { purchaseErrorMessage, purchaseOutcomeMessage, useInAppBilling } from '../hooks/useInAppBilling';
import { useClipboardManager } from '../hooks/useClipboardManager';
import { useSnackbar } from '../hooks/useSnackbar';
import { SnippetGrid } from '../components/features/SnippetGrid';
import { SnippetFormModal } from '../components/features/SnippetFormModal';
import { CopyChoiceModal } from '../components/features/CopyChoiceModal';
import { BannerAdContainer } from '../components/features/BannerAdContainer';
import { SnackbarHost } from '../components/common/SnackbarHost';
import AdScheduler from '../services/AdScheduler';
import { SettingsScreen } from './SettingsScreen';
import { Shape, Spacing, Typography } from '../utils/theme';
import { Icon } from '../components/common/Icon';
import { IconButton } from '../components/common/IconButton';
import { readImageAsBase64 } from '../utils/imageStorage';
import { LaunchActivity } from '../utils/nativeModules';

export function HomeScreen() {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { snippets, isLoading, addSnippet, updateSnippet, deleteSnippet, togglePin } = useSnippets();
  const { isAdsRemoved, removeAdsPrice, purchaseAdsRemoval } = useInAppBilling();
  const { copyToClipboard } = useClipboardManager();
  const { current: snackbar, showSnackbar, dismissSnackbar } = useSnackbar();

  const [formVisible,       setFormVisible]       = useState(false);
  const [settingsVisible,   setSettingsVisible]   = useState(false);
  const [editTarget,        setEditTarget]        = useState<Snippet | null>(null);
  const editTargetRef = useRef<Snippet | null>(null);
  const [search,            setSearch]            = useState('');
  const [copyTarget,        setCopyTarget]        = useState<Snippet | null>(null);

  const filtered = search.trim()
    ? snippets.filter(
        s =>
          s.title.toLowerCase().includes(search.toLowerCase()) ||
          s.content.toLowerCase().includes(search.toLowerCase()) ||
          s.category.toLowerCase().includes(search.toLowerCase()),
      )
    : snippets;

  const copyImageByUri = useCallback(async (snippet: Snippet) => {
    if (!snippet.imageUri) return;
    try {
      const b64 = await readImageAsBase64(snippet.imageUri);
      await Clipboard.setImageAsync(b64);
      await showSnackbar(`"${snippet.title}" image copied`, 'success');
    } catch {
      await showSnackbar('Failed to copy image.', 'error');
    }
  }, [showSnackbar]);

  const handleCopy = useCallback(async (snippet: Snippet) => {
    const type = snippet.type ?? 'text';

    if (type === 'both') {
      setCopyTarget(snippet);
      return;
    }

    if (type === 'image' && snippet.imageUri) {
      await copyImageByUri(snippet);
      return;
    }

    const result = await copyToClipboard(snippet.content);
    await showSnackbar(
      result.success ? `"${snippet.title}" copied` : result.error ?? 'Copy failed.',
      result.success ? 'success' : 'error',
    );
  }, [copyToClipboard, copyImageByUri, showSnackbar]);

  const handleCopyText = useCallback(async () => {
    if (!copyTarget) return;
    const result = await copyToClipboard(copyTarget.content);
    await showSnackbar(
      result.success ? `"${copyTarget.title}" text copied` : result.error ?? 'Copy failed.',
      result.success ? 'success' : 'error',
    );
  }, [copyTarget, copyToClipboard, showSnackbar]);

  const handleCopyImage = useCallback(async () => {
    if (!copyTarget) return;
    await copyImageByUri(copyTarget);
  }, [copyTarget, copyImageByUri]);

  const handleShare = useCallback(() => {
    if (!copyTarget) return;
    LaunchActivity.shareSnippet({
      content:  copyTarget.content,
      imageUri: copyTarget.imageUri ?? '',
    });
  }, [copyTarget]);

  const handlePin = useCallback((snippet: Snippet) => {
    togglePin(snippet.id);
  }, [togglePin]);

  const handleDelete = useCallback((snippet: Snippet) => {
    Alert.alert('Delete Snippet', `Delete "${snippet.title}"? This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          deleteSnippet(snippet.id);
          await showSnackbar('Snippet deleted.', 'info');
        },
      },
    ]);
  }, [deleteSnippet, showSnackbar]);

  const handleEdit = useCallback((snippet: Snippet) => {
    editTargetRef.current = snippet;
    setEditTarget(snippet);
    setFormVisible(true);
  }, []);

  const handleFormSubmit = useCallback(async (form: SnippetFormData) => {
    setFormVisible(false);
    const target = editTargetRef.current;
    if (target) {
      editTargetRef.current = null;
      updateSnippet(target.id, form);
      await showSnackbar('Snippet updated.', 'success');
    } else {
      await addSnippet(form);
      await showSnackbar('Snippet created.', 'success');
    }
    AdScheduler.getInstance().onWriteCommit();
  }, [addSnippet, updateSnippet, showSnackbar]);

  const handleRemoveAds = useCallback(() => {
    const priceText = removeAdsPrice ? ` for ${removeAdsPrice}` : '';
    Alert.alert(
      'Remove Ads',
      `Remove all ads and use Snippy offline, forever${priceText}. One-time purchase.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Continue',
          onPress: async () => {
            try {
              const { text, kind } = purchaseOutcomeMessage(await purchaseAdsRemoval());
              await showSnackbar(text, kind);
            } catch (err) {
              await showSnackbar(purchaseErrorMessage(err), 'error');
            }
          },
        },
      ],
    );
  }, [purchaseAdsRemoval, removeAdsPrice, showSnackbar]);

  // Safe top padding — under Android 15 edge-to-edge the window draws behind the
  // status bar, so use the largest reliable inset to keep content clear of it.
  const topPad = Math.max(insets.top, StatusBar.currentHeight ?? 0, 24);

  const fabBottom = 74 + insets.bottom;

  return (
    <View style={[styles.root, { backgroundColor: colors.surface }]}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={colors.surface}
        translucent={false}
      />

      {/* Manual top inset — replaces SafeAreaView which misbehaves on Android */}
      <View style={{ height: topPad }} />

      {/* ── Top app bar (M3 small) ──────────────────────────────────── */}
      <View style={styles.appBar}>
        <View style={styles.appBarTitles}>
          <Text style={[Typography.titleLarge, { color: colors.onSurface }]}>Snippy</Text>
          <Text style={[Typography.labelMedium, { color: colors.onSurfaceVariant }]}>
            {snippets.length} snippet{snippets.length !== 1 ? 's' : ''}
          </Text>
        </View>
        {!isAdsRemoved && (
          <IconButton
            icon="workspace-premium"
            onPress={handleRemoveAds}
            accessibilityLabel="Remove ads"
          />
        )}
        <IconButton
          icon="settings"
          onPress={() => setSettingsVisible(true)}
          accessibilityLabel="Settings"
        />
      </View>

      {/* ── Search bar (M3) ─────────────────────────────────────────── */}
      <View style={[styles.searchBar, { backgroundColor: colors.surfaceContainerHigh }]}>
        <Icon name="search" color={colors.onSurfaceVariant} />
        <TextInput
          style={[styles.searchInput, Typography.bodyLarge, { color: colors.onSurface }]}
          placeholder="Search snippets"
          placeholderTextColor={colors.onSurfaceVariant}
          value={search}
          onChangeText={setSearch}
          returnKeyType="search"
          cursorColor={colors.primary}
          selectionColor={`${colors.primary}50`}
        />
        {search.length > 0 && (
          <IconButton
            icon="close"
            onPress={() => setSearch('')}
            accessibilityLabel="Clear search"
            style={styles.searchClear}
          />
        )}
      </View>

      {/* ── Snippet list ────────────────────────────────────────────── */}
      <View style={styles.list}>
        <SnippetGrid
          snippets={filtered}
          isLoading={isLoading}
          onCopy={handleCopy}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onPin={handlePin}
          ListFooterComponent={<View style={{ height: 88 }} />}
        />
      </View>

      {/* ── Bottom Banner Ad ────────────────────────────────────────── */}
      <View style={[styles.bottomBanner, { backgroundColor: colors.surface, paddingBottom: insets.bottom + 4 }]}>
        <BannerAdContainer />
      </View>

      {/* ── FAB (M3, primary container) ─────────────────────────────── */}
      <Pressable
        onPress={() => { editTargetRef.current = null; setEditTarget(null); setFormVisible(true); }}
        android_ripple={{ color: `${colors.onPrimaryContainer}1A` }}
        style={[styles.fab, { backgroundColor: colors.primaryContainer, bottom: fabBottom }]}
        accessibilityLabel="Add new snippet"
        accessibilityRole="button"
      >
        <Icon name="add" color={colors.onPrimaryContainer} />
      </Pressable>

      {/* ── Overlays ────────────────────────────────────────────────── */}
      <SnippetFormModal
        visible={formVisible}
        editTarget={editTarget}
        onSubmit={handleFormSubmit}
        onCancel={() => setFormVisible(false)}
      />
      <CopyChoiceModal
        visible={copyTarget !== null}
        title={copyTarget?.title ?? ''}
        onCopyText={handleCopyText}
        onCopyImage={handleCopyImage}
        onShare={handleShare}
        onDismiss={() => setCopyTarget(null)}
      />
      <SettingsScreen
        visible={settingsVisible}
        onClose={() => setSettingsVisible(false)}
      />
      <SnackbarHost
        current={snackbar}
        onDismiss={dismissSnackbar}
        bottomOffset={(isAdsRemoved ? 80 : 134) + insets.bottom}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },

  appBar: {
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: Spacing.lg,
    paddingRight: Spacing.xs,
    gap: Spacing.xs,
  },
  appBarTitles: { flex: 1 },

  searchBar: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.xs,
    marginBottom: Spacing.sm,
    borderRadius: Shape.full,
    paddingLeft: Spacing.lg,
    paddingRight: Spacing.xs,
    gap: Spacing.lg,
  },
  searchInput: { flex: 1, padding: 0, margin: 0 },
  searchClear: { marginRight: Spacing.xs },

  list: { flex: 1 },

  bottomBanner: {
    alignItems: 'center',
    paddingTop: 4,
  },

  fab: {
    position: 'absolute',
    right: Spacing.lg,
    width: 56,
    height: 56,
    borderRadius: Shape.large,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
    overflow: 'hidden',
  },
});
