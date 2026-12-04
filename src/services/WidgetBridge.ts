import { Platform } from 'react-native';
import { MMKV } from 'react-native-mmkv';
import { requestWidgetUpdate } from 'react-native-android-widget';
import type { Snippet } from '../types';
import { SnippetWidget } from '../widget/SnippetWidget';
import { WIDGETS } from '../widget/widgetConfig';

const WIDGET_SNIPPETS_KEY = 'widget_snippets_v1';

let widgetStorage: MMKV | null = null;
function getWidgetStorage(): MMKV {
  if (!widgetStorage) widgetStorage = new MMKV({ id: 'widget_cache_db' });
  return widgetStorage;
}

/**
 * Writes snippets to the widget MMKV cache and triggers a widget redraw.
 * Must stay in sync with widgetTaskHandler.ts (same key + storage id).
 */
export async function syncWidgetData(snippets: Snippet[]): Promise<void> {
  if (Platform.OS !== 'android') return;

  try {
    getWidgetStorage().set(WIDGET_SNIPPETS_KEY, JSON.stringify(snippets));

    await Promise.all(
      WIDGETS.map(w =>
        requestWidgetUpdate({
          widgetName: w.name,
          renderWidget: info => SnippetWidget({ snippets, variant: w.variant, width: info.width, height: info.height }),
        }),
      ),
    );
  } catch {
    // Widget sync is non-critical — never crash the app if it fails
  }
}
