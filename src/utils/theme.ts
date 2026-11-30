import type { TextStyle } from 'react-native';
import type { ThemeColors } from '../types';

/**
 * Material Design 3 color schemes generated from the seed color #6750A4
 * (the M3 baseline). Use these roles — never raw hex — in components, and
 * keep tonal pairs together (primary + onPrimary, surfaceContainer + onSurface…).
 */
export const M3LightColors: ThemeColors = {
  primary:                 '#6750A4',
  onPrimary:               '#FFFFFF',
  primaryContainer:        '#EADDFF',
  onPrimaryContainer:      '#21005D',
  secondary:               '#625B71',
  onSecondary:             '#FFFFFF',
  secondaryContainer:      '#E8DEF8',
  onSecondaryContainer:    '#1D192B',
  tertiary:                '#7D5260',
  onTertiary:              '#FFFFFF',
  tertiaryContainer:       '#FFD8E4',
  onTertiaryContainer:     '#31111D',
  error:                   '#B3261E',
  onError:                 '#FFFFFF',
  errorContainer:          '#F9DEDC',
  onErrorContainer:        '#410E0B',
  surface:                 '#FEF7FF',
  onSurface:               '#1D1B20',
  surfaceVariant:          '#E7E0EC',
  onSurfaceVariant:        '#49454F',
  surfaceContainerLowest:  '#FFFFFF',
  surfaceContainerLow:     '#F7F2FA',
  surfaceContainer:        '#F3EDF7',
  surfaceContainerHigh:    '#ECE6F0',
  surfaceContainerHighest: '#E6E0E9',
  background:              '#FEF7FF',
  onBackground:            '#1D1B20',
  outline:                 '#79747E',
  outlineVariant:          '#CAC4D0',
  inverseSurface:          '#322F35',
  inverseOnSurface:        '#F5EFF7',
  inversePrimary:          '#D0BCFF',
  success:                 '#2E7D32',
  scrim:                   '#000000',
};

export const M3DarkColors: ThemeColors = {
  primary:                 '#D0BCFF',
  onPrimary:               '#381E72',
  primaryContainer:        '#4F378B',
  onPrimaryContainer:      '#EADDFF',
  secondary:               '#CCC2DC',
  onSecondary:             '#332D41',
  secondaryContainer:      '#4A4458',
  onSecondaryContainer:    '#E8DEF8',
  tertiary:                '#EFB8C8',
  onTertiary:              '#492532',
  tertiaryContainer:       '#633B48',
  onTertiaryContainer:     '#FFD8E4',
  error:                   '#F2B8B5',
  onError:                 '#601410',
  errorContainer:          '#8C1D18',
  onErrorContainer:        '#F9DEDC',
  surface:                 '#141218',
  onSurface:               '#E6E0E9',
  surfaceVariant:          '#49454F',
  onSurfaceVariant:        '#CAC4D0',
  surfaceContainerLowest:  '#0F0D13',
  surfaceContainerLow:     '#1D1B20',
  surfaceContainer:        '#211F26',
  surfaceContainerHigh:    '#2B2930',
  surfaceContainerHighest: '#36343B',
  background:              '#141218',
  onBackground:            '#E6E0E9',
  outline:                 '#938F99',
  outlineVariant:          '#49454F',
  inverseSurface:          '#E6E0E9',
  inverseOnSurface:        '#322F35',
  inversePrimary:          '#6750A4',
  success:                 '#81C995',
  scrim:                   '#000000',
};

/** Appends an alpha channel (0–1) to a #RRGGBB color — for M3 state layers. */
export function withAlpha(hex: string, alpha: number): string {
  const a = Math.round(Math.min(1, Math.max(0, alpha)) * 255)
    .toString(16)
    .padStart(2, '0');
  return `${hex.slice(0, 7)}${a}`;
}

/** M3 state-layer opacities. */
export const StateLayer = {
  hover:   0.08,
  focus:   0.10,
  pressed: 0.10,
  dragged: 0.16,
} as const;

/** M3 shape corner tokens (dp). */
export const Shape = {
  none:                0,
  extraSmall:          4,
  small:               8,
  medium:              12,
  large:               16,
  largeIncreased:      20,
  extraLarge:          28,
  extraLargeIncreased: 32,
  full:                9999,
} as const;

/** 8dp-grid spacing tokens (with 4dp half-steps). */
export const Spacing = {
  xs:  4,
  sm:  8,
  md:  12,
  lg:  16,
  xl:  24,
  xxl: 32,
} as const;

type TypeStyle = Pick<TextStyle, 'fontSize' | 'lineHeight' | 'fontWeight' | 'letterSpacing'>;

/** M3 type scale (Roboto is the Android system default). */
export const Typography = {
  displayLarge:   { fontSize: 57, lineHeight: 64, fontWeight: '400', letterSpacing: -0.25 },
  displayMedium:  { fontSize: 45, lineHeight: 52, fontWeight: '400', letterSpacing: 0 },
  displaySmall:   { fontSize: 36, lineHeight: 44, fontWeight: '400', letterSpacing: 0 },
  headlineLarge:  { fontSize: 32, lineHeight: 40, fontWeight: '400', letterSpacing: 0 },
  headlineMedium: { fontSize: 28, lineHeight: 36, fontWeight: '400', letterSpacing: 0 },
  headlineSmall:  { fontSize: 24, lineHeight: 32, fontWeight: '400', letterSpacing: 0 },
  titleLarge:     { fontSize: 22, lineHeight: 28, fontWeight: '400', letterSpacing: 0 },
  titleMedium:    { fontSize: 16, lineHeight: 24, fontWeight: '500', letterSpacing: 0.15 },
  titleSmall:     { fontSize: 14, lineHeight: 20, fontWeight: '500', letterSpacing: 0.1 },
  bodyLarge:      { fontSize: 16, lineHeight: 24, fontWeight: '400', letterSpacing: 0.5 },
  bodyMedium:     { fontSize: 14, lineHeight: 20, fontWeight: '400', letterSpacing: 0.25 },
  bodySmall:      { fontSize: 12, lineHeight: 16, fontWeight: '400', letterSpacing: 0.4 },
  labelLarge:     { fontSize: 14, lineHeight: 20, fontWeight: '500', letterSpacing: 0.1 },
  labelMedium:    { fontSize: 12, lineHeight: 16, fontWeight: '500', letterSpacing: 0.5 },
  labelSmall:     { fontSize: 11, lineHeight: 16, fontWeight: '500', letterSpacing: 0.5 },
} satisfies Record<string, TypeStyle>;
