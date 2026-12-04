import type { Language, LanguageOption, TranslationSchema } from '../types/i18n';
import { arTranslations } from './ar';
import { frTranslations } from './fr';
import { enTranslations } from './en';

export const translations: Record<Language, TranslationSchema> = {
  ar: arTranslations,
  fr: frTranslations,
  en: enTranslations,
};

export const availableLanguages: LanguageOption[] = [
  {
    code: 'ar',
    label: 'العربية',
    nativeLabel: 'العربية',
    flag: 'DZ',
    direction: 'rtl',
  },
  {
    code: 'fr',
    label: 'Français',
    nativeLabel: 'Français',
    flag: 'FR',
    direction: 'ltr',
  },
  {
    code: 'en',
    label: 'English',
    nativeLabel: 'English',
    flag: 'EN',
    direction: 'ltr',
  },
];

export const defaultLanguage: Language = 'ar';
