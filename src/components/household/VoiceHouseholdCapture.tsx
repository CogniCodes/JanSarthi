import React, { useEffect, useRef, useState } from 'react';
import { Mic, Square } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../i18n/useI18n';
import { getVoiceServiceStatus, requestGeminiReply, type VoiceServiceStatus } from '../../services/voiceClient';
import type { HouseholdProfile, StateInfo } from '../../types';
import { speakText, toSpeechLang } from '../../utils/speechLanguage';
import {
  VOICE_EXAMPLES,
  applyVoiceFields,
  buildSpokenConfirmation,
  mergeParsedVoice,
  parseHouseholdUtterance,
  type ParsedHouseholdVoice,
} from '../../utils/voiceIntake';

interface SpeechResultItem {
  0: { transcript: string };
  isFinal: boolean;
}

interface SpeechResultEvent {
  results: ArrayLike<SpeechResultItem>;
}

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechResultEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechCtor = new () => BrowserSpeechRecognition;

function recognitionCtor(): SpeechCtor | null {
  if (typeof window === 'undefined') return null;
  const host = window as Window & {
    SpeechRecognition?: SpeechCtor;
    webkitSpeechRecognition?: SpeechCtor;
  };
  return host.SpeechRecognition ?? host.webkitSpeechRecognition ?? null;
}

interface VoiceHouseholdCaptureProps {
  states: StateInfo[];
  onApply: (updater: (current: HouseholdProfile) => HouseholdProfile) => void;
}

