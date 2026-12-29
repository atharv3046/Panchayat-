# Supabase Setup Guide (Plain English)

You can test the app **right now** using the built-in Demo Accounts (development mode only) without setting up Supabase. When you are ready to connect a real database:

1. Create a free project at https://supabase.com.
2. Open **SQL Editor → New query** and run these files **in order**:
   1. `supabase/migrations/001_schema.sql`
   2. `supabase/migrations/002_rls.sql`
   3. `supabase/seed.sql` (adds two sample societies: invite codes `SHANTI01` and `GREEN02`)
3. Go to **Project Settings → API** and copy:
   - **Project URL**
   - **anon public key**
4. Copy `.env.example` to `.env` and paste those two values.
5. Restart Expo (`npx expo start --go --offline --clear`).

## Creating your first Committee Admin
1. Sign up inside the app with your email & password.
2. Join society using invite code `SHANTI01` and a flat number (e.g. `A-101`).
3. In Supabase SQL Editor, promote yourself once:
   ```sql
   update public.profiles
   set role = 'admin', approval_status = 'approved'
   where email = 'your-email@example.com';
   ```
4. After that, you can approve residents and set roles (`resident`, `security`, `staff`, `admin`) from inside the app!

## Google Sign-In (optional)
In Supabase → **Authentication → Providers → Google**, enable Google and add your redirect URL (`panchayat://auth/callback`).

## Security Reminder
- **Never** put a Claude API key in `.env` or any file inside `src/`.
- Save `ANTHROPIC_API_KEY` inside **Supabase Edge Function Secrets** only.

## Deploying the AI Assistant Edge Function (Phase 5)
1. Install the Supabase CLI and log in:
   ```bash
   npx supabase login
   npx supabase link --project-ref YOUR_PROJECT_ID
   ```
2. Set your Claude API key on the server (never in app code):
   ```bash
   npx supabase secrets set ANTHROPIC_API_KEY=your_anthropic_api_key
   ```
3. Deploy the Edge Function:
   ```bash
   npx supabase functions deploy ai-assistant
   ```
4. To change the Claude model later without updating the app, run:
   ```sql
   update public.app_settings set value = 'claude-sonnet-5-6' where key = 'ai_model';
   ```

## Voice Complaints Setup — Free Tier (Phase 8)
1. Create a free account at https://console.groq.com and copy a free API key (**no credit card required** — 8 hours/day & 2,000 requests/day free).
2. Save the key in Supabase Edge Function secrets (never in app code):
   ```bash
   npx supabase secrets set GROQ_API_KEY=your_free_groq_api_key
   ```
3. Deploy the transcription Edge Function:
   ```bash
   npx supabase functions deploy transcribe-audio
   ```
4. To change the speech-to-text model later (e.g. `whisper-large-v3`), run:
   ```sql
   update public.app_settings set value = 'whisper-large-v3-turbo' where key = 'stt_model';
   ```
