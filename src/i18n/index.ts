// Hermes has no Intl.PluralRules; i18next needs it for plural keys
// (Arabic has six plural forms).
import 'intl-pluralrules';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLocales } from 'expo-localization';
import { I18nManager } from 'react-native';
import { MMKV } from 'react-native-mmkv';
import en from './locales/en';
import ar from './locales/ar';
import es from './locales/es';
import { SNIPPET_CATEGORIES } from '../types';

export type AppLanguage = 'en' | 'ar' | 'es';
export type LanguagePref = 'system' | AppLanguage;

/** Native names, shown untranslated in the language picker. */
export const LANGUAGE_NAMES: Record<AppLanguage, string> = {
  en: 'English',
  ar: 'العربية',
  es: 'Español',
};

// Own MMKV instance so the headless widget task can read it without the
// main app's storage being initialised.
const settings = new MMKV({ id: 'app_settings' });
const LANGUAGE_KEY = 'language';
const RTL_RESTART_KEY = 'rtl_restart_at';

export function getLanguagePref(): LanguagePref {
  const v = settings.getString(LANGUAGE_KEY);
  return v === 'en' || v === 'ar' || v === 'es' ? v : 'system';
}

function systemLanguage(): AppLanguage {
  const code = getLocales()[0]?.languageCode;
  return code === 'ar' || code === 'es' ? code : 'en';
}

export function resolveLanguage(pref: LanguagePref = getLanguagePref()): AppLanguage {
  return pref === 'system' ? systemLanguage() : pref;
}

export const isRTLLanguage = (lang: AppLanguage) => lang === 'ar';

if (!i18n.isInitialized) {
  void i18n.use(initReactI18next).init({
    resources: {
      en: { translation: en },
      ar: { translation: ar },
      es: { translation: es },
    },
    lng: resolveLanguage(),
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
    initAsync: false,
    returnNull: false,
  });
}

export function currentLanguage(): AppLanguage {
  const l = i18n.language;
  return l === 'ar' || l === 'es' ? l : 'en';
}

/**
 * Points React Native's layout direction at the current language.
 * Takes effect on the next app start; returns true when a restart is
 * needed for the layout to match.
 */
export function applyLayoutDirection(): boolean {
  const rtl = isRTLLanguage(currentLanguage());
  // allowRTL(false) is what keeps an Arabic phone left-to-right when the
  // user picks English or Spanish.
  I18nManager.allowRTL(rtl);
  I18nManager.forceRTL(rtl);
  return I18nManager.isRTL !== rtl;
}

/**
 * Whether boot should restart the app to fix the layout direction. Limited to
 * once every 30 s so a device that ignores the setting can't loop forever.
 */
export function shouldRestartForDirection(): boolean {
  if (!applyLayoutDirection()) return false;
  const last = settings.getNumber(RTL_RESTART_KEY) ?? 0;
  if (Date.now() - last < 30_000) return false;
  settings.set(RTL_RESTART_KEY, Date.now());
  return true;
}

/** Saves the choice and switches text. Returns true if the app must restart. */
export async function setLanguagePref(pref: LanguagePref): Promise<boolean> {
  if (pref === 'system') settings.delete(LANGUAGE_KEY);
  else settings.set(LANGUAGE_KEY, pref);
  await i18n.changeLanguage(resolveLanguage(pref));
  return applyLayoutDirection();
}

/** Built-in categories are stored in English; show them translated. */
export function categoryLabel(category: string): string {
  return (SNIPPET_CATEGORIES as readonly string[]).includes(category)
    ? i18n.t(`categories.${category}`)
    : category;
}

export default i18n;
