export type UserRole = 'resident' | 'admin' | 'security' | 'staff';
export type ApprovalStatus = 'none' | 'pending' | 'approved' | 'rejected';

export type TicketStatus = 'open' | 'assigned' | 'in_progress' | 'resolved';
export type TicketPriority = 'low' | 'medium' | 'high' | 'urgent';
export type TicketCategory =
  | 'plumbing'
  | 'electrical'
  | 'parking'
  | 'noise'
  | 'cleanliness'
  | 'lift'
  | 'security'
  | 'other';

export const TICKET_STATUSES: TicketStatus[] = ['open', 'assigned', 'in_progress', 'resolved'];
export const TICKET_PRIORITIES: TicketPriority[] = ['low', 'medium', 'high', 'urgent'];
export const TICKET_CATEGORIES: TicketCategory[] = [
  'plumbing',
  'electrical',
  'parking',
  'noise',
  'cleanliness',
  'lift',
  'security',
  'other',
];

export interface Society {
  id: string;
  name: string;
  address: string;
  city: string;
  invite_code: string;
}

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  society_id: string | null;
  flat_number: string | null;
  role: UserRole;
  approval_status: ApprovalStatus;
  preferred_language: 'en' | 'hi' | 'mr' | 'gu';
}

export interface Ticket {
  id: string;
  ticket_number: string;
  society_id: string;
  created_by: string;
  created_by_name?: string;
  assigned_to: string | null;
  assigned_to_name?: string | null;
  flat_number: string;
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  is_private: boolean;
  due_at: string | null;
  comment_count?: number;
  created_at: string;
  updated_at: string;
}

export interface TicketComment {
  id: string;
  ticket_id: string;
  society_id: string;
  author_id: string;
  author_name: string;
  body: string;
  created_at: string;
}

export interface TicketHistoryEntry {
  id: string;
  ticket_id: string;
  society_id: string;
  changed_by: string | null;
  changed_by_name?: string;
  status: TicketStatus;
  note: string | null;
  created_at: string;
}

export interface ByeLaw {
  id: string;
  society_id: string;
  clause_number: string;
  title: string;
  content: string;
  updated_at: string;
}

export interface Poll {
  id: string;
  society_id: string;
  title: string;
  description: string;
  options: string[];
  closes_at: string;
  created_at: string;
}

export interface Transaction {
  id: string;
  society_id: string;
  type: 'income' | 'expense';
  category: string;
  description: string;
  amount: number;
  occurred_on: string;
  created_at: string;
}

export interface ServiceProvider {
  id: string;
  society_id: string;
  name: string;
  category: string;
  phone: string;
  price_label: string;
  rating: number;
  is_available: boolean;
  created_at: string;
}

export interface SocietyMessage {
  id: string;
  society_id: string;
  author_id: string | null;
  author_name: string;
  body: string;
  is_announcement: boolean;
  created_at: string;
}

export interface PollVote {
  id: string;
  poll_id: string;
  society_id: string;
  flat_number: string;
  voted_by: string;
  option_index: number;
  created_at: string;
}

export type VisitorStatus = 'expected' | 'entered' | 'exited' | 'waiting_approval' | 'denied';

export interface Visitor {
  id: string;
  society_id: string;
  created_by: string | null;
  flat_number: string;
  visitor_name: string;
  phone: string | null;
  purpose: string;
  pass_code: string;
  qr_token: string;
  status: VisitorStatus;
  expected_at: string;
  entered_at: string | null;
  exited_at: string | null;
  created_at: string;
}

export interface AppNotification {
  id: string;
  society_id: string;
  user_id: string;
  title: string;
  body: string;
  is_read: boolean;
  created_at: string;
}

export interface DemoAccount {
  role: UserRole;
  email: string;
  password: string;
  full_name: string;
  flat_number: string;
  society_name: string;
}

export const DEMO_SOCIETY: Society = {
  id: '11111111-1111-1111-1111-111111111111',
  name: 'Shanti Niketan CHS',
  address: 'Plot 14, Sector 7, Kothrud',
  city: 'Pune',
  invite_code: 'SHANTI01',
};

/** Fake accounts — rendered ONLY when __DEV__ is true. */
export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    role: 'admin',
    email: 'admin@panchayat.in',
    password: 'admin123',
    full_name: 'Rajesh Sharma',
    flat_number: 'A-101',
    society_name: DEMO_SOCIETY.name,
  },
  {
    role: 'resident',
    email: 'resident@panchayat.in',
    password: 'resident123',
    full_name: 'Anita Deshmukh',
    flat_number: 'A-304',
    society_name: DEMO_SOCIETY.name,
  },
  {
    role: 'security',
    email: 'security@panchayat.in',
    password: 'security123',
    full_name: 'Vikram Singh',
    flat_number: 'GATE-1',
    society_name: DEMO_SOCIETY.name,
  },
  {
    role: 'staff',
    email: 'staff@panchayat.in',
    password: 'staff123',
    full_name: 'Ramesh Plumber',
    flat_number: 'STAFF-1',
    society_name: DEMO_SOCIETY.name,
  },
];

export const DEMO_STAFF = [
  { id: 'demo-staff-1', full_name: 'Ramesh Plumber', role: 'staff' as UserRole },
  { id: 'demo-staff-2', full_name: 'Suresh Electrician', role: 'staff' as UserRole },
];
