import AsyncStorage from '@react-native-async-storage/async-storage';

import { listPolls, listTransactions } from '@/lib/admin';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import {
  DEMO_SOCIETY,
  type Poll,
  type PollVote,
  type Transaction,
  type UserProfile,
  type Visitor,
  type VisitorStatus,
} from '@/types/database';

const VOTES_KEY = 'panchayat.demoPollVotes.v1';
const VISITORS_KEY = 'panchayat.demoVisitors.v1';

const SEED_VOTES: PollVote[] = [
  {
    id: 'v-1',
    poll_id: 'poll-1',
    society_id: DEMO_SOCIETY.id,
    flat_number: 'A-101',
    voted_by: 'demo-admin',
    option_index: 0,
    created_at: new Date().toISOString(),
  },
  {
    id: 'v-2',
    poll_id: 'poll-1',
    society_id: DEMO_SOCIETY.id,
    flat_number: 'B-102',
    voted_by: 'demo-b102',
    option_index: 0,
    created_at: new Date().toISOString(),
  },
  {
    id: 'v-3',
    poll_id: 'poll-1',
    society_id: DEMO_SOCIETY.id,
    flat_number: 'B-205',
    voted_by: 'demo-b205',
    option_index: 2,
    created_at: new Date().toISOString(),
  },
];

const SEED_VISITORS: Visitor[] = [
  {
    id: 'vis-1',
    society_id: DEMO_SOCIETY.id,
    created_by: 'demo-resident',
    flat_number: 'A-304',
    visitor_name: 'Vikram Joshi',
    phone: '9820099111',
    purpose: 'Family Guest',
    pass_code: '482915',
    qr_token: 'PN-GATE-482915',
    status: 'expected',
    expected_at: new Date().toISOString(),
    entered_at: null,
    exited_at: null,
    created_at: new Date(Date.now() - 3600000).toISOString(),
  },
];

async function readDemo<T>(key: string, fallback: T[]): Promise<T[]> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) {
      await AsyncStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    return JSON.parse(raw) as T[];
  } catch {
    return fallback;
  }
}

async function writeDemo<T>(key: string, value: T[]): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(value)).catch(() => {});
}

function useRemote(isDemoMode: boolean) {
  return isSupabaseConfigured && !isDemoMode;
}

export interface PollWithResults extends Poll {
  counts: number[];
  totalVotes: number;
  myFlatVote: number | null;
}

export async function listPollsWithResults(
  profile: UserProfile,
  isDemoMode: boolean
): Promise<PollWithResults[]> {
  if (!profile.society_id) return [];

  const polls = await listPolls(profile.society_id, isDemoMode);
  let votes: PollVote[] = [];

  if (!useRemote(isDemoMode)) {
    const allVotes = await readDemo<PollVote>(VOTES_KEY, SEED_VOTES);
    votes = allVotes.filter((v) => v.society_id === profile.society_id);
  } else {
    const { data, error } = await supabase
      .from('poll_votes')
      .select('*')
      .eq('society_id', profile.society_id);
    if (error) throw new Error(error.message);
    votes = (data ?? []) as PollVote[];
  }

  return polls.map((poll) => {
    const pVotes = votes.filter((v) => v.poll_id === poll.id);
    const counts = poll.options.map((_, idx) => pVotes.filter((v) => v.option_index === idx).length);
    const myVote = profile.flat_number
      ? pVotes.find((v) => v.flat_number === profile.flat_number)?.option_index ?? null
      : null;

    return {
      ...poll,
      counts,
      totalVotes: pVotes.length,
      myFlatVote: myVote,
    };
  });
}

export async function castVote(
  pollId: string,
  optionIndex: number,
  profile: UserProfile,
  isDemoMode: boolean
): Promise<void> {
  if (!profile.society_id || !profile.flat_number) {
    throw new Error('Flat number required to vote.');
  }

  if (!useRemote(isDemoMode)) {
    const allVotes = await readDemo<PollVote>(VOTES_KEY, SEED_VOTES);
    const already = allVotes.some(
      (v) => v.poll_id === pollId && v.flat_number === profile.flat_number
    );
    if (already) {
      throw new Error('Your flat has already voted in this poll.');
    }
    const vote: PollVote = {
      id: `v-${Date.now()}`,
      poll_id: pollId,
      society_id: profile.society_id,
      flat_number: profile.flat_number,
      voted_by: profile.id,
      option_index: optionIndex,
      created_at: new Date().toISOString(),
    };
    await writeDemo(VOTES_KEY, [...allVotes, vote]);
    return;
  }

  const { error } = await supabase.from('poll_votes').insert({
    poll_id: pollId,
    society_id: profile.society_id,
    flat_number: profile.flat_number,
    voted_by: profile.id,
    option_index: optionIndex,
  });
  if (error) {
    if (error.message.toLowerCase().includes('unique')) {
      throw new Error('Your flat has already voted in this poll.');
    }
    throw new Error(error.message);
  }
}

export { listTransactions };