export function VoiceHouseholdCapture({ states, onApply }: VoiceHouseholdCaptureProps) {
  const { lang } = useI18n();
  const { languages } = useApp();
  const speechLang = toSpeechLang(lang);
  const languageName = languages.find((item) => item.code === lang)?.nativeLabel ?? speechLang;
  const [transcript, setTranscript] = useState('');
  const [listening, setListening] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [parsed, setParsed] = useState<ParsedHouseholdVoice | null>(null);
  const [reply, setReply] = useState<{ text: string; source: 'browser-confirmation' | 'gemini' } | null>(
    null
  );
  const [voiceStatus, setVoiceStatus] = useState<VoiceServiceStatus | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  useEffect(() => {
    let cancelled = false;
    getVoiceServiceStatus().then((status) => {
      if (!cancelled) setVoiceStatus(status);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      window.speechSynthesis?.cancel();
    };
  }, []);

  function playReply(text: string, audioUrl: string | null) {
    if (audioUrl) {
      const audio = new Audio(`/voice-api${audioUrl}?t=${Date.now()}`);
      audio.play().catch(() => speakText(text, speechLang));
      return;
    }
    speakText(text, speechLang);
  }

  async function applyTranscript(text: string) {
    const spoken = text.trim();
    if (!spoken) {
      setNotice('Say your age, income, state, and occupation, or type them in the box first.');
      return;
    }
    const local = parseHouseholdUtterance(spoken, states);
    onApply((current) => applyVoiceFields(current, local));
    setParsed(local);
    setNotice(null);

    if (voiceStatus?.reachable && voiceStatus.geminiConfigured) {
      const gemini = await requestGeminiReply(spoken, lang, states);
      if (gemini) {
        const merged = mergeParsedVoice(gemini.parsed, local);
        onApply((current) => applyVoiceFields(current, merged));
        setParsed(merged);
        setReply({ text: gemini.reply, source: 'gemini' });
        playReply(gemini.reply, gemini.audioUrl);
        return;
      }
    }

    const confirmation = buildSpokenConfirmation(lang, local);
    setReply({ text: confirmation, source: 'browser-confirmation' });
    speakText(confirmation, speechLang);
  }

  function toggleListening() {
    const Ctor = recognitionCtor();
    if (!Ctor) {
      setNotice(
        'This browser has no speech recognition. Type what you would say, then choose Fill details.'
      );
      return;
    }
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const recognition = new Ctor();
    recognition.lang = speechLang;
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      let text = '';
      let isFinal = false;
      for (let index = 0; index < event.results.length; index += 1) {
        text += event.results[index][0].transcript;
        if (event.results[index].isFinal) isFinal = true;
      }
      setTranscript(text);
      if (isFinal && text.trim()) {
        void applyTranscript(text);
      }
    };
    recognition.onerror = (event) => {
      setListening(false);
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setNotice(
          'Microphone permission was blocked. Type the sentence you would have spoken, then choose Fill details.'
        );
        return;
      }
      if (event.error === 'no-speech') {
        setNotice('No speech was heard. Try again, or type the sentence below.');
        return;
      }
      setNotice(`Speech recognition stopped (${event.error}). You can type the transcript instead.`);
    };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    setNotice(null);
    setListening(true);
    try {
      recognition.start();
    } catch {
      setListening(false);
      setNotice('Speech recognition could not start. Type the transcript and choose Fill details.');
    }
  }

  const statusLine = !voiceStatus
    ? null
    : voiceStatus.geminiConfigured
      ? 'A Gemini reply will be spoken in this language when the voice service accepts the transcript.'
      : voiceStatus.reachable
        ? `${voiceStatus.envVar} is not set. The spoken reply is a confirmation of the details understood here, not a Gemini conversation.`
        : `${voiceStatus.envVar} is not set in this environment, and the voice service on port 8002 is not running. Speech in the browser still fills the form and speaks a confirmation.`;

  return (
    <section
      className="mb-6 rounded-2xl border border-[#CBE8CB] bg-[#F7FBF7] p-4 sm:p-5 space-y-4"
      data-testid="voice-household"
      data-speech-lang={speechLang}
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#16834B] text-white flex items-center justify-center shrink-0">
            <Mic className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-[#22256F]">Speak your household details</h3>
            <p className="text-xs text-[#68718A] mt-1 leading-relaxed max-w-2xl">
              Say your age, annual income, state, and occupation in {languageName}. Listening and the
              spoken reply use <span className="font-bold text-[#252A42]">{speechLang}</span>. You can
              still type every field below.
            </p>
          </div>
        </div>
        <button
          type="button"
          id="voice-mic"
          data-testid="voice-mic"
          onClick={toggleListening}
          aria-pressed={listening}
          className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap ${
            listening ? 'bg-red-600 text-white' : 'bg-[#16834B] text-white hover:bg-[#11663b]'
          }`}
        >
          {listening ? <Square className="w-4 h-4" aria-hidden="true" /> : <Mic className="w-4 h-4" aria-hidden="true" />}
          {listening ? 'Stop' : 'Speak'}
        </button>
      </div>

      <p className="text-xs text-[#252A42] leading-relaxed" data-testid="voice-speech-lang">
        Speech language: {speechLang}
      </p>
      <p className="text-xs text-[#68718A] leading-relaxed">
        Example: <span lang={speechLang}>{VOICE_EXAMPLES[lang]}</span>
      </p>

      <div>
        <label htmlFor="voice-transcript" className="block text-xs font-semibold text-[#252A42] mb-1.5">
          What you said
        </label>
        <textarea
          id="voice-transcript"
          data-testid="voice-transcript"
          value={transcript}
          onChange={(event) => setTranscript(event.target.value)}
          rows={3}
          lang={speechLang}
          placeholder={VOICE_EXAMPLES[lang]}
          className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#D4DAE8] bg-white text-[#252A42]"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          id="voice-fill"
          data-testid="voice-fill"
          onClick={() => void applyTranscript(transcript)}
          className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-[#22256F] text-white text-sm font-bold hover:bg-[#171B54]"
        >
          Fill details and speak confirmation
        </button>
        {reply && (
          <button
            type="button"
            onClick={() => speakText(reply.text, speechLang)}
            className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl border border-[#22256F]/30 bg-white text-sm font-bold text-[#22256F]"
          >
            Play reply again
          </button>
        )}
      </div>

      {parsed && (
        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="rounded-xl bg-white border border-[#E5E7EF] px-3 py-2" data-testid="voice-field-age">
            <dt className="text-[#68718A]">Age</dt>
            <dd className="font-bold text-[#22256F]">{parsed.age ?? '—'}</dd>
          </div>
          <div className="rounded-xl bg-white border border-[#E5E7EF] px-3 py-2" data-testid="voice-field-income">
            <dt className="text-[#68718A]">Income</dt>
            <dd className="font-bold text-[#22256F]">{parsed.income ?? '—'}</dd>
          </div>
          <div className="rounded-xl bg-white border border-[#E5E7EF] px-3 py-2" data-testid="voice-field-state">
            <dt className="text-[#68718A]">State</dt>
            <dd className="font-bold text-[#22256F]">{parsed.stateName ?? '—'}</dd>
          </div>
          <div className="rounded-xl bg-white border border-[#E5E7EF] px-3 py-2" data-testid="voice-field-occupation">
            <dt className="text-[#68718A]">Occupation</dt>
            <dd className="font-bold text-[#22256F]">{parsed.occupation || '—'}</dd>
          </div>
        </dl>
      )}

      {reply && (
        <p
          role="status"
          data-testid="voice-reply"
          data-reply-source={reply.source}
          lang={speechLang}
          className="text-sm text-[#16834B] font-medium leading-relaxed"
        >
          {reply.source === 'gemini' ? 'Gemini reply: ' : 'Spoken confirmation: '}
          {reply.text}
        </p>
      )}

      {notice && (
        <p role="alert" className="text-xs font-medium text-red-700">
          {notice}
        </p>
      )}

      {statusLine && <p className="text-xs text-[#68718A] leading-relaxed">{statusLine}</p>}
    </section>
  );
}
