import React, { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../context/ThemeContext';
import { Shape, Spacing, StateLayer, Typography, withAlpha } from '../../utils/theme';
import { Icon } from '../common/Icon';
import { LaunchActivity } from '../../utils/nativeModules';
import { ALL_SHARE_PACKAGES, MAX_SHARE_APPS, SHARE_APPS } from '../../constants/shareApps';

interface InstalledShareApp {
  id: string;
  label: string;
  icon: string;
}

/** Which supported apps are installed, with their own names and icons. */
async function loadInstalledShareApps(): Promise<InstalledShareApp[]> {
  const found = await LaunchActivity.getInstalledApps(ALL_SHARE_PACKAGES);
  const byPackage = new Map(found.map(a => [a.package, a]));
  return SHARE_APPS.flatMap(app => {
    const hit = app.packages.map(p => byPackage.get(p)).find(Boolean);
    return hit ? [{ id: app.id, label: hit.label || app.name, icon: hit.icon }] : [];
  });
}

interface ShareAppPickerProps {
  selected: string[];
  onChange: (ids: string[]) => void;
}

/** Up to 3 apps a snippet can be sent to from the widget popup. */
export function ShareAppPicker({ selected, onChange }: ShareAppPickerProps) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  const [apps, setApps] = useState<InstalledShareApp[] | null>(null);
  const [showMax, setShowMax] = useState(false);

  useEffect(() => {
    let alive = true;
    loadInstalledShareApps()
      .then(list => { if (alive) setApps(list); })
      .catch(() => { if (alive) setApps([]); });
    return () => { alive = false; };
  }, []);

  const toggle = (id: string) => {
    if (selected.includes(id)) {
      setShowMax(false);
      onChange(selected.filter(s => s !== id));
    } else if (selected.length >= MAX_SHARE_APPS) {
      setShowMax(true);
    } else {
      onChange([...selected, id]);
    }
  };

  return (
    <View style={styles.section}>
      <Text style={[Typography.titleSmall, { color: colors.onSurfaceVariant }]}>
        {t('form.quickShare')}
      </Text>
      <Text style={[Typography.bodySmall, { color: colors.onSurfaceVariant }]}>
        {t('form.quickShareHint')}
      </Text>

      {apps !== null && apps.length === 0 && (
        <Text style={[Typography.bodyMedium, { color: colors.onSurfaceVariant }]}>
          {t('form.quickShareNone')}
        </Text>
      )}

      <View style={styles.grid}>
        {(apps ?? []).map(app => {
          const active = selected.includes(app.id);
          const order = selected.indexOf(app.id) + 1;
          return (
            <Pressable
              key={app.id}
              onPress={() => toggle(app.id)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: active }}
              accessibilityLabel={app.label}
              android_ripple={{ color: withAlpha(colors.onSurface, StateLayer.pressed) }}
              style={[
                styles.tile,
                active
                  ? { backgroundColor: colors.secondaryContainer, borderColor: colors.primary }
                  : { borderColor: colors.outlineVariant },
              ]}
            >
              <Image source={{ uri: `data:image/png;base64,${app.icon}` }} style={styles.icon} />
              <Text
                numberOfLines={1}
                style={[
                  Typography.labelMedium,
                  styles.label,
                  { color: active ? colors.onSecondaryContainer : colors.onSurface },
                ]}
              >
                {app.label}
              </Text>
              {active && (
                <View style={[styles.badge, { backgroundColor: colors.primary }]}>
                  <Text style={[Typography.labelSmall, { color: colors.onPrimary }]}>{order}</Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>

      {showMax && (
        <View style={styles.maxRow}>
          <Icon name="info-outline" size={16} color={colors.error} />
          <Text style={[Typography.bodySmall, { color: colors.error }]}>{t('form.quickShareMax')}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: Spacing.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, paddingTop: Spacing.xs },
  tile: {
    width: 84,
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xs,
    borderRadius: Shape.medium,
    borderWidth: 1,
    overflow: 'hidden',
    gap: Spacing.xs,
  },
  icon: { width: 40, height: 40 },
  label: { textAlign: 'center', alignSelf: 'stretch' },
  badge: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 18,
    height: 18,
    borderRadius: Shape.full,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  maxRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
});
