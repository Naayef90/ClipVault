import React from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface CopyChoiceModalProps {
  visible: boolean;
  title: string;
  onCopyText: () => void;
  onCopyImage: () => void;
  onShare: () => void;
  onDismiss: () => void;
}

const ORANGE = '#F97316';
const ORANGE_DARK = '#EA580C';
const ORANGE_DIM = 'rgba(249,115,22,0.12)';

export function CopyChoiceModal({
  visible,
  title,
  onCopyText,
  onCopyImage,
  onShare,
  onDismiss,
}: CopyChoiceModalProps) {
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
      <Pressable style={styles.backdrop} onPress={onDismiss}>
        <Pressable style={[styles.sheet, { paddingBottom: Math.max(bottomInset, 16) + 8 }]} onPress={() => {}}>
          {/* Handle bar */}
          <View style={styles.handleBar} />

          {/* Title */}
          <Text style={styles.title} numberOfLines={1}>
            {title || 'Copy as…'}
          </Text>
          <Text style={styles.subtitle}>Choose what to copy to clipboard</Text>

          {/* Options */}
          <View style={styles.options}>
            <TouchableOpacity
              style={styles.option}
              activeOpacity={0.75}
              onPress={handle(onCopyText)}
            >
              <View style={[styles.optionIcon, { backgroundColor: ORANGE_DIM }]}>
                <Text style={styles.optionEmoji}>📝</Text>
              </View>
              <View style={styles.optionText}>
                <Text style={styles.optionLabel}>Copy Text</Text>
                <Text style={styles.optionDesc}>Copy the text content only</Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity
              style={styles.option}
              activeOpacity={0.75}
              onPress={handle(onCopyImage)}
            >
              <View style={[styles.optionIcon, { backgroundColor: ORANGE_DIM }]}>
                <Text style={styles.optionEmoji}>🖼️</Text>
              </View>
              <View style={styles.optionText}>
                <Text style={styles.optionLabel}>Copy Image</Text>
                <Text style={styles.optionDesc}>Copy the image only</Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity
              style={[styles.option, styles.optionHighlighted]}
              activeOpacity={0.75}
              onPress={handle(onShare)}
            >
              <View style={[styles.optionIcon, { backgroundColor: `${ORANGE}22` }]}>
                <Text style={styles.optionEmoji}>🔗</Text>
              </View>
              <View style={styles.optionText}>
                <Text style={[styles.optionLabel, { color: ORANGE }]}>Share…</Text>
                <Text style={styles.optionDesc}>Text + Image via share sheet</Text>
              </View>
              <Text style={[styles.chevron, { color: ORANGE }]}>›</Text>
            </TouchableOpacity>
          </View>

          {/* Cancel */}
          <TouchableOpacity
            style={styles.cancelBtn}
            activeOpacity={0.7}
            onPress={onDismiss}
          >
            <Text style={styles.cancelLabel}>Cancel</Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1,
    borderColor: `${ORANGE}33`,
  },
  handleBar: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: ORANGE,
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 16,
    opacity: 0.6,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1C1208',
    paddingHorizontal: 20,
    marginBottom: 3,
  },
  subtitle: {
    fontSize: 12,
    color: ORANGE_DARK,
    paddingHorizontal: 20,
    marginBottom: 18,
  },
  options: {
    marginHorizontal: 14,
    borderRadius: 14,
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: `${ORANGE}33`,
    overflow: 'hidden',
    marginBottom: 14,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 12,
  },
  optionHighlighted: {
    backgroundColor: `${ORANGE}14`,
  },
  optionIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  optionEmoji: { fontSize: 18 },
  optionText: { flex: 1 },
  optionLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1C1208',
    marginBottom: 2,
  },
  optionDesc: {
    fontSize: 11,
    color: '#9A6A3A',
  },
  chevron: {
    fontSize: 22,
    color: '#C2854A',
    fontWeight: '300',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: `${ORANGE}33`,
    marginLeft: 66,
  },
  cancelBtn: {
    marginHorizontal: 14,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: '#FFF7ED',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: `${ORANGE}33`,
  },
  cancelLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: ORANGE_DARK,
  },
});
