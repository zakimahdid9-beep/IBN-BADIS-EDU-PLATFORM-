import React, { createContext, useContext, useState, useEffect } from 'react';
import type { Language, Direction, TranslationSchema, LanguageOption } from '../types/i18n';
import { translations, availableLanguages, defaultLanguage } from '../i18n';

interface I18nContextType {
  language: Language;
  direction: Direction;
  t: TranslationSchema;
  currentLanguageOption: LanguageOption;
  setLanguage: (lang: Language) => void;
  availableLanguages: LanguageOption[];
}

const I18nContext = createContext<I18nContextType | undefined>(undefined);

const STORAGE_KEY = 'ibn_badis_language';

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as Language;
      if (saved && (saved === 'ar' || saved === 'fr' || saved === 'en')) {
        return saved;
      }
    } catch {
      // ignore
    }
    return defaultLanguage;
  });

  const currentOption = availableLanguages.find((l) => l.code === language) || availableLanguages[0];
  const direction: Direction = currentOption.direction;
  const t = translations[language] || translations.ar;

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = direction;
    try {
      localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // ignore
    }
  }, [language, direction]);

  const setLanguage = (lang: Language) => {
    if (lang === 'ar' || lang === 'fr' || lang === 'en') {
      setLanguageState(lang);
    }
  };

  return (
    <I18nContext.Provider
      value={{
        language,
        direction,
        t,
        currentLanguageOption: currentOption,
        setLanguage,
        availableLanguages,
      }}
    >
      {children}
    </I18nContext.Provider>
  );
};

export const useI18n = (): I18nContextType => {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return context;
};
