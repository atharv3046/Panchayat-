import AsyncStorage from '@react-native-async-storage/async-storage';

import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import {
  DEMO_SOCIETY,
  type Ticket,
  type TicketCategory,
  type TicketComment,
  type TicketHistoryEntry,
  type TicketPriority,
  type TicketStatus,
  type UserProfile,
} from '@/types/database';

const DEMO_TICKETS_KEY = 'panchayat.demoTickets.v1';
const DEMO_COMMENTS_KEY = 'panchayat.demoTicketComments.v1';
const DEMO_HISTORY_KEY = 'panchayat.demoTicketHistory.v1';

const SEED_TICKETS: Ticket[] = [
  {
    id: 'demo-t-1',
    ticket_number: 'PN-1001',
    society_id: DEMO_SOCIETY.id,
    created_by: 'demo-resident',
    created_by_name: 'Anita Deshmukh',
    assigned_to: null,
    assigned_to_name: null,
    flat_number: 'A-304',
    title: '9pm loud music near B-Wing',
    description: 'Loud speaker music played on the terrace near B-Wing past quiet hours.',
    category: 'noise',
    priority: 'medium',
    status: 'open',
    is_private: false,
    due_at: new Date(Date.now() + 2 * 86400000).toISOString(),
    comment_count: 1,
    created_at: new Date(Date.now() - 3 * 3600000).toISOString(),
    updated_at: new Date(Date.now() - 3 * 3600000).toISOString(),
  },
  {
    id: 'demo-t-2',
    ticket_number: 'PN-1002',
    society_id: DEMO_SOCIETY.id,
    created_by: 'demo-resident',
    created_by_name: 'Anita Deshmukh',
    assigned_to: 'demo-staff-1',
    assigned_to_name: 'Ramesh Plumber',
    flat_number: 'A-304',
    title: 'Bathroom pipe leak under sink',
    description: 'Slow water dripping inside the cabinet since yesterday morning.',
    category: 'plumbing',
    priority: 'high',
    status: 'in_progress',
    is_private: true,
    due_at: new Date(Date.now() + 86400000).toISOString(),
    comment_count: 2,
    created_at: new Date(Date.now() - 26 * 3600000).toISOString(),
    updated_at: new Date(Date.now() - 4 * 3600000).toISOString(),
  },
  {
    id: 'demo-t-3',
    ticket_number: 'PN-1003',
    society_id: DEMO_SOCIETY.id,
    created_by: 'demo-resident',
    created_by_name: 'Anita Deshmukh',
    assigned_to: 'demo-staff-2',
    assigned_to_name: 'Suresh Electrician',
    flat_number: 'A-304',
    title: 'Basement parking bulb flickering',
    description: 'Light near slot P-18 turns on and off every few seconds.',
    category: 'electrical',
    priority: 'low',
    status: 'resolved',
    is_private: false,
    due_at: null,
    comment_count: 1,
    created_at: new Date(Date.now() - 5 * 86400000).toISOString(),
    updated_at: new Date(Date.now() - 2 * 86400000).toISOString(),
  },
];

const SEED_COMMENTS: TicketComment[] = [
  {
    id: 'demo-c-1',
    ticket_id: 'demo-t-1',
    society_id: DEMO_SOCIETY.id,
    author_id: 'demo-admin',
    author_name: 'Rajesh Sharma',
    body: 'We have notified the watchman to check the terrace.',
    created_at: new Date(Date.now() - 2 * 3600000).toISOString(),
  },
  {
    id: 'demo-c-2',
    ticket_id: 'demo-t-2',
    society_id: DEMO_SOCIETY.id,
    author_id: 'demo-admin',
    author_name: 'Rajesh Sharma',
    body: 'Assigned to Ramesh Plumber for inspection today.',
    created_at: new Date(Date.now() - 18 * 3600000).toISOString(),
  },
  {
    id: 'demo-c-3',
    ticket_id: 'demo-t-2',
    society_id: DEMO_SOCIETY.id,
    author_id: 'demo-staff-1',
    author_name: 'Ramesh Plumber',
    body: 'Washer needs replacement. Will finish by 5 PM.',
    created_at: new Date(Date.now() - 4 * 3600000).toISOString(),
  },
  {
    id: 'demo-c-4',
    ticket_id: 'demo-t-3',
    society_id: DEMO_SOCIETY.id,
    author_id: 'demo-staff-2',
    author_name: 'Suresh Electrician',
    body: 'Replaced LED tube and starter near P-18.',
    created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
  },
];

