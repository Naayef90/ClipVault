import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Alert,
  Animated,
  BackHandler,
  Dimensions,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { purchaseErrorMessage, purchaseOutcomeMessage, useInAppBilling } from '../hooks/useInAppBilling';
import { useSnippets } from '../context/SnippetContext';
import { useSnackbar } from '../hooks/useSnackbar';
import { SnackbarHost } from '../components/common/SnackbarHost';
import { SnippetStorage } from '../storage/SnippetStorage';
import * as Clipboard from 'expo-clipboard';
import Constants from 'expo-constants';
import { Shape, Spacing, StateLayer, Typography, withAlpha } from '../utils/theme';
import { Icon, type IconName } from '../components/common/Icon';
import { IconButton } from '../components/common/IconButton';
import { PrivacyPolicyScreen } from './PrivacyPolicyScreen';

const APP_VERSION = Constants.expoConfig?.version ?? '';

const SCREEN_HEIGHT = Dimensions.get('window').height;

interface SettingsScreenProps {
  visible: boolean;
  onClose: () => void;
}

interface SettingsRowProps {
  icon: IconName;
  label: string;
  sublabel?: string;
  value?: string;
  onPress?: () => void;
  destructive?: boolean;
  disabled?: boolean;
}

function SettingsRow({ icon, label, sublabel, value, onPress, destructive, disabled }: SettingsRowProps) {
  const { colors } = useTheme();
  const interactive = !!onPress && !disabled;
  const accent = destructive ? colors.error : colors.onSurfaceVariant;
  return (
    <Pressable
      onPress={onPress}
      disabled={!interactive}
      accessibilityRole={interactive ? 'button' : undefined}
      android_ripple={interactive ? { color: withAlpha(colors.onSurface, StateLayer.pressed) } : undefined}
      style={[styles.row, { opacity: disabled && onPress ? 0.38 : 1 }]}
    >
      <Icon name={icon} color={accent} />
      <View style={styles.rowText}>
        <Text style={[Typography.bodyLarge, { color: destructive ? colors.error : colors.onSurface }]}>
          {label}
        </Text>
        {sublabel ? (
          <Text style={[Typography.bodyMedium, { color: colors.onSurfaceVariant }]}>{sublabel}</Text>
        ) : null}
      </View>
      {value ? (
        <Text style={[Typography.labelLarge, { color: colors.onSurfaceVariant }]}>{value}</Text>
      ) : interactive ? (
        <Icon name="chevron-right" color={colors.onSurfaceVariant} />
      ) : null}
    </Pressable>
  );
}

function SectionHeader({ title, colors }: { title: string; colors: { primary: string } }) {
  return (
    <Text style={[Typography.titleSmall, styles.sectionHeader, { color: colors.primary }]}>
      {title}
    </Text>
  );
}

function Divider({ colors }: { colors: { outlineVariant: string } }) {
  return <View style={[styles.divider, { backgroundColor: colors.outlineVariant }]} />;
}

