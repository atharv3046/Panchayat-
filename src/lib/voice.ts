import { isSupabaseConfigured, supabase } from '@/lib/supabase';

const SAMPLE_TRANSCRIPTS: Record<string, string> = {
  en: 'Water pipe is leaking in the A-Wing bathroom near the sink. It is a major leak.',
  hi: 'ए-विंग के बाथरूम में सिंक के पास पानी का पाइप लीक हो रहा है। यह बड़ा लीक है।',
  mr: 'ए-विंगच्या बाथरूममध्ये सिंकजवळ पाण्याचा पाइप गळत आहे. ही मोठी गळती आहे.',
  gu: 'એ-વિંગના બાથરૂમમાં સિંક પાસે પાણીનો પાઇપ લીક થઈ રહ્યો છે. આ મોટું લીકેજ છે.',
};

/**
 * Uploads recorded audio to the Supabase Edge Function `transcribe-audio`
 * (powered by Groq's FREE tier Whisper model — no API key in app code).
 * In offline demo mode, returns a sample transcript in the user's language
 * so the full voice -> Complaint Bot -> Confirm Card flow can be tested.
 */
export async function transcribeComplaintAudio(
  audioUri: string,
  language: string,
  isDemoMode: boolean
): Promise<string> {
  if (!isSupabaseConfigured || isDemoMode) {
    return SAMPLE_TRANSCRIPTS[language] ?? SAMPLE_TRANSCRIPTS.en;
  }

  const { data: sessionData } = await supabase.auth.getSession();
  const accessToken = sessionData.session?.access_token;
  const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';

  if (!accessToken || !supabaseUrl) {
    throw new Error('Please sign in again before using voice complaints.');
  }

  const formData = new FormData();
  formData.append('file', {
    uri: audioUri,
    name: 'complaint.m4a',
    type: 'audio/m4a',
  } as unknown as Blob);
  formData.append('language', language);

  const response = await fetch(`${supabaseUrl}/functions/v1/transcribe-audio`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    body: formData,
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(String(payload?.error ?? 'Could not transcribe audio.'));
  }

  const text = String(payload?.text ?? '').trim();
  if (!text) {
    throw new Error('No speech detected. Please try speaking again.');
  }
  return text;
}
