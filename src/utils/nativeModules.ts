import { NativeModules } from 'react-native';
import i18n, { currentLanguage, isRTLLanguage } from '../i18n';
import type en from '../i18n/locales/en';

interface AndroidToastInterface {
  show(message: string): void;
}

interface CopyChoiceData {
  title: string;
  content: string;
  imageUri: string;
  strings?: Record<string, string>;
  rtl?: boolean;
}

interface LaunchActivityInterface {
  openCopyChoice(data: CopyChoiceData): void;
  shareSnippet(data: { content: string; imageUri: string; chooserTitle?: string }): void;
  restartApp(): void;
  setSecure(secure: boolean): void;
  moveToBack(): void;
  openApp(url: string): void;
}

export const AndroidToast: AndroidToastInterface =
  NativeModules.AndroidToast ?? { show: () => {} };

export const LaunchActivity: LaunchActivityInterface =
  NativeModules.LaunchActivity ?? {
    openCopyChoice: () => {},
    shareSnippet: () => {},
    restartApp: () => {},
    setSecure: () => {},
    moveToBack: () => {},
    openApp: () => {},
  };

/** Every string the native "Copy as…" popup shows, in the current language. */
export function nativeCopyChoiceStrings(): Record<string, string> {
  const keys = Object.keys(i18n.getResource('en', 'translation', 'nativeCopyChoice') as typeof en.nativeCopyChoice);
  return Object.fromEntries(keys.map(k => [k, i18n.t(`nativeCopyChoice.${k}`)]));
}

/** Opens the native "Copy as…" popup with translated text. */
export function openCopyChoice(data: { title: string; content: string; imageUri: string }): void {
  LaunchActivity.openCopyChoice({
    ...data,
    strings: nativeCopyChoiceStrings(),
    rtl: isRTLLanguage(currentLanguage()),
  });
}