export function SettingsScreen({ visible, onClose }: SettingsScreenProps) {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { isAdsRemoved, removeAdsPrice, purchaseAdsRemoval, restorePurchases } = useInAppBilling();
  const { snippets, deleteSnippet } = useSnippets();
  const { current: snackbar, showSnackbar, dismissSnackbar } = useSnackbar();
  const [loading, setLoading] = useState<string | null>(null);
  const [privacyVisible, setPrivacyVisible] = useState(false);

  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (privacyVisible) { setPrivacyVisible(false); return true; }
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [visible, privacyVisible, onClose]);

  // Slide-up animation
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const backdropAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 0,
          useNativeDriver: true,
          bounciness: 0,
          speed: 14,
        }),
        Animated.timing(backdropAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: SCREEN_HEIGHT,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(backdropAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  const handleRemoveAds = useCallback(async () => {
    setLoading('ads');
    try {
      const { text, kind } = purchaseOutcomeMessage(await purchaseAdsRemoval());
      await showSnackbar(text, kind);
    } catch (err) {
      await showSnackbar(purchaseErrorMessage(err), 'error');
    } finally {
      setLoading(null);
    }
  }, [purchaseAdsRemoval, showSnackbar]);

  const handleRestore = useCallback(async () => {
    setLoading('restore');
    try {
      const owned = await restorePurchases();
      await showSnackbar(
        owned ? 'Purchase restored. Ads are off.' : 'No earlier purchase found on this Google account.',
        owned ? 'success' : 'info',
      );
    } catch (err) {
      await showSnackbar(purchaseErrorMessage(err), 'error');
    } finally {
      setLoading(null);
    }
  }, [restorePurchases, showSnackbar]);

  const handleExport = useCallback(async () => {
    const all = SnippetStorage.getAll();
    const json = JSON.stringify(all, null, 2);
    await Clipboard.setStringAsync(json);
    await showSnackbar(`${all.length} snippets copied as JSON`, 'success');
  }, [showSnackbar]);

  const handleClearAll = useCallback(() => {
    if (snippets.length === 0) {
      void showSnackbar('No snippets to delete.', 'info');
      return;
    }
    Alert.alert(
      'Clear All Snippets',
      `This will permanently delete all ${snippets.length} snippets. This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete All',
          style: 'destructive',
          onPress: () => {
            snippets.forEach(s => deleteSnippet(s.id));
            void showSnackbar('All snippets deleted.', 'info');
          },
        },
      ],
    );
  }, [snippets, deleteSnippet, showSnackbar]);

  const [everShown, setEverShown] = React.useState(false);
  React.useEffect(() => { if (visible) setEverShown(true); }, [visible]);
  if (!visible && !everShown) return null;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents={visible ? 'auto' : 'none'}>
      {/* Backdrop */}
      <Animated.View
        style={[styles.backdrop, { opacity: backdropAnim }]}
        pointerEvents={visible ? 'auto' : 'none'}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      </Animated.View>

      {/* Sheet */}
      <Animated.View
        style={[
          styles.sheet,
          { backgroundColor: colors.surface },
          { transform: [{ translateY: slideAnim }] },
        ]}
      >
        <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

        {/* Top app bar */}
        <View style={[styles.header, { paddingTop: Math.max(insets.top, 32) + 4 }]}>
          <IconButton icon="arrow-back" onPress={onClose} accessibilityLabel="Back" color={colors.onSurface} />
          <Text style={[Typography.titleLarge, { color: colors.onSurface }]}>Settings</Text>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* ── Monetization ─────────────────────────────────────────── */}
          <SectionHeader title="Ads" colors={colors} />
          <View style={[styles.card, { backgroundColor: colors.surfaceContainerLow }]}>
            {isAdsRemoved ? (
              <SettingsRow
                icon="workspace-premium"
                label="Ads Removed"
                sublabel="You're enjoying an ad-free experience"
                value="Active"
                disabled
              />
            ) : (
              <SettingsRow
                icon="workspace-premium"
                label="Remove Ads"
                sublabel="One-time purchase for lifetime ad-free"
                value={removeAdsPrice ?? undefined}
                onPress={loading === 'ads' ? undefined : handleRemoveAds}
                disabled={loading === 'ads'}
              />
            )}
            {!isAdsRemoved && (
              <>
                <Divider colors={colors} />
                <SettingsRow
                  icon="restore"
                  label="Restore Purchase"
                  sublabel="Already bought Remove Ads? Get it back here"
                  onPress={loading === 'restore' ? undefined : handleRestore}
                  disabled={loading === 'restore'}
                />
              </>
            )}
            <Divider colors={colors} />
            <SettingsRow
              icon={isAdsRemoved ? 'cloud-done' : 'wifi'}
              label={isAdsRemoved ? 'Offline Access' : 'Internet Required'}
              sublabel={
                isAdsRemoved
                  ? 'App works without an internet connection'
                  : 'Remove Ads to unlock full offline use'
              }
              disabled
            />
          </View>

          {/* ── Widget ───────────────────────────────────────────────── */}
          <SectionHeader title="Home screen widget" colors={colors} />
          <View style={[styles.card, { backgroundColor: colors.surfaceContainerLow }]}>
            <SettingsRow
              icon="widgets"
              label="Many widget sizes available"
              sublabel={'From a small single snippet to a full-page list. Long-press your home screen → "Widgets" → search "Snippy" to pick one.'}
              disabled
            />
          </View>

          {/* ── Data ─────────────────────────────────────────────────── */}
          <SectionHeader title="Data" colors={colors} />
          <View style={[styles.card, { backgroundColor: colors.surfaceContainerLow }]}>
            <SettingsRow icon="inventory-2" label="Snippets Stored" value={`${snippets.length}`} disabled />
            <Divider colors={colors} />
            <SettingsRow
              icon="file-upload"
              label="Export All Snippets"
              sublabel="Copies all snippets as JSON to clipboard"
              onPress={handleExport}
            />
            <Divider colors={colors} />
            <SettingsRow
              icon="delete-sweep"
              label="Clear All Snippets"
              sublabel="Permanently delete every snippet"
              onPress={handleClearAll}
              destructive
            />
          </View>

          {/* ── About ────────────────────────────────────────────────── */}
          <SectionHeader title="About" colors={colors} />
          <View style={[styles.card, { backgroundColor: colors.surfaceContainerLow }]}>
            <SettingsRow icon="apps" label="App Name" value="Snippy" disabled />
            <Divider colors={colors} />
            <SettingsRow icon="info-outline" label="Version" value={APP_VERSION} disabled />
            <Divider colors={colors} />
            <SettingsRow
              icon="privacy-tip"
              label="Privacy Policy"
              sublabel="How we handle your data"
              onPress={() => setPrivacyVisible(true)}
            />
          </View>

          <View style={{ height: 40 }} />
        </ScrollView>

        <SnackbarHost current={snackbar} onDismiss={dismissSnackbar} bottomOffset={24} />
      </Animated.View>

      <PrivacyPolicyScreen
        visible={privacyVisible}
        onClose={() => setPrivacyVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.32)',
  },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    elevation: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: Spacing.xs,
    paddingRight: Spacing.lg,
    paddingBottom: Spacing.sm,
    gap: Spacing.xs,
  },
  scrollView: { flex: 1 },
  scroll: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.lg },
  sectionHeader: {
    marginTop: Spacing.xl,
    marginBottom: Spacing.sm,
    marginLeft: Spacing.lg,
  },
  card: { borderRadius: Shape.large, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    gap: Spacing.lg,
    minHeight: 56,
  },
  rowText: { flex: 1 },
  divider: { height: StyleSheet.hairlineWidth, marginLeft: 56 },
});
