import { useCallback } from 'react';
import { AppLanguage, getCurrentLanguage, useLanguage } from '../features/language/LanguageContext';
import { HI } from './hi';

export type TranslateVars = Record<string, string | number>;

/**
 * Looks `text` (the English wording) up in the dictionary of `language`.
 * English is returned as is; a Hindi text with no translation falls back to English.
 * `{name}` placeholders are filled from `vars`.
 */
export const translate = (language: AppLanguage, text: string, vars?: TranslateVars): string => {
  const base = language === 'hi' ? HI[text] ?? text : text;
  if (!vars) {
    return base;
  }
  return base.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in vars ? String(vars[key]) : match,
  );
};

/** Translation for non-component code, using the language chosen right now. */
export const tr = (text: string, vars?: TranslateVars): string =>
  translate(getCurrentLanguage(), text, vars);

/** `t('Pending')` inside components; the screen re-renders when the language changes. */
export const useT = () => {
  const { language } = useLanguage();
  const t = useCallback(
    (text: string, vars?: TranslateVars) => translate(language, text, vars),
    [language],
  );
  return { t, language, isHindi: language === 'hi' };
};
