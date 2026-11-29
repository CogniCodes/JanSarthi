import React, { useEffect, useRef, useState } from 'react';
import { Mic, Square } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../i18n/useI18n';
import {
  getVoiceServiceStatus,
  requestGeminiAudio,
  requestGeminiReply,
  type GeminiVoiceReply,
  type VoiceServiceStatus,
} from '../../services/voiceClient';
import type { HouseholdProfile, StateInfo } from '../../types';
import { recordingToWav } from '../../utils/recordingWav';
import { speakText, toSpeechLang } from '../../utils/speechLanguage';
import {
  VOICE_EXAMPLES,
  applyVoiceFields,
  buildSpokenConfirmation,
  mergeParsedVoice,
  parseHouseholdUtterance,
  type ParsedHouseholdVoice,
} from '../../utils/voiceIntake';

interface VoiceHouseholdCaptureProps {
  states: StateInfo[];
  onApply: (updater: (current: HouseholdProfile) => HouseholdProfile) => void;
}

type CapturePhase = 'idle' | 'recording' | 'sending';

const TYPE_FALLBACK = 'Type the sentence you would have spoken, then choose Fill details.';
const RECORDING_MIME_TYPES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'];

function microphoneNotice(error: unknown): string {
  const name = error instanceof DOMException ? error.name : '';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
    return `Microphone permission was blocked. ${TYPE_FALLBACK}`;
  }
  if (
    name === 'NotFoundError' ||
    name === 'DevicesNotFoundError' ||
    name === 'NotReadableError' ||
    name === 'OverconstrainedError'
  ) {
    return `No microphone is available. ${TYPE_FALLBACK}`;
  }
  return `The microphone could not be started. ${TYPE_FALLBACK}`;
}