const SEED_HISTORY: TicketHistoryEntry[] = [
  {
    id: 'demo-h-1',
    ticket_id: 'demo-t-1',
    society_id: DEMO_SOCIETY.id,
    changed_by: 'demo-resident',
    changed_by_name: 'Anita Deshmukh',
    status: 'open',
    note: 'Ticket created',
    created_at: new Date(Date.now() - 3 * 3600000).toISOString(),
  },
  {
    id: 'demo-h-2',
    ticket_id: 'demo-t-2',
    society_id: DEMO_SOCIETY.id,
    changed_by: 'demo-resident',
    changed_by_name: 'Anita Deshmukh',
    status: 'open',
    note: 'Ticket created',
    created_at: new Date(Date.now() - 26 * 3600000).toISOString(),
  },
  {
    id: 'demo-h-3',
    ticket_id: 'demo-t-2',
    society_id: DEMO_SOCIETY.id,
    changed_by: 'demo-admin',
    changed_by_name: 'Rajesh Sharma',
    status: 'assigned',
    note: 'Assigned to Ramesh Plumber',
    created_at: new Date(Date.now() - 18 * 3600000).toISOString(),
  },
  {
    id: 'demo-h-4',
    ticket_id: 'demo-t-2',
    society_id: DEMO_SOCIETY.id,
    changed_by: 'demo-staff-1',
    changed_by_name: 'Ramesh Plumber',
    status: 'in_progress',
    note: 'Replacement part collected',
    created_at: new Date(Date.now() - 4 * 3600000).toISOString(),
  },
  {
    id: 'demo-h-5',
    ticket_id: 'demo-t-3',
    society_id: DEMO_SOCIETY.id,
    changed_by: 'demo-resident',
    changed_by_name: 'Anita Deshmukh',
    status: 'open',
    note: 'Ticket created',
    created_at: new Date(Date.now() - 5 * 86400000).toISOString(),
  },
  {
    id: 'demo-h-6',
    ticket_id: 'demo-t-3',
    society_id: DEMO_SOCIETY.id,
    changed_by: 'demo-admin',
    changed_by_name: 'Rajesh Sharma',
    status: 'assigned',
    note: 'Assigned to Suresh Electrician',
    created_at: new Date(Date.now() - 4 * 86400000).toISOString(),
  },
  {
    id: 'demo-h-7',
    ticket_id: 'demo-t-3',
    society_id: DEMO_SOCIETY.id,
    changed_by: 'demo-staff-2',
    changed_by_name: 'Suresh Electrician',
    status: 'in_progress',
    note: 'Inspecting fixture',
    created_at: new Date(Date.now() - 3 * 86400000).toISOString(),
  },
  {
    id: 'demo-h-8',
    ticket_id: 'demo-t-3',
    society_id: DEMO_SOCIETY.id,
    changed_by: 'demo-staff-2',
    changed_by_name: 'Suresh Electrician',
    status: 'resolved',
    note: 'LED tube replaced and tested',
    created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
  },
];

async function readDemoList<T>(key: string, fallback: T[]): Promise<T[]> {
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

async function writeDemoList<T>(key: string, items: T[]): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(items)).catch(() => {});
}

function canViewTicket(ticket: Ticket, profile: UserProfile): boolean {
  if (ticket.society_id !== profile.society_id) return false;
  if (profile.role === 'admin') return true;
  if (profile.role === 'staff') return ticket.assigned_to === profile.id;
  if (profile.role === 'resident') return !ticket.is_private || ticket.created_by === profile.id;
  return false; // security cannot view tickets
}

function useRemote(isDemoMode: boolean) {
  return isSupabaseConfigured && !isDemoMode;
}

export async function listTickets(profile: UserProfile, isDemoMode: boolean): Promise<Ticket[]> {
  if (profile.role === 'security') return [];

  if (!useRemote(isDemoMode)) {
    const [tickets, comments] = await Promise.all([
      readDemoList<Ticket>(DEMO_TICKETS_KEY, SEED_TICKETS),
      readDemoList<TicketComment>(DEMO_COMMENTS_KEY, SEED_COMMENTS),
    ]);
    return tickets
      .filter((item) => canViewTicket(item, profile))
      .map((item) => ({
        ...item,
        comment_count: comments.filter((c) => c.ticket_id === item.id).length,
      }))
      .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
  }

  const { data, error } = await supabase
    .from('tickets')
    .select('*, creator:profiles!tickets_created_by_fkey(full_name), assignee:profiles!tickets_assigned_to_fkey(full_name)')
    .eq('society_id', profile.society_id)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);

  return (data ?? []).map((row) => ({
    ...(row as Ticket),
    created_by_name: (row as { creator?: { full_name?: string } | null }).creator?.full_name ?? '',
    assigned_to_name: (row as { assignee?: { full_name?: string } | null }).assignee?.full_name ?? null,
    comment_count: 0,
  }));
}

