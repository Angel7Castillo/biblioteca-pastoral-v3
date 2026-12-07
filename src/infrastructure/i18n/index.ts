import { es } from './locales/es';
import { en } from './locales/en';
import { pt } from './locales/pt';
import { de } from './locales/de';
import { fr } from './locales/fr';
import { hi } from './locales/hi';
import { SupportedLocale, TranslationDictionary } from './types';

export type { SupportedLocale, TranslationDictionary };

export const SUPPORTED_LOCALES: readonly { readonly code: SupportedLocale; readonly label: string }[] = [
  { code: 'es', label: 'Español' },
  { code: 'en', label: 'English' },
  { code: 'pt', label: 'Português' },
  { code: 'de', label: 'Deutsch' },
  { code: 'fr', label: 'Français' },
  { code: 'hi', label: 'हिन्दी' },
];

const DICTIONARIES: Record<SupportedLocale, TranslationDictionary> = {
  es,
  en,
  pt,
  de,
  fr,
  hi,
};

const LOCALE_STORAGE_KEY = 'bp_v3_locale';

export function getDictionary(locale: SupportedLocale): TranslationDictionary {
  return Object.hasOwn(DICTIONARIES, locale) ? DICTIONARIES[locale] : es;
}

export function loadSavedLocale(): SupportedLocale {
  if (typeof window === 'undefined') return 'es';
  const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
  if (saved && Object.hasOwn(DICTIONARIES, saved)) {
    return saved as SupportedLocale;
  }
  return 'es';
}

export function saveLocale(locale: SupportedLocale): void {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  }
}
