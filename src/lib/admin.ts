import AsyncStorage from '@react-native-async-storage/async-storage';

import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import {
  DEMO_SOCIETY,
  type ApprovalStatus,
  type ByeLaw,
  type Poll,
  type ServiceProvider,
  type SocietyMessage,
  type Transaction,
  type UserProfile,
  type UserRole,
} from '@/types/database';

const KEYS = {
  members: 'panchayat.demoMembers.v1',
  messages: 'panchayat.demoMessages.v1',
  byeLaws: 'panchayat.demoByeLaws.v1',
  polls: 'panchayat.demoPolls.v1',
  transactions: 'panchayat.demoTransactions.v1',
  providers: 'panchayat.demoProviders.v1',
};

const SEED_MEMBERS: UserProfile[] = [
  {
    id: 'demo-admin',
    full_name: 'Rajesh Sharma',
    email: 'admin@panchayat.in',
    phone: '9820010001',
    society_id: DEMO_SOCIETY.id,
    flat_number: 'A-101',
    role: 'admin',
    approval_status: 'approved',
    preferred_language: 'en',
  },
  {
    id: 'demo-resident',
    full_name: 'Anita Deshmukh',
    email: 'resident@panchayat.in',
    phone: '9820010002',
    society_id: DEMO_SOCIETY.id,
    flat_number: 'A-304',
    role: 'resident',
    approval_status: 'approved',
    preferred_language: 'en',
  },
  {
    id: 'demo-pending-1',
    full_name: 'Kiran Kulkarni',
    email: 'kiran.k@example.com',
    phone: '9820010099',
    society_id: DEMO_SOCIETY.id,
    flat_number: 'B-202',
    role: 'resident',
    approval_status: 'pending',
    preferred_language: 'mr',
  },
  {
    id: 'demo-security',
    full_name: 'Vikram Singh',
    email: 'security@panchayat.in',
    phone: '9820010003',
    society_id: DEMO_SOCIETY.id,
    flat_number: 'GATE-1',
    role: 'security',
    approval_status: 'approved',
    preferred_language: 'hi',
  },
  {
    id: 'demo-staff-1',
    full_name: 'Ramesh Plumber',
    email: 'staff@panchayat.in',
    phone: '9820011101',
    society_id: DEMO_SOCIETY.id,
    flat_number: 'STAFF-1',
    role: 'staff',
    approval_status: 'approved',
    preferred_language: 'hi',
  },
  {
    id: 'demo-staff-2',
    full_name: 'Suresh Electrician',
    email: 'suresh.e@panchayat.in',
    phone: '9820011102',
    society_id: DEMO_SOCIETY.id,
    flat_number: 'STAFF-2',
    role: 'staff',
    approval_status: 'approved',
    preferred_language: 'en',
  },
];

const SEED_MESSAGES: SocietyMessage[] = [
  {
    id: 'msg-1',
    society_id: DEMO_SOCIETY.id,
    author_id: 'demo-admin',
    author_name: 'Committee Secretary',
    body: 'Lift #2 servicing is scheduled this Sunday from 10 AM to 12 PM. Please use Lift #1 or stairs.',
    is_announcement: true,
    created_at: new Date(Date.now() - 3 * 3600000).toISOString(),
  },
  {
    id: 'msg-2',
    society_id: DEMO_SOCIETY.id,
    author_id: 'demo-resident',
    author_name: 'A-304 Resident',
    body: 'Please keep Gate 1 driveway clear during school bus drop-off hours.',
    is_announcement: false,
    created_at: new Date(Date.now() - 8 * 3600000).toISOString(),
  },
];

