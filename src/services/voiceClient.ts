import { parseStructuredVoiceFields, type ParsedHouseholdVoice } from '../utils/voiceIntake';
import type { StateInfo } from '../types';

export interface VoiceServiceStatus {
  reachable: boolean;
  geminiConfigured: boolean;
  envVar: string;
}

export interface GeminiVoiceReply {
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
    const body = (await response.json()) as {
      audio_url?: string | null;
      data?: {
        reply_message?: string;
        age?: number | null;
        income?: number | null;
        state?: string | null;
        occupation?: string | null;
      };
    };
    const reply = body.data?.reply_message?.trim();
    if (!reply) return null;
    return {
      reply,
      audioUrl: body.audio_url ?? null,
      parsed: parseStructuredVoiceFields(
        {
          age: body.data?.age,
          income: body.data?.income,
          state: body.data?.state,
          occupation: body.data?.occupation,
        },
        states
      ),
    };
  } catch {
    return null;
  }
}
