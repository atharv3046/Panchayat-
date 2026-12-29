// Supabase Edge Function: transcribe-audio
// Uses Groq's FREE tier Whisper API (whisper-large-v3-turbo) — 8 hours/day & 2,000 req/day free.
// Deploy with:
//   npx supabase secrets set GROQ_API_KEY=your_free_groq_key
//   npx supabase functions deploy transcribe-audio
//
// Model name is read from public.app_settings where key = 'stt_model'
// (defaults to 'whisper-large-v3-turbo').

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const groqKey = Deno.env.get('GROQ_API_KEY');
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';

    if (!groqKey) {
      return new Response(
        JSON.stringify({ error: 'GROQ_API_KEY secret is not set on the server.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Authenticate caller using their Supabase JWT
    const authHeader = req.headers.get('Authorization') ?? '';
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: userRes, error: authErr } = await supabase.auth.getUser();
    if (authErr || !userRes.user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { data: setting } = await supabase
      .from('app_settings')
      .select('value')
      .eq('key', 'stt_model')
      .maybeSingle();

    const model = setting?.value || 'whisper-large-v3-turbo';

    const incoming = await req.formData();
    const audioFile = incoming.get('file');
    const language = String(incoming.get('language') ?? '').trim();

    if (!(audioFile instanceof File)) {
      return new Response(
        JSON.stringify({ error: 'Missing audio file.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const groqForm = new FormData();
    groqForm.append('file', audioFile, audioFile.name || 'complaint.m4a');
    groqForm.append('model', model);
    groqForm.append('response_format', 'json');
    if (['en', 'hi', 'mr', 'gu'].includes(language)) {
      groqForm.append('language', language);
    }

    const groqRes = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${groqKey}`,
      },
      body: groqForm,
    });

    if (!groqRes.ok) {
      const errText = await groqRes.text();
      return new Response(
        JSON.stringify({ error: `Transcription failed (${groqRes.status}): ${errText.slice(0, 180)}` }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const result = await groqRes.json();
    const text = String(result?.text ?? '').trim();

    return new Response(
      JSON.stringify({ text }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Unexpected server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
