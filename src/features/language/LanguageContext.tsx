import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { secureStorage } from '../../services/storage/secureStorage';

const LANGUAGE_KEY = 'moksha.language';

export type AppLanguage = 'hi' | 'en';

interface LanguageContextValue {
  language: AppLanguage;
  setLanguage: (language: AppLanguage) => void;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

let currentLanguage: AppLanguage = 'hi';

/** The language in use right now, for plain functions that cannot call hooks (date formatting etc.). */
export const getCurrentLanguage = (): AppLanguage => currentLanguage;

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Hindi is pre-selected on the language screen.
  const [language, setLanguageState] = useState<AppLanguage>('hi');
  // The chosen language is kept on the phone, so a signed-in user does not see the language screen again.
  useEffect(() => {
    secureStorage.get(LANGUAGE_KEY).then(saved => {
      if (saved === 'hi' || saved === 'en') {
        setLanguageState(saved);
      }
    });
  }, []);
  const setLanguage = useCallback((next: AppLanguage) => {
    setLanguageState(next);
    secureStorage.set(LANGUAGE_KEY, next);
  }, []);
  // Kept in sync during render so helpers called while rendering already see the new language.
  currentLanguage = language;
  const value = useMemo(() => ({ language, setLanguage }), [language, setLanguage]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export const useLanguage = (): LanguageContextValue => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used inside <LanguageProvider>');
  }
  return context;
};
