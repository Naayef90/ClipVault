/**
 * Every home-screen widget size Snippy offers. Each entry is a separate
 * widget in the launcher's picker. Keep in sync with:
 *   - app.json → plugins → react-native-android-widget → widgets
 *   - android/app/src/main/AndroidManifest.xml (receivers)
 *   - android/app/src/main/res/xml/widgetprovider_*.xml
 *   - android/app/src/main/java/.../widget/*.java
 */
export type WidgetVariant =
  /** One snippet, no header (2×1). */
  | 'mini'
  /** Scrollable list, no header (3×1, 4×1). */
  | 'strip'
  /** Header + scrollable list. */
  | 'list';

export interface WidgetDefinition {
  name: string;
  label: string;
  variant: WidgetVariant;
}

export const WIDGETS: readonly WidgetDefinition[] = [
  { name: 'MiniSnippetWidget',   label: 'Snippy Mini (2×1)',     variant: 'mini'  },
  { name: 'SlimSnippetWidget',   label: 'Snippy Slim (3×1)',     variant: 'strip' },
  { name: 'SquareSnippetWidget', label: 'Snippy Square (2×2)',   variant: 'list'  },
  { name: 'SnippetWidget',       label: 'Snippy Standard (3×2)', variant: 'list'  },
  { name: 'WideSnippetWidget',   label: 'Snippy Wide (4×2)',     variant: 'list'  },
  { name: 'LargeSnippetWidget',  label: 'Snippy Large (4×4)',    variant: 'list'  },
];

export function variantFor(widgetName: string): WidgetVariant {
  return WIDGETS.find(w => w.name === widgetName)?.variant ?? 'list';
}
