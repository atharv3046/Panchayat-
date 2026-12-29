import { listByeLaws, listMessages } from '@/lib/admin';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { TicketCategory, TicketPriority, UserProfile } from '@/types/database';

export interface AiChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface TicketDraft {
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
}

export interface ComplaintBotResult {
  reply: string;
  done: boolean;
  ticketDraft: TicketDraft | null;
}

export interface RuleBotResult {
  reply: string;
  citations: string[];
  foundInByeLaws: boolean;
}

/** Safety net so raw markdown or JSON tokens never appear in chat bubbles. */
export function stripMarkdown(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, '')
    .replace(/\*\*/g, '')
    .replace(/\*/g, '')
    .replace(/^#+\s*/gm, '')
    .replace(/^---+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function detectCategory(text: string): TicketCategory {
  const lower = text.toLowerCase();
  if (/water|leak|pipe|tap|sink|flush|plumb|drain|पाणी|पानी|नल|પાણી/.test(lower)) return 'plumbing';
  if (/light|power|wire|switch|fan|electric|bulb|shock|वीज|बिजली|વીજળી/.test(lower)) return 'electrical';
  if (/car|bike|park|slot|vehicle|scratch|dent|पार्किंग|पार्कींग|પાર્કિંગ/.test(lower)) return 'parking';
  if (/noise|loud|music|party|drill|bark|आवाज|शोर|अवाज|અવાજ/.test(lower)) return 'noise';
  if (/garbage|trash|dirty|clean|smell|waste|कचरा|सफाई|स्वच्छता|સફાઈ/.test(lower)) return 'cleanliness';
  if (/lift|elevator|stuck|लिफ्ट|लिफ़्ट|લિફ્ટ/.test(lower)) return 'lift';
  if (/guard|gate|theft|security|cctv|watchman|सुरक्षा|ગેટ|સુરક્ષા/.test(lower)) return 'security';
  return 'other';
}

function detectPriority(text: string): TicketPriority {
  const lower = text.toLowerCase();
  if (/urgent|emergency|fire|shock|stuck|flood|immediate|तुरंत|तातडी|તાત્કાલિક/.test(lower)) return 'urgent';
  if (/major|broken|big|burst|no water|no power|leak|damage/.test(lower)) return 'high';
  if (/minor|small|scratch|dent|slow|flicker/.test(lower)) return 'low';
  return 'medium';
}

function buildShortTitle(firstUserMessage: string, category: TicketCategory): string {
  const cleaned = stripMarkdown(firstUserMessage).replace(/\s+/g, ' ').trim();
  if (cleaned.length >= 6 && cleaned.length <= 54) {
    return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  }
  const fallbackMap: Record<TicketCategory, string> = {
    plumbing: 'Plumbing / water issue',
    electrical: 'Electrical issue',
    parking: 'Parking area complaint',
    noise: 'Noise disturbance',
    cleanliness: 'Cleanliness issue',
    lift: 'Lift maintenance issue',
    security: 'Security concern',
    other: 'Society complaint',
  };
  return fallbackMap[category];
}

export async function askComplaintBot(
  messages: AiChatMessage[],
  followUpsAsked: number,
  language: string,
  isDemoMode: boolean
): Promise<ComplaintBotResult> {
  if (isSupabaseConfigured && !isDemoMode) {
    const { data, error } = await supabase.functions.invoke('ai-assistant', {
      body: {
        mode: 'complaint',
        language,
        messages,
        followUpsAsked,
      },
    });
    if (error) throw new Error(error.message);
    return {
      reply: stripMarkdown(String(data?.reply ?? '')),
      done: Boolean(data?.done),
      ticketDraft: data?.ticketDraft ?? null,
    };
  }

  // Offline demo mode simulator: asks at most 2 concise follow-ups, then shows a clean confirmation card.
  const userMessages = messages.filter((m) => m.role === 'user').map((m) => m.content.trim());
  const combined = userMessages.join(' ');
  const category = detectCategory(combined);
  const priority = detectPriority(combined);
  const hasDetail = combined.length >= 30 || /floor|wing|flat|gate|parking|basement|lobby|bath|kitchen|slot/i.test(combined);

  if (followUpsAsked === 0 && !hasDetail) {
    return {
      reply: 'I understand. Where in the society did this happen (for example flat, wing, parking, or gate)?',
      done: false,
      ticketDraft: null,
    };
  }

  if (followUpsAsked < 2 && !/minor|major|urgent|low|high|medium|small|big|stuck|broken|slow/i.test(combined)) {
    return {
      reply: 'Thanks! How urgent is this issue — minor, normal, or urgent?',
      done: false,
      ticketDraft: null,
    };
  }

  return {
    reply: 'Thank you! Please review the ticket summary below and tap Confirm to create it.',
    done: true,
    ticketDraft: {
      title: buildShortTitle(userMessages[0] ?? '', category),
      description: stripMarkdown(combined),
      category,
      priority,
    },
  };
}

export async function askRuleBot(
  question: string,
  profile: UserProfile,
  language: string,
  isDemoMode: boolean
): Promise<RuleBotResult> {
  if (isSupabaseConfigured && !isDemoMode) {
    const { data, error } = await supabase.functions.invoke('ai-assistant', {
      body: {
        mode: 'rule',
        language,
        messages: [{ role: 'user', content: question }],
      },
    });
    if (error) throw new Error(error.message);
    return {
      reply: stripMarkdown(String(data?.reply ?? '')),
      citations: Array.isArray(data?.citations)
        ? data.citations.map((c: unknown) => stripMarkdown(String(c)))
        : [],
      foundInByeLaws: Boolean(data?.foundInByeLaws),
    };
  }

  // Offline demo mode: searches the society's actual bye-laws stored in AsyncStorage.
  const societyId = profile.society_id ?? '';
  const laws = await listByeLaws(societyId, isDemoMode);
  const words = question
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3 && !['what', 'are', 'the', 'can', 'for', 'our', 'about', 'with', 'how', 'when'].includes(w));

  let bestLaw = null;
  let bestScore = 0;

  for (const law of laws) {
    const haystack = `${law.clause_number} ${law.title} ${law.content}`.toLowerCase();
    let score = 0;
    for (const word of words) {
      if (haystack.includes(word)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      bestLaw = law;
    }
  }

  if (!bestLaw || bestScore === 0) {
    return {
      reply:
        'This topic is not covered in the uploaded society bye-laws. Please contact the committee for clarification.',
      citations: [],
      foundInByeLaws: false,
    };
  }

  return {
    reply: stripMarkdown(
      `According to ${bestLaw.clause_number} (${bestLaw.title}): ${bestLaw.content}`
    ),
    citations: [bestLaw.clause_number],
    foundInByeLaws: true,
  };
}

export interface DramaFilterResult {
  points: string[];
  messageCount: number;
}

export async function summarizeDramaFilter(
  societyId: string,
  language: string,
  isDemoMode: boolean,
  pastedText?: string
): Promise<DramaFilterResult> {
  if (isSupabaseConfigured && !isDemoMode) {
    const { data, error } = await supabase.functions.invoke('ai-assistant', {
      body: {
        mode: 'drama',
        language,
        pastedText: pastedText?.trim() || '',
      },
    });
    if (error) throw new Error(error.message);
    return {
      points: Array.isArray(data?.points)
        ? data.points.slice(0, 3).map((p: unknown) => stripMarkdown(String(p)))
        : [],
      messageCount: Number(data?.messageCount ?? 0),
    };
  }

  // Offline demo mode: summarise last 24h in-app society messages or pasted admin text
  const customLines = pastedText
    ? pastedText
        .split(/\n+/)
        .map((line) => stripMarkdown(line))
        .filter((line) => line.length > 0)
    : [];

  if (customLines.length > 0) {
    return {
      points: customLines.slice(0, 3),
      messageCount: customLines.length,
    };
  }

  const all = await listMessages(societyId, isDemoMode);
  const cutoff = Date.now() - 24 * 3600 * 1000;
  const recent = all.filter((m) => new Date(m.created_at).getTime() >= cutoff);

  if (recent.length === 0) {
    return { points: [], messageCount: 0 };
  }

  const points = recent
    .slice(0, 3)
    .map((m) => stripMarkdown(m.body))
    .filter(Boolean);

  return {
    points,
    messageCount: recent.length,
  };
}
