import type { Lang } from '../i18n/messages';

/** BCP-47 tags for the 12 languages offered in the site header. */
export const SPEECH_LANG_TAGS: Record<Lang, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  mr: 'mr-IN',
  bn: 'bn-IN',
  ta: 'ta-IN',
  te: 'te-IN',
  gu: 'gu-IN',
  kn: 'kn-IN',
  ml: 'ml-IN',
  or: 'or-IN',
  pa: 'pa-IN',
  as: 'as-IN',
};

export function toSpeechLang(lang: Lang): string {
  return SPEECH_LANG_TAGS[lang] ?? 'en-IN';
}

export function speakText(text: string, bcp47: string): void {
  if (typeof window === 'undefined' || !window.speechSynthesis || !text.trim()) return;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = bcp47;
  const voices = window.speechSynthesis.getVoices();
  const exact = voices.find((voice) => voice.lang.toLowerCase() === bcp47.toLowerCase());
  const prefix = voices.find((voice) =>
    voice.lang.toLowerCase().startsWith(bcp47.slice(0, 2).toLowerCase())
  );
  const match = exact ?? prefix;
  if (match) utterance.voice = match;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}
