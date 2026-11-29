import { parseStructuredVoiceFields, type ParsedHouseholdVoice } from '../utils/voiceIntake';
import type { StateInfo } from '../types';

export interface VoiceServiceStatus {
  reachable: boolean;
  geminiConfigured: boolean;
  envVar: string;
}

export interface GeminiVoiceReply {
  transcript: string;
  reply: string;
  audioUrl: string | null;
  parsed: ParsedHouseholdVoice;
}

const MISSING: VoiceServiceStatus = {
  reachable: false,
  geminiConfigured: false,
  envVar: 'GEMINI_API_KEY',
};

export async function getVoiceServiceStatus(): Promise<VoiceServiceStatus> {
  try {
    const response = await fetch('/voice-api/status', { signal: AbortSignal.timeout(2000) });
    if (!response.ok) return MISSING;
    const body = (await response.json()) as { gemini_configured?: boolean; env_var?: string };
    return {
      reachable: true,
      geminiConfigured: Boolean(body.gemini_configured),
      envVar: body.env_var || 'GEMINI_API_KEY',
    };
  } catch {
    return MISSING;
  }
}

export async function requestGeminiReply(
  transcript: string,
  languageCode: string,
  states: StateInfo[]
): Promise<GeminiVoiceReply | null> {
  try {
    const response = await fetch('/voice-api/process-transcript', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transcript, language_code: languageCode }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return null;
    const body = (await response.json()) as VoiceProcessBody;
    const parsedBody = readVoiceProcessBody(body, states);
    if (!parsedBody.reply && !parsedBody.transcript) return null;
    return parsedBody;
  } catch {
    return null;
  }
}

interface VoiceProcessBody {
  audio_url?: string | null;
  data?: {
    transcript?: string | null;
    reply_message?: string | null;
    age?: number | null;
    income?: number | null;
    state?: string | null;
    occupation?: string | null;
    people?: Array<{
      name?: string | null;
      relationship?: string | null;
      age?: number | null;
      gender?: string | null;
      occupation?: string | null;
    }> | null;
  };
}

function readVoiceProcessBody(body: VoiceProcessBody, states: StateInfo[]): GeminiVoiceReply {
  return {
    transcript: body.data?.transcript?.trim() ?? '',
    reply: body.data?.reply_message?.trim() ?? '',
    audioUrl: body.audio_url ?? null,
    parsed: parseStructuredVoiceFields(
      {
        age: body.data?.age,
        income: body.data?.income,
        state: body.data?.state,
        occupation: body.data?.occupation,
        people: body.data?.people,
      },
      states
    ),
  };
}

export async function requestGeminiAudio(
  audio: Blob,
  languageCode: string,
  states: StateInfo[]
): Promise<GeminiVoiceReply> {
  const form = new FormData();
  const isWav = audio.type.includes('wav');
  form.append('file', audio, isWav ? 'speech.wav' : 'speech.webm');
  form.append('language_code', languageCode);
  let response: Response;
  try {
    response = await fetch('/voice-api/process-voice/', {
      method: 'POST',
      body: form,
      signal: AbortSignal.timeout(60000),
    });
  } catch {
    throw new Error(
      'The voice service could not be reached. Type the sentence you would have spoken, then choose Fill details.'
    );
  }
  if (!response.ok) {
    throw new Error(
      'The voice service could not transcribe that recording. Type the sentence you would have spoken, then choose Fill details.'
    );
  }
  const body = (await response.json()) as VoiceProcessBody;
  return readVoiceProcessBody(body, states);
}