export interface TicketDetailBundle {
  ticket: Ticket;
  comments: TicketComment[];
  history: TicketHistoryEntry[];
}

export async function getTicketDetail(
  ticketId: string,
  profile: UserProfile,
  isDemoMode: boolean
): Promise<TicketDetailBundle | null> {
  if (profile.role === 'security') return null;

  if (!useRemote(isDemoMode)) {
    const [tickets, comments, history] = await Promise.all([
      readDemoList<Ticket>(DEMO_TICKETS_KEY, SEED_TICKETS),
      readDemoList<TicketComment>(DEMO_COMMENTS_KEY, SEED_COMMENTS),
      readDemoList<TicketHistoryEntry>(DEMO_HISTORY_KEY, SEED_HISTORY),
    ]);
    const found = tickets.find((item) => item.id === ticketId);
    if (!found || !canViewTicket(found, profile)) return null;

    return {
      ticket: found,
      comments: comments
        .filter((c) => c.ticket_id === ticketId)
        .sort((a, b) => (a.created_at > b.created_at ? 1 : -1)),
      history: history
        .filter((h) => h.ticket_id === ticketId)
        .sort((a, b) => (a.created_at > b.created_at ? 1 : -1)),
    };
  }

  const { data: ticketRow, error: tErr } = await supabase
    .from('tickets')
    .select('*, creator:profiles!tickets_created_by_fkey(full_name), assignee:profiles!tickets_assigned_to_fkey(full_name)')
    .eq('id', ticketId)
    .single();

  if (tErr || !ticketRow) return null;

  const [commentsRes, historyRes] = await Promise.all([
    supabase
      .from('ticket_comments')
      .select('*, author:profiles!ticket_comments_author_id_fkey(full_name)')
      .eq('ticket_id', ticketId)
      .order('created_at', { ascending: true }),
    supabase
      .from('ticket_history')
      .select('*, actor:profiles!ticket_history_changed_by_fkey(full_name)')
      .eq('ticket_id', ticketId)
      .order('created_at', { ascending: true }),
  ]);

  return {
    ticket: {
      ...(ticketRow as Ticket),
      created_by_name: (ticketRow as { creator?: { full_name?: string } | null }).creator?.full_name ?? '',
      assigned_to_name: (ticketRow as { assignee?: { full_name?: string } | null }).assignee?.full_name ?? null,
    },
    comments: (commentsRes.data ?? []).map((c) => ({
      ...(c as TicketComment),
      author_name: (c as { author?: { full_name?: string } | null }).author?.full_name ?? 'Member',
    })),
    history: (historyRes.data ?? []).map((h) => ({
      ...(h as TicketHistoryEntry),
      changed_by_name: (h as { actor?: { full_name?: string } | null }).actor?.full_name ?? '',
    })),
  };
}

export interface CreateTicketInput {
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  is_private: boolean;
}