const SEED_BYELAWS: ByeLaw[] = [
  {
    id: 'bl-1',
    society_id: DEMO_SOCIETY.id,
    clause_number: 'Clause 12(a)',
    title: 'Parking Rules',
    content: 'Each flat is allotted one covered parking slot. Visitor vehicles must park only in marked bays near Gate 2.',
    updated_at: new Date().toISOString(),
  },
  {
    id: 'bl-2',
    society_id: DEMO_SOCIETY.id,
    clause_number: 'Clause 18(b)',
    title: 'Quiet Hours & Noise',
    content: 'Quiet hours are observed daily from 10:00 PM to 7:00 AM. Loud music and drilling are not allowed during these hours.',
    updated_at: new Date().toISOString(),
  },
  {
    id: 'bl-3',
    society_id: DEMO_SOCIETY.id,
    clause_number: 'Clause 24',
    title: 'Maintenance Dues',
    content: 'Monthly maintenance charges are due on the 10th of every month.',
    updated_at: new Date().toISOString(),
  },
];

const SEED_POLLS: Poll[] = [
  {
    id: 'poll-1',
    society_id: DEMO_SOCIETY.id,
    title: 'Should we install solar panels on the rooftop (₹12L project)?',
    description: 'Estimated payback within 4 years from common electricity savings.',
    options: ['Yes, go ahead', 'No, too expensive', 'Need more info'],
    closes_at: new Date(Date.now() + 7 * 86400000).toISOString(),
    created_at: new Date(Date.now() - 86400000).toISOString(),
  },
];

const SEED_TRANSACTIONS: Transaction[] = [
  {
    id: 'tx-1',
    society_id: DEMO_SOCIETY.id,
    type: 'income',
    category: 'Maintenance',
    description: 'Monthly maintenance — 120 flats',
    amount: 480000,
    occurred_on: '2026-12-05',
    created_at: new Date().toISOString(),
  },
  {
    id: 'tx-2',
    society_id: DEMO_SOCIETY.id,
    type: 'expense',
    category: 'AMC',
    description: 'Lift AMC (Otis)',
    amount: 38000,
    occurred_on: '2026-12-10',
    created_at: new Date().toISOString(),
  },
  {
    id: 'tx-3',
    society_id: DEMO_SOCIETY.id,
    type: 'expense',
    category: 'Salary',
    description: 'Security salaries',
    amount: 145000,
    occurred_on: '2026-12-12',
    created_at: new Date().toISOString(),
  },
];

