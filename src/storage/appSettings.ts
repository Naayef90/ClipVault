import { MMKV } from 'react-native-mmkv';

/**
 * Small app-wide preferences (language, app lock, save sound). A separate MMKV instance
 * that needs no async setup, so the headless widget task can read it too.
 */
export const appSettings = new MMKV({ id: 'app_settings' });

const SAVE_SOUND_KEY = 'save_sound';

/** Chime when a new snippet is saved. On unless turned off. */
export function getSaveSound(): boolean {
  return appSettings.getBoolean(SAVE_SOUND_KEY) ?? true;
}

export function setSaveSound(on: boolean): void {
  appSettings.set(SAVE_SOUND_KEY, on);
}
