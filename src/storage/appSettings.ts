import { MMKV } from 'react-native-mmkv';

/**
 * Small app-wide preferences (language, app lock). A separate MMKV instance
 * that needs no async setup, so the headless widget task can read it too.
 */
export const appSettings = new MMKV({ id: 'app_settings' });