const SEED_PROVIDERS: ServiceProvider[] = [
  {
    id: 'sp-1',
    society_id: DEMO_SOCIETY.id,
    name: 'Lakshmi House Help',
    category: 'Maid',
    phone: '9820011100',
    price_label: '₹4000/Month',
    rating: 4.9,
    is_available: true,
    created_at: new Date().toISOString(),
  },
  {
    id: 'sp-2',
    society_id: DEMO_SOCIETY.id,
    name: 'Suresh Plumbing',
    category: 'Plumber',
    phone: '9820011101',
    price_label: '₹300/Visit',
    rating: 4.8,
    is_available: true,
    created_at: new Date().toISOString(),
  },
  {
    id: 'sp-3',
    society_id: DEMO_SOCIETY.id,
    name: 'Kumar Electricals',
    category: 'Electrician',
    phone: '9820011102',
    price_label: '₹400/Visit',
    rating: 4.6,
    is_available: true,
    created_at: new Date().toISOString(),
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

// ---------- MEMBERS ----------
export async function listMembers(profile: UserProfile, isDemoMode: boolean): Promise<UserProfile[]> {
  if (!profile.society_id) return [];
  if (!useRemote(isDemoMode)) {
    const all = await readDemo<UserProfile>(KEYS.members, SEED_MEMBERS);
    return all.filter((m) => m.society_id === profile.society_id);
  }
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('society_id', profile.society_id)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as UserProfile[];
}

export async function updateMember(
  memberId: string,
  role: UserRole,
  status: ApprovalStatus,
  profile: UserProfile,
  isDemoMode: boolean
): Promise<void> {
  if (profile.role !== 'admin') throw new Error('Admin access required');
  if (!useRemote(isDemoMode)) {
    const all = await readDemo<UserProfile>(KEYS.members, SEED_MEMBERS);
    const updated = all.map((m) =>
      m.id === memberId && m.society_id === profile.society_id
        ? { ...m, role, approval_status: status }
        : m
    );
    await writeDemo(KEYS.members, updated);
    return;
  }
  const { error } = await supabase.rpc('admin_update_member', {
    p_member_id: memberId,
    p_role: role,
    p_status: status,
  });
  if (error) throw new Error(error.message);
}

// ---------- ANNOUNCEMENTS ----------
export async function listMessages(societyId: string, isDemoMode: boolean): Promise<SocietyMessage[]> {
  if (!useRemote(isDemoMode)) {
    const all = await readDemo<SocietyMessage>(KEYS.messages, SEED_MESSAGES);
    return all
      .filter((m) => m.society_id === societyId)
      .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
  }
  const { data, error } = await supabase
    .from('society_messages')
    .select('*')
    .eq('society_id', societyId)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as SocietyMessage[];
}

export async function createAnnouncement(
  body: string,
  profile: UserProfile,
  isDemoMode: boolean
): Promise<void> {
  if (!profile.society_id) throw new Error('Missing society');
  const now = new Date().toISOString();
  if (!useRemote(isDemoMode)) {
    const all = await readDemo<SocietyMessage>(KEYS.messages, SEED_MESSAGES);
    const created: SocietyMessage = {
      id: `msg-${Date.now()}`,
      society_id: profile.society_id,
      author_id: profile.id,
      author_name: profile.full_name || 'Committee Admin',
      body: body.trim(),
      is_announcement: true,
      created_at: now,
    };
    await writeDemo(KEYS.messages, [created, ...all]);
    return;
  }
  const { error } = await supabase.from('society_messages').insert({
    society_id: profile.society_id,
    author_id: profile.id,
    author_name: profile.full_name || 'Committee Admin',
    body: body.trim(),
    is_announcement: true,
  });
  if (error) throw new Error(error.message);
}

// ---------- BYE-LAWS ----------
export async function listByeLaws(societyId: string, isDemoMode: boolean): Promise<ByeLaw[]> {
  if (!useRemote(isDemoMode)) {
    const all = await readDemo<ByeLaw>(KEYS.byeLaws, SEED_BYELAWS);
    return all.filter((b) => b.society_id === societyId);
  }
  const { data, error } = await supabase
    .from('bye_laws')
    .select('*')
    .eq('society_id', societyId)
    .order('clause_number', { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as ByeLaw[];
}

export async function createByeLaw(
  clauseNumber: string,
  title: string,
  content: string,
  profile: UserProfile,
  isDemoMode: boolean
): Promise<void> {
  if (!profile.society_id) throw new Error('Missing society');
  const now = new Date().toISOString();
  if (!useRemote(isDemoMode)) {
    const all = await readDemo<ByeLaw>(KEYS.byeLaws, SEED_BYELAWS);
    await writeDemo(KEYS.byeLaws, [
      ...all,
      {
        id: `bl-${Date.now()}`,
        society_id: profile.society_id,
        clause_number: clauseNumber.trim(),
        title: title.trim(),
        content: content.trim(),
        updated_at: now,
      },
    ]);
    return;
  }
  const { error } = await supabase.from('bye_laws').insert({
    society_id: profile.society_id,
    clause_number: clauseNumber.trim(),
    title: title.trim(),
    content: content.trim(),
  });
  if (error) throw new Error(error.message);
}

// ---------- POLLS ----------
export async function listPolls(societyId: string, isDemoMode: boolean): Promise<Poll[]> {
  if (!useRemote(isDemoMode)) {
    const all = await readDemo<Poll>(KEYS.polls, SEED_POLLS);
    return all.filter((p) => p.society_id === societyId);
  }
  const { data, error } = await supabase
    .from('polls')
    .select('*')
    .eq('society_id', societyId)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as Poll[];
}

export async function createPoll(
  title: string,
  options: string[],
  daysOpen: number,
  profile: UserProfile,
  isDemoMode: boolean
): Promise<void> {
  if (!profile.society_id) throw new Error('Missing society');
  const closesAt = new Date(Date.now() + Math.max(1, daysOpen) * 86400000).toISOString();
  if (!useRemote(isDemoMode)) {
    const all = await readDemo<Poll>(KEYS.polls, SEED_POLLS);
    await writeDemo(KEYS.polls, [
      {
        id: `poll-${Date.now()}`,
        society_id: profile.society_id,
        title: title.trim(),
        description: '',
        options,
        closes_at: closesAt,
        created_at: new Date().toISOString(),
      },
      ...all,
    ]);
    return;
  }
  const { error } = await supabase.from('polls').insert({
    society_id: profile.society_id,
    title: title.trim(),
    description: '',
    options,
    closes_at: closesAt,
    created_by: profile.id,
  });
  if (error) throw new Error(error.message);
}

// ---------- TRANSACTIONS ----------
export async function listTransactions(societyId: string, isDemoMode: boolean): Promise<Transaction[]> {
  if (!useRemote(isDemoMode)) {
    const all = await readDemo<Transaction>(KEYS.transactions, SEED_TRANSACTIONS);
    return all
      .filter((tx) => tx.society_id === societyId)
      .sort((a, b) => (a.occurred_on < b.occurred_on ? 1 : -1));
  }
  const { data, error } = await supabase
    .from('transactions')
    .select('*')
    .eq('society_id', societyId)
    .order('occurred_on', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as Transaction[];
}

export async function createTransaction(
  type: 'income' | 'expense',
  category: string,
  description: string,
  amount: number,
  profile: UserProfile,
  isDemoMode: boolean
): Promise<void> {
  if (!profile.society_id) throw new Error('Missing society');
  const today = new Date().toISOString().slice(0, 10);
  if (!useRemote(isDemoMode)) {
    const all = await readDemo<Transaction>(KEYS.transactions, SEED_TRANSACTIONS);
    await writeDemo(KEYS.transactions, [
      {
        id: `tx-${Date.now()}`,
        society_id: profile.society_id,
        type,
        category: category.trim(),
        description: description.trim(),
        amount,
        occurred_on: today,
        created_at: new Date().toISOString(),
      },
      ...all,
    ]);
    return;
  }
  const { error } = await supabase.from('transactions').insert({
    society_id: profile.society_id,
    type,
    category: category.trim(),
    description: description.trim(),
    amount,
    occurred_on: today,
  });
  if (error) throw new Error(error.message);
}

// ---------- SERVICE PROVIDERS ----------
export async function listProviders(societyId: string, isDemoMode: boolean): Promise<ServiceProvider[]> {
  if (!useRemote(isDemoMode)) {
    const all = await readDemo<ServiceProvider>(KEYS.providers, SEED_PROVIDERS);
    return all.filter((p) => p.society_id === societyId);
  }
  const { data, error } = await supabase
    .from('service_providers')
    .select('*')
    .eq('society_id', societyId)
    .order('rating', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as ServiceProvider[];
}

export async function createProvider(
  name: string,
  category: string,
  phone: string,
  priceLabel: string,
  profile: UserProfile,
  isDemoMode: boolean
): Promise<void> {
  if (!profile.society_id) throw new Error('Missing society');
  if (!useRemote(isDemoMode)) {
    const all = await readDemo<ServiceProvider>(KEYS.providers, SEED_PROVIDERS);
    await writeDemo(KEYS.providers, [
      {
        id: `sp-${Date.now()}`,
        society_id: profile.society_id,
        name: name.trim(),
        category: category.trim(),
        phone: phone.trim(),
        price_label: priceLabel.trim(),
        rating: 4.8,
        is_available: true,
        created_at: new Date().toISOString(),
      },
      ...all,
    ]);
    return;
  }
  const { error } = await supabase.from('service_providers').insert({
    society_id: profile.society_id,
    name: name.trim(),
    category: category.trim(),
    phone: phone.trim(),
    price_label: priceLabel.trim(),
    rating: 4.8,
  });
  if (error) throw new Error(error.message);
}