export async function createTicket(
  input: CreateTicketInput,
  profile: UserProfile,
  isDemoMode: boolean
): Promise<Ticket> {
  if (!profile.society_id) {
    throw new Error('Join a society before creating a ticket.');
  }
  const now = new Date().toISOString();
  const ticketNumber = `PN-${Math.floor(1000 + Math.random() * 9000)}`;

  if (!useRemote(isDemoMode)) {
    const tickets = await readDemoList<Ticket>(DEMO_TICKETS_KEY, SEED_TICKETS);
    const history = await readDemoList<TicketHistoryEntry>(DEMO_HISTORY_KEY, SEED_HISTORY);

    const newTicket: Ticket = {
      id: `demo-t-${Date.now()}`,
      ticket_number: ticketNumber,
      society_id: profile.society_id,
      created_by: profile.id,
      created_by_name: profile.full_name || profile.email,
      assigned_to: null,
      assigned_to_name: null,
      flat_number: profile.flat_number || 'N/A',
      title: input.title.trim(),
      description: input.description.trim(),
      category: input.category,
      priority: input.priority,
      status: 'open',
      is_private: input.is_private,
      due_at: new Date(Date.now() + 3 * 86400000).toISOString(),
      comment_count: 0,
      created_at: now,
      updated_at: now,
    };

    const entry: TicketHistoryEntry = {
      id: `demo-h-${Date.now()}`,
      ticket_id: newTicket.id,
      society_id: profile.society_id,
      changed_by: profile.id,
      changed_by_name: profile.full_name || profile.email,
      status: 'open',
      note: 'Ticket created',
      created_at: now,
    };

    await Promise.all([
      writeDemoList(DEMO_TICKETS_KEY, [newTicket, ...tickets]),
      writeDemoList(DEMO_HISTORY_KEY, [...history, entry]),
    ]);
    return newTicket;
  }

  const { data, error } = await supabase
    .from('tickets')
    .insert({
      ticket_number: ticketNumber,
      society_id: profile.society_id,
      created_by: profile.id,
      flat_number: profile.flat_number || 'N/A',
      title: input.title.trim(),
      description: input.description.trim(),
      category: input.category,
      priority: input.priority,
      status: 'open',
      is_private: input.is_private,
    })
    .select('*')
    .single();

  if (error || !data) throw new Error(error?.message ?? 'Could not create ticket');

  await supabase.from('ticket_history').insert({
    ticket_id: (data as Ticket).id,
    society_id: profile.society_id,
    changed_by: profile.id,
    status: 'open',
    note: 'Ticket created',
  });

  return data as Ticket;
}

export async function addTicketComment(
  ticketId: string,
  body: string,
  profile: UserProfile,
  isDemoMode: boolean
): Promise<TicketComment> {
  if (!profile.society_id) throw new Error('Missing society');
  const now = new Date().toISOString();

  if (!useRemote(isDemoMode)) {
    const comments = await readDemoList<TicketComment>(DEMO_COMMENTS_KEY, SEED_COMMENTS);
    const created: TicketComment = {
      id: `demo-c-${Date.now()}`,
      ticket_id: ticketId,
      society_id: profile.society_id,
      author_id: profile.id,
      author_name: profile.full_name || profile.email,
      body: body.trim(),
      created_at: now,
    };
    await writeDemoList(DEMO_COMMENTS_KEY, [...comments, created]);
    return created;
  }

  const { data, error } = await supabase
    .from('ticket_comments')
    .insert({
      ticket_id: ticketId,
      society_id: profile.society_id,
      author_id: profile.id,
      body: body.trim(),
    })
    .select('*')
    .single();

  if (error || !data) throw new Error(error?.message ?? 'Could not post comment');
  return {
    ...(data as TicketComment),
    author_name: profile.full_name || profile.email,
  };
}

export async function reopenTicket(
  ticketId: string,
  note: string,
  profile: UserProfile,
  isDemoMode: boolean
): Promise<void> {
  if (!profile.society_id) throw new Error('Missing society');
  const now = new Date().toISOString();

  if (!useRemote(isDemoMode)) {
    const [tickets, history] = await Promise.all([
      readDemoList<Ticket>(DEMO_TICKETS_KEY, SEED_TICKETS),
      readDemoList<TicketHistoryEntry>(DEMO_HISTORY_KEY, SEED_HISTORY),
    ]);

    const updated = tickets.map((t) =>
      t.id === ticketId ? { ...t, status: 'open' as const, updated_at: now } : t
    );

    const entry: TicketHistoryEntry = {
      id: `demo-h-${Date.now()}`,
      ticket_id: ticketId,
      society_id: profile.society_id,
      changed_by: profile.id,
      changed_by_name: profile.full_name || profile.email,
      status: 'open',
      note,
      created_at: now,
    };

    await Promise.all([
      writeDemoList(DEMO_TICKETS_KEY, updated),
      writeDemoList(DEMO_HISTORY_KEY, [...history, entry]),
    ]);
    return;
  }

  const { error } = await supabase
    .from('tickets')
    .update({ status: 'open', updated_at: now })
    .eq('id', ticketId);

  if (error) throw new Error(error.message);

  await supabase.from('ticket_history').insert({
    ticket_id: ticketId,
    society_id: profile.society_id,
    changed_by: profile.id,
    status: 'open',
    note,
  });
}

export interface UpdateTicketAdminInput {
  status: TicketStatus;
  priority: TicketPriority;
  assigned_to: string | null;
  assigned_to_name?: string | null;
  note?: string;
}

