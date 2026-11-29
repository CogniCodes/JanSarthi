import { useApp } from '../context/AppContext';
import { categoryLabel, schemeBlurb } from './catalogue';
import { isLang, translate, type Lang, type MessageKey } from './messages';

export function useI18n() {
  const { selectedLanguage } = useApp();
  const lang: Lang = isLang(selectedLanguage) ? selectedLanguage : 'en';

  function t(key: MessageKey, vars?: Record<string, string | number>) {
    return translate(lang, key, vars);
  }

  return {
    lang,
    t,
    categoryLabel: (slug: string, fallback: string) => categoryLabel(lang, slug, fallback),
    schemeBlurb: (slug: string, fallback: string) => schemeBlurb(lang, slug, fallback),
  };
}