export function VoiceHouseholdCapture({ states, onApply }: VoiceHouseholdCaptureProps) {
  const { lang } = useI18n();
  const { languages } = useApp();
  const speechLang = toSpeechLang(lang);
  const languageName = languages.find((item) => item.code === lang)?.nativeLabel ?? speechLang;
  const [transcript, setTranscript] = useState('');
  const [phase, setPhase] = useState<CapturePhase>('idle');
  const [notice, setNotice] = useState<string | null>(null);
  const [parsed, setParsed] = useState<ParsedHouseholdVoice | null>(null);
  const [reply, setReply] = useState<{ text: string; source: 'browser-confirmation' | 'gemini' } | null>(
    null
  );
  const [voiceStatus, setVoiceStatus] = useState<VoiceServiceStatus | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const mountedRef = useRef(true);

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
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      const recorder = recorderRef.current;
      if (recorder && recorder.state !== 'inactive') {
        recorder.onstop = null;
        recorder.stop();
      }
      releaseMicrophone();
      window.speechSynthesis?.cancel();
    };
  }, []);

  function releaseMicrophone() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }

  function playReply(text: string, audioUrl: string | null) {
    if (!text.trim()) return;
    if (audioUrl) {
      const audio = new Audio(`/voice-api${audioUrl}?t=${Date.now()}`);
      audio.play().catch(() => speakText(text, speechLang));
      return;
    }
    speakText(text, speechLang);
  }

  function fillFromTranscript(text: string, gemini: GeminiVoiceReply | null) {
    const local = parseHouseholdUtterance(text, states);
    const merged = gemini ? mergeParsedVoice(gemini.parsed, local) : local;
    onApply((current) => applyVoiceFields(current, merged));
    setParsed(merged);
    if (gemini?.reply) {
      setReply({ text: gemini.reply, source: 'gemini' });
      playReply(gemini.reply, gemini.audioUrl);
      return;
    }
    const confirmation = buildSpokenConfirmation(lang, merged);
    setReply({ text: confirmation, source: 'browser-confirmation' });
    speakText(confirmation, speechLang);
  }

  async function applyTranscript(text: string) {
    const spoken = text.trim();
    if (!spoken) {
      setNotice('Say your age, income, state, and occupation, or type them in the box first.');
      return;
    }
    setNotice(null);
    let gemini: GeminiVoiceReply | null = null;
    if (voiceStatus?.reachable && voiceStatus.geminiConfigured) {
      gemini = await requestGeminiReply(spoken, speechLang, states);
    }
    fillFromTranscript(spoken, gemini);
  }

  async function uploadRecording(blob: Blob) {
    setPhase('sending');
    setNotice(null);
    try {
      const wav = await recordingToWav(blob).catch(() => blob);
      const gemini = await requestGeminiAudio(wav, speechLang, states);
      if (!mountedRef.current) return;
      if (gemini.transcript) {
        setTranscript(gemini.transcript);
        fillFromTranscript(gemini.transcript, gemini);
        return;
      }
      if (gemini.reply) {
        setReply({ text: gemini.reply, source: 'gemini' });
        playReply(gemini.reply, gemini.audioUrl);
        return;
      }
      setNotice(
        `The voice service did not return a transcript. ${TYPE_FALLBACK}`
      );
    } catch (error) {
      if (!mountedRef.current) return;
      const message = error instanceof Error ? error.message : '';
      setNotice(
        message || `The voice service could not transcribe that recording. ${TYPE_FALLBACK}`
      );
    } finally {
      if (mountedRef.current) setPhase('idle');
    }
  }

  async function startRecording() {
    if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setNotice(`This browser cannot record audio. ${TYPE_FALLBACK}`);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mimeType = RECORDING_MIME_TYPES.find((item) => MediaRecorder.isTypeSupported(item));
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onerror = () => {
        releaseMicrophone();
        recorderRef.current = null;
        if (!mountedRef.current) return;
        setPhase('idle');
        setNotice(`The microphone could not be started. ${TYPE_FALLBACK}`);
      };
      recorder.onstop = () => {
        const recorded = new Blob(chunksRef.current, {
          type: recorder.mimeType || mimeType || 'audio/webm',
        });
        releaseMicrophone();
        recorderRef.current = null;
        if (!mountedRef.current) return;
        if (recorded.size < 400) {
          setPhase('idle');
          setNotice('No speech was recorded. Try again, or type the sentence below.');
          return;
        }
        void uploadRecording(recorded);
      };
      recorderRef.current = recorder;
      // One continuous take. Timeslice events only append chunks; Stop uploads them together.
      recorder.start(1000);
      setNotice(null);
      setPhase('recording');
    } catch (error) {
      releaseMicrophone();
      recorderRef.current = null;
      setPhase('idle');
      setNotice(microphoneNotice(error));
    }
  }

  function toggleListening() {
    if (phase === 'sending') return;
    const recorder = recorderRef.current;
    if (phase === 'recording' && recorder && recorder.state === 'recording') {
      setPhase('sending');
      recorder.stop();
      return;
    }
    void startRecording();
  }

  const recording = phase === 'recording';
  const sending = phase === 'sending';
  const statusLine = !voiceStatus
    ? null
    : voiceStatus.geminiConfigured
      ? 'Speak records your microphone and sends the audio to Gemini in this language. The reply is spoken back in the same language.'
      : voiceStatus.reachable
        ? `${voiceStatus.envVar} is not set. You can type a transcript and fill the form. The spoken reply is a confirmation of the details understood here.`
        : 'The voice service is not reachable from this environment. You can type a transcript and fill the form.';

  return (
    <section
      className="mb-6 rounded-2xl border border-[#CBE8CB] bg-[#F7FBF7] p-4 sm:p-5 space-y-4"
      data-testid="voice-household"
      data-speech-lang={speechLang}
      data-capture="media-recorder"
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#16834B] text-white flex items-center justify-center shrink-0">
            <Mic className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-[#22256F]">Speak your household details</h3>
            <p className="text-xs text-[#68718A] mt-1 leading-relaxed max-w-2xl">
              Say your age, annual income, state, and occupation in {languageName}. The recording and
              the spoken reply use <span className="font-bold text-[#252A42]">{speechLang}</span>. You can
              still type every field below.
            </p>
          </div>
        </div>
        <button
          type="button"
          id="voice-mic"
          data-testid="voice-mic"
          onClick={toggleListening}
          disabled={sending}
          aria-pressed={recording}
          className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap disabled:opacity-70 ${
            recording ? 'bg-red-600 text-white' : 'bg-[#16834B] text-white hover:bg-[#11663b]'
          }`}
        >
          {recording ? <Square className="w-4 h-4" aria-hidden="true" /> : <Mic className="w-4 h-4" aria-hidden="true" />}
          {sending ? 'Sending' : recording ? 'Stop' : 'Speak'}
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

      {recording && (
        <p role="status" data-testid="voice-listening" className="text-xs font-medium text-[#16834B]">
          Listening. Click Stop when you finish. Recording stays open while you pause.
        </p>
      )}

      {sending && (
        <p role="status" className="text-xs font-medium text-[#16834B]">
          Transcribing your recording…
        </p>
      )}

      {notice && (
        <p role="alert" data-testid="voice-notice" className="text-xs font-medium text-red-700">
          {notice}
        </p>
      )}

      {statusLine && <p className="text-xs text-[#68718A] leading-relaxed">{statusLine}</p>}
    </section>
  );
}