export async function adminUpdateTicket(
  ticketId: string,
  input: UpdateTicketAdminInput,
  profile: UserProfile,
  isDemoMode: boolean
): Promise<void> {
  if (!profile.society_id || profile.role !== 'admin') {
    throw new Error('Only committee admins can manage tickets.');
  }
  const now = new Date().toISOString();

  if (!useRemote(isDemoMode)) {
    const [tickets, history] = await Promise.all([
      readDemoList<Ticket>(DEMO_TICKETS_KEY, SEED_TICKETS),
      readDemoList<TicketHistoryEntry>(DEMO_HISTORY_KEY, SEED_HISTORY),
    ]);

    const updated = tickets.map((t) =>
      t.id === ticketId
        ? {
            ...t,
            status: input.status,
            priority: input.priority,
            assigned_to: input.assigned_to,
            assigned_to_name: input.assigned_to_name ?? null,
            updated_at: now,
          }
        : t
    );

    const entry: TicketHistoryEntry = {
      id: `demo-h-${Date.now()}`,
      ticket_id: ticketId,
      society_id: profile.society_id,
      changed_by: profile.id,
      changed_by_name: profile.full_name || profile.email,
      status: input.status,
      note: input.note?.trim() || (input.assigned_to_name ? `Assigned to ${input.assigned_to_name}` : `Updated to ${input.status}`),
      created_at: now,
    };

    await Promise.all([
      writeDemoList(DEMO_TICKETS_KEY, updated),
      writeDemoList(DEMO_HISTORY_KEY, [...history, entry]),
    ]);
    return;
  }

  const { error } = await supabase
    .from('tickets')
    .update({
      status: input.status,
      priority: input.priority,
      assigned_to: input.assigned_to,
      updated_at: now,
    })
    .eq('id', ticketId)
    .eq('society_id', profile.society_id);

  if (error) throw new Error(error.message);

  await supabase.from('ticket_history').insert({
    ticket_id: ticketId,
    society_id: profile.society_id,
    changed_by: profile.id,
    status: input.status,
    note: input.note?.trim() || `Updated to ${input.status}`,
  });
}

export async function staffUpdateTicket(
  ticketId: string,
  status: TicketStatus,
  note: string,
  profile: UserProfile,
  isDemoMode: boolean
): Promise<void> {
  if (!profile.society_id || (profile.role !== 'staff' && profile.role !== 'admin')) {
    throw new Error('Only assigned staff can update job cards.');
  }
  const now = new Date().toISOString();

  if (!useRemote(isDemoMode)) {
    const [tickets, history, comments] = await Promise.all([
      readDemoList<Ticket>(DEMO_TICKETS_KEY, SEED_TICKETS),
      readDemoList<TicketHistoryEntry>(DEMO_HISTORY_KEY, SEED_HISTORY),
      readDemoList<TicketComment>(DEMO_COMMENTS_KEY, SEED_COMMENTS),
    ]);

    const updated = tickets.map((t) =>
      t.id === ticketId ? { ...t, status, updated_at: now } : t
    );

    const entry: TicketHistoryEntry = {
      id: `demo-h-${Date.now()}`,
      ticket_id: ticketId,
      society_id: profile.society_id,
      changed_by: profile.id,
      changed_by_name: profile.full_name || profile.email,
      status,
      note: note.trim() || `Marked as ${status}`,
      created_at: now,
    };

    const writes: Promise<void>[] = [
      writeDemoList(DEMO_TICKETS_KEY, updated),
      writeDemoList(DEMO_HISTORY_KEY, [...history, entry]),
    ];

    if (note.trim()) {
      const comment: TicketComment = {
        id: `demo-c-${Date.now()}`,
        ticket_id: ticketId,
        society_id: profile.society_id,
        author_id: profile.id,
        author_name: profile.full_name || profile.email,
        body: note.trim(),
        created_at: now,
      };
      writes.push(writeDemoList(DEMO_COMMENTS_KEY, [...comments, comment]));
    }

    await Promise.all(writes);
    return;
  }

  const { error } = await supabase
    .from('tickets')
    .update({ status, updated_at: now })
    .eq('id', ticketId)
    .eq('society_id', profile.society_id);

  if (error) throw new Error(error.message);

  await supabase.from('ticket_history').insert({
    ticket_id: ticketId,
    society_id: profile.society_id,
    changed_by: profile.id,
    status,
    note: note.trim() || `Marked as ${status}`,
  });

  if (note.trim()) {
    await supabase.from('ticket_comments').insert({
      ticket_id: ticketId,
      society_id: profile.society_id,
      author_id: profile.id,
      body: note.trim(),
    });
  }
}
