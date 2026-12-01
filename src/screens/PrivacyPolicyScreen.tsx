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
import { useTheme } from '../context/ThemeContext';
import { Shape, Spacing, Typography } from '../utils/theme';
import { IconButton } from '../components/common/IconButton';

const SCREEN_HEIGHT = Dimensions.get('window').height;

interface PrivacyPolicyScreenProps {
  visible: boolean;
  onClose: () => void;
}

const SECTIONS = [
  {
    title: 'Overview',
    body: 'Snippy ("the App") is a clipboard snippet manager that lets you save, organise, and quickly copy text and images on your Android device. We are committed to protecting your privacy. This policy explains what data the App collects, how it is used, and your rights.',
  },
  {
    title: 'Data We Collect',
    body: 'We (the developer) do not collect, receive, or store any of your personal data.\n\n• Snippet content: the titles, text, images, colours, and categories you create are stored only on your device.\n• No account, login, or registration is required.\n• We do not run our own analytics or crash reporting.\n\nThe App does include Google AdMob, a third-party advertising service, which collects some device data as described under "Advertising" below.',
  },
  {
    title: 'Local Storage',
    body: "All snippet data, including any images you attach, is stored in the App's private storage on your device, which other apps cannot access. The App does not add its own encryption layer; your data is protected by Android's built-in device encryption and your screen lock. Snippets are excluded from Android backups and are deleted when you uninstall the App. Please do not store passwords or other sensitive secrets in the App.",
  },
  {
    title: 'Camera & Photos',
    body: 'The App accesses your camera or photo library only when you choose to attach an image to a snippet. The selected image is copied into the App\'s private storage. Images are never uploaded.',
  },
  {
    title: 'Clipboard Access',
    body: 'The App writes to your device clipboard only when you explicitly tap "Copy" on a snippet. The App does not read your clipboard in the background, does not monitor clipboard changes, and does not access clipboard content from other apps.',
  },
  {
    title: 'Home Screen Widget',
    body: 'If you add a Snippy widget, it shows your snippet titles and text on your home screen, where anyone who can see your unlocked screen can read them. To show them, the App keeps a copy of your snippets in its private storage for the widget. Remove the widget if you do not want snippets visible on your home screen.',
  },
  {
    title: 'Advertising',
    body: "The App shows banner and full-screen advertisements served by Google AdMob. To deliver ads, measure them, and prevent fraud, AdMob may collect your device's advertising ID, IP address, and app interaction data, as described in Google's privacy policy (policies.google.com/privacy). The App requests non-personalised ads only. You can reset or delete your advertising ID in your device's Google settings.",
  },
  {
    title: 'Purchases',
    body: 'You can buy "Remove Ads", a one-time in-app purchase, through Google Play. Payment is processed entirely by Google Play under Google\'s privacy policy; we never see or store your payment details. The App asks Google Play whether your Google account owns this purchase so it can turn ads off and restore the purchase after a reinstall. We receive only the order information Google Play provides to all developers, such as the order ID, date, price, and country.',
  },
  {
    title: 'Internet Permission',
    body: 'The App uses internet access to load advertisements through Google AdMob and to check purchases with Google Play. Your snippets are never sent over the internet.',
  },
  {
    title: "Children's Privacy",
    body: 'The App is not directed at children under the age of 13. We do not knowingly collect personal information from children.',
  },
  {
    title: 'Changes to This Policy',
    body: "We may update this Privacy Policy from time to time. Any changes will be reflected in the App's settings screen. Continued use of the App after changes constitutes acceptance of the updated policy.",
  },
  {
    title: 'Contact',
    body: 'If you have any questions about this Privacy Policy or your data, please contact us at:\n\nhorizenapps@gmail.com',
  },
];

export function PrivacyPolicyScreen({ visible, onClose }: PrivacyPolicyScreenProps) {
  const { colors, isDark } = useTheme();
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
        <IconButton icon="arrow-back" onPress={onClose} accessibilityLabel="Back" color={colors.onSurface} />
        <Text style={[Typography.titleLarge, { color: colors.onSurface }]}>Privacy policy</Text>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={[Typography.bodySmall, styles.lastUpdated, { color: colors.onSurfaceVariant }]}>
          Last updated: December 2026
        </Text>

        {SECTIONS.map((section) => (
          <View key={section.title} style={[styles.card, { backgroundColor: colors.surfaceContainerLow }]}>
            <Text style={[Typography.titleMedium, { color: colors.onSurface }]}>
              {section.title}
            </Text>
            <Text style={[Typography.bodyMedium, { color: colors.onSurfaceVariant }]}>
              {section.body}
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