export function summarizeTransactions(rows: Transaction[]) {
  const income = rows.filter((r) => r.type === 'income').reduce((acc, r) => acc + Number(r.amount), 0);
  const expense = rows.filter((r) => r.type === 'expense').reduce((acc, r) => acc + Number(r.amount), 0);
  return { income, expense, balance: income - expense };
}

export async function listVisitors(profile: UserProfile, isDemoMode: boolean): Promise<Visitor[]> {
  if (!profile.society_id) return [];

  if (!useRemote(isDemoMode)) {
    const all = await readDemo<Visitor>(VISITORS_KEY, SEED_VISITORS);
    return all
      .filter((v) => {
        if (v.society_id !== profile.society_id) return false;
        if (profile.role === 'admin' || profile.role === 'security') return true;
        return v.created_by === profile.id;
      })
      .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
  }

  const { data, error } = await supabase
    .from('visitors')
    .select('*')
    .eq('society_id', profile.society_id)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as Visitor[];
}

export async function preApproveVisitor(
  visitorName: string,
  phone: string,
  purpose: string,
  profile: UserProfile,
  isDemoMode: boolean
): Promise<Visitor> {
  if (!profile.society_id) throw new Error('Missing society');
  const code = String(Math.floor(100000 + Math.random() * 900000));
  const token = `PN-GATE-${code}`;
  const now = new Date().toISOString();

  const item: Visitor = {
    id: `vis-${Date.now()}`,
    society_id: profile.society_id,
    created_by: profile.id,
    flat_number: profile.flat_number || 'N/A',
    visitor_name: visitorName.trim(),
    phone: phone.trim() || null,
    purpose: purpose.trim() || 'Guest',
    pass_code: code,
    qr_token: token,
    status: 'expected',
    expected_at: now,
    entered_at: null,
    exited_at: null,
    created_at: now,
  };

  if (!useRemote(isDemoMode)) {
    const all = await readDemo<Visitor>(VISITORS_KEY, SEED_VISITORS);
    await writeDemo(VISITORS_KEY, [item, ...all]);
    return item;
  }

  const { data, error } = await supabase
    .from('visitors')
    .insert({
      society_id: profile.society_id,
      created_by: profile.id,
      flat_number: item.flat_number,
      visitor_name: item.visitor_name,
      phone: item.phone,
      purpose: item.purpose,
      pass_code: item.pass_code,
      qr_token: item.qr_token,
      status: 'expected',
    })
    .select('*')
    .single();
  if (error || !data) throw new Error(error?.message ?? 'Could not create visitor pass');
  return data as Visitor;
}

export async function requestWalkInVisitor(
  visitorName: string,
  flatNumber: string,
  purpose: string,
  profile: UserProfile,
  isDemoMode: boolean
): Promise<Visitor> {
  if (!profile.society_id) throw new Error('Missing society');
  const code = String(Math.floor(100000 + Math.random() * 900000));
  const token = `PN-GATE-${code}`;
  const now = new Date().toISOString();

  const item: Visitor = {
    id: `vis-${Date.now()}`,
    society_id: profile.society_id,
    created_by: profile.id,
    flat_number: flatNumber.trim().toUpperCase(),
    visitor_name: visitorName.trim(),
    phone: null,
    purpose: purpose.trim() || 'Walk-in',
    pass_code: code,
    qr_token: token,
    status: 'waiting_approval',
    expected_at: now,
    entered_at: null,
    exited_at: null,
    created_at: now,
  };

  if (!useRemote(isDemoMode)) {
    const all = await readDemo<Visitor>(VISITORS_KEY, SEED_VISITORS);
    await writeDemo(VISITORS_KEY, [item, ...all]);
    return item;
  }

  const { data, error } = await supabase
    .from('visitors')
    .insert({
      society_id: profile.society_id,
      created_by: profile.id,
      flat_number: item.flat_number,
      visitor_name: item.visitor_name,
      purpose: item.purpose,
      pass_code: item.pass_code,
      qr_token: item.qr_token,
      status: 'waiting_approval',
    })
    .select('*')
    .single();
  if (error || !data) throw new Error(error?.message ?? 'Could not record walk-in');
  return data as Visitor;
}

export async function updateVisitorStatus(
  visitorId: string,
  nextStatus: VisitorStatus,
  profile: UserProfile,
  isDemoMode: boolean
): Promise<void> {
  const now = new Date().toISOString();

  if (!useRemote(isDemoMode)) {
    const all = await readDemo<Visitor>(VISITORS_KEY, SEED_VISITORS);
    const updated = all.map((v) =>
      v.id === visitorId
        ? {
            ...v,
            status: nextStatus,
            entered_at: nextStatus === 'entered' ? now : v.entered_at,
            exited_at: nextStatus === 'exited' ? now : v.exited_at,
          }
        : v
    );
    await writeDemo(VISITORS_KEY, updated);
    return;
  }

  const patch: Record<string, unknown> = { status: nextStatus, checked_by: profile.id };
  if (nextStatus === 'entered') patch.entered_at = now;
  if (nextStatus === 'exited') patch.exited_at = now;

  const { error } = await supabase
    .from('visitors')
    .update(patch)
    .eq('id', visitorId)
    .eq('society_id', profile.society_id);
  if (error) throw new Error(error.message);
}
