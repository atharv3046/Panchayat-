// Supabase Edge Function: ai-assistant
// Deploy with: supabase functions deploy ai-assistant
// Secret required (SERVER ONLY, never in app code):
//   supabase secrets set ANTHROPIC_API_KEY=your_key_here
//
// Model name is read from public.app_settings where key = 'ai_model'
// (defaults to 'claude-sonnet-5-6').

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const VALID_CATEGORIES = [
  'plumbing',
  'electrical',
  'parking',
  'noise',
  'cleanliness',
  'lift',
  'security',
  'other',
] as const;

const VALID_PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const;

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

function cleanPlainText(input: string): string {
  return input
    .replace(/```[\s\S]*?```/g, '')
    .replace(/\*\*/g, '')
    .replace(/\*/g, '')
    .replace(/^#+\s*/gm, '')
    .replace(/^---+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function parseJsonSafe(raw: string): Record<string, unknown> | null {
  try {
    const start = raw.indexOf('{');
    const end = raw.lastIndexOf('}');
    if (start === -1 || end === -1 || end <= start) return null;
    return JSON.parse(raw.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const apiKey = Deno.env.get('ANTHROPIC_API_KEY');
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';

    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: 'ANTHROPIC_API_KEY secret is not set on the server.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Authenticate the caller using their Supabase JWT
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

    const { data: profile } = await supabase
      .from('profiles')
      .select('society_id, role, approval_status')
      .eq('id', userRes.user.id)
      .single();

    if (!profile?.society_id || profile.approval_status !== 'approved') {
      return new Response(
        JSON.stringify({ error: 'Approved society membership required.' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Read AI model name from app_settings (default: claude-sonnet-5-6)
    const { data: setting } = await supabase
      .from('app_settings')
      .select('value')
      .eq('key', 'ai_model')
      .maybeSingle();

    const model = setting?.value || 'claude-sonnet-5-6';

    const body = await req.json();
    const mode = body.mode as 'complaint' | 'rule' | 'drama';
    const language = (body.language as string) || 'en';
    const messages = (body.messages as ChatMessage[]) || [];
    const followUpsAsked = Number(body.followUpsAsked ?? 0);

    let systemPrompt = '';

    if (mode === 'complaint') {
      const mustFinalize = followUpsAsked >= 2;
      systemPrompt = [
        'You are the Panchayat housing society Complaint Bot.',
        'The resident may write in English, Hindi, Marathi, Gujarati, or mixed language.',
        `Reply politely in language code "${language}" (or match the user language naturally).`,
        'NEVER use markdown (no **, *, #, ---, bullet symbols, or code blocks).',
        'Ask AT MOST 2 short follow-up questions total in the entire conversation.',
        mustFinalize
          ? 'You have already asked 2 follow-up questions. You MUST set "done": true now and fill in the best ticketDraft.'
          : 'If location/issue or severity is unclear and fewer than 2 follow-ups were asked, ask 1 short question with "done": false. Otherwise set "done": true.',
        'Respond ONLY with a valid JSON object matching this exact structure:',
        '{',
        '  "reply": "Short warm plain-text reply without any markdown",',
        '  "done": true or false,',
        '  "ticketDraft": {',
        '    "title": "Short clear title (max 8 words)",',
        '    "description": "Clean summary of the complaint in plain text",',
        `    "category": one of ${JSON.stringify(VALID_CATEGORIES)},`,
        `    "priority": one of ${JSON.stringify(VALID_PRIORITIES)}`,
        '  } (omit or null when done is false)',
        '}',
      ].join('\n');
    } else if (mode === 'drama') {
      const pastedText = typeof body.pastedText === 'string' ? body.pastedText.trim() : '';
      let sourceMessages: string[] = [];

      if (pastedText) {
        sourceMessages = pastedText.split(/\n+/).map((l: string) => l.trim()).filter(Boolean);
      } else {
        const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
        const { data: rows } = await supabase
          .from('society_messages')
          .select('author_name, body')
          .eq('society_id', profile.society_id)
          .gte('created_at', since)
          .order('created_at', { ascending: false })
          .limit(40);
        sourceMessages = (rows ?? []).map((r: { author_name: string; body: string }) => `${r.author_name}: ${r.body}`);
      }

      if (sourceMessages.length === 0) {
        return new Response(
          JSON.stringify({ points: [], messageCount: 0 }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      systemPrompt = [
        'You are the Panchayat housing society Drama Filter.',
        'Summarise the in-app society messages below into AT MOST 3 short, calm, practical action points.',
        'Ignore arguments, greetings, and repetition.',
        'NEVER use markdown (no **, *, #, or ---).',
        `Write in language code "${language}".`,
        '',
        'MESSAGES:',
        sourceMessages.join('\n'),
        '',
        'Respond ONLY with valid JSON: { "points": ["Point 1", "Point 2", "Point 3"] }',
      ].join('\n');

      const dramaRes = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model,
          max_tokens: 300,
          system: systemPrompt,
          messages: [{ role: 'user', content: 'Summarise these messages.' }],
        }),
      });

      if (!dramaRes.ok) {
        return new Response(
          JSON.stringify({ error: `Drama Filter failed (${dramaRes.status})` }),
          { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const dramaData = await dramaRes.json();
      const rawDrama = (dramaData?.content?.[0]?.text as string) ?? '';
      const parsedDrama = parseJsonSafe(rawDrama);
      const points = Array.isArray(parsedDrama?.points)
        ? parsedDrama.points.slice(0, 3).map((p: unknown) => cleanPlainText(String(p)))
        : [];

      return new Response(
        JSON.stringify({ points, messageCount: sourceMessages.length }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    } else {
      // Rule Bot: fetch ONLY this user's society bye-laws (RLS enforced)
      const { data: laws } = await supabase
        .from('bye_laws')
        .select('clause_number, title, content')
        .eq('society_id', profile.society_id)
        .order('clause_number', { ascending: true });

      const lawText =
        laws && laws.length > 0
          ? laws.map((l) => `${l.clause_number} - ${l.title}: ${l.content}`).join('\n\n')
          : 'NO BYE-LAWS UPLOADED.';

      systemPrompt = [
        'You are the Panchayat housing society Rule Bot.',
        'Answer ONLY using the uploaded society bye-laws listed below.',
        'Always cite the exact clause number (for example: Clause 18(b)).',
        'If the answer is NOT present in the bye-laws below, say clearly that it is not covered in the uploaded bye-laws and suggest contacting the committee.',
        'NEVER invent rules. NEVER use markdown (no **, *, #, or ---).',
        `Reply clearly in language code "${language}".`,
        '',
        'UPLOADED BYE-LAWS:',
        lawText,
        '',
        'Respond ONLY with valid JSON:',
        '{ "reply": "Plain text answer", "citations": ["Clause 18(b)"], "foundInByeLaws": true or false }',
      ].join('\n');
    }

    const anthropicRes = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        max_tokens: 500,
        system: systemPrompt,
        messages: messages.slice(-10).map((m) => ({
          role: m.role,
          content: m.content,
        })),
      }),
    });

    if (!anthropicRes.ok) {
      const errText = await anthropicRes.text();
      return new Response(
        JSON.stringify({ error: `AI request failed (${anthropicRes.status}): ${errText.slice(0, 180)}` }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const aiData = await anthropicRes.json();
    const rawText = (aiData?.content?.[0]?.text as string) ?? '';
    const parsed = parseJsonSafe(rawText);

    if (mode === 'complaint') {
      const reply = cleanPlainText(String(parsed?.reply ?? rawText));
      const done = Boolean(parsed?.done) || followUpsAsked >= 2;
      const draftObj = (parsed?.ticketDraft as Record<string, unknown> | null) ?? null;

      let ticketDraft = null;
      if (done) {
        const rawCat = String(draftObj?.category ?? 'other').toLowerCase();
        const rawPrio = String(draftObj?.priority ?? 'medium').toLowerCase();
        ticketDraft = {
          title: cleanPlainText(String(draftObj?.title ?? 'Society complaint')).slice(0, 80),
          description: cleanPlainText(String(draftObj?.description ?? messages.map((m) => m.content).join(' '))),
          category: (VALID_CATEGORIES as readonly string[]).includes(rawCat) ? rawCat : 'other',
          priority: (VALID_PRIORITIES as readonly string[]).includes(rawPrio) ? rawPrio : 'medium',
        };
      }

      return new Response(
        JSON.stringify({ reply, done, ticketDraft }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const reply = cleanPlainText(String(parsed?.reply ?? rawText));
    const citations = Array.isArray(parsed?.citations)
      ? parsed.citations.map((c) => cleanPlainText(String(c)))
      : [];
    const foundInByeLaws = Boolean(parsed?.foundInByeLaws ?? citations.length > 0);

    return new Response(
      JSON.stringify({ reply, citations, foundInByeLaws }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Unexpected server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
