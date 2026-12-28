import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  getTranslations,
  persistPreferredLanguage,
  resolveInitialLanguage,
  type SupportedLanguage,
  type TranslationCatalog,
} from '../utils/i18n';

interface I18nContextValue {
  language: SupportedLanguage;
  t: TranslationCatalog;
  setLanguage: (lang: SupportedLanguage) => void;
}

const I18nContext = createContext<I18nContextValue>({
  language: 'fr',
  t: getTranslations('fr'),
  setLanguage: () => {},
});

export const I18nProvider: React.FC<{
  initialLanguage?: SupportedLanguage;
  children: React.ReactNode;
}> = ({ initialLanguage, children }) => {
  const [language, setLanguageState] = useState<SupportedLanguage>(() =>
    resolveInitialLanguage(initialLanguage)
  );

  useEffect(() => {
    persistPreferredLanguage(language);
  }, [language]);

  const setLanguage = useCallback((nextLang: SupportedLanguage) => {
    setLanguageState((prev) => (prev === nextLang ? prev : nextLang));
  }, []);

  const value = useMemo<I18nContextValue>(
    () => ({
      language,
      t: getTranslations(language),
      setLanguage,
    }),
    [language, setLanguage]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
