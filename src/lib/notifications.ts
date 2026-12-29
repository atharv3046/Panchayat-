import AsyncStorage from '@react-native-async-storage/async-storage';

import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { DEMO_SOCIETY, type AppNotification, type UserProfile } from '@/types/database';

const NOTIF_KEY = 'panchayat.demoNotifications.v1';

const SEED_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'n-1',
    society_id: DEMO_SOCIETY.id,
    user_id: 'demo-resident',
    title: 'Lift #2 servicing this Sunday',
    body: 'Maintenance scheduled from 10 AM to 12 PM. Please use Lift #1 or stairs.',
    is_read: false,
    created_at: new Date(Date.now() - 2 * 3600000).toISOString(),
  },
  {
    id: 'n-2',
    society_id: DEMO_SOCIETY.id,
    user_id: 'demo-resident',
    title: 'Plumber assigned to ticket PN-1002',
    body: 'Ramesh Plumber will inspect your bathroom sink leak today.',
    is_read: false,
    created_at: new Date(Date.now() - 12 * 3600000).toISOString(),
  },
  {
    id: 'n-3',
    society_id: DEMO_SOCIETY.id,
    user_id: 'demo-resident',
    title: 'New poll: Rooftop solar panels',
    body: 'Cast your flat vote in the Society tab before voting closes.',
    is_read: true,
    created_at: new Date(Date.now() - 36 * 3600000).toISOString(),
  },
];

async function readDemo(): Promise<AppNotification[]> {
  try {
    const raw = await AsyncStorage.getItem(NOTIF_KEY);
    if (!raw) {
      await AsyncStorage.setItem(NOTIF_KEY, JSON.stringify(SEED_NOTIFICATIONS));
      return SEED_NOTIFICATIONS;
    }
    return JSON.parse(raw) as AppNotification[];
  } catch {
    return SEED_NOTIFICATIONS;
  }
}

export async function listNotifications(
  profile: UserProfile,
  isDemoMode: boolean
): Promise<AppNotification[]> {
  if (!isSupabaseConfigured || isDemoMode) {
    const all = await readDemo();
    return all
      .filter((n) => n.society_id === profile.society_id && (n.user_id === profile.id || profile.role === 'admin'))
      .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
  }

  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', profile.id)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as AppNotification[];
}

export async function markNotificationRead(
  notificationId: string,
  profile: UserProfile,
  isDemoMode: boolean
): Promise<void> {
  if (!isSupabaseConfigured || isDemoMode) {
    const all = await readDemo();
    const updated = all.map((n) => (n.id === notificationId ? { ...n, is_read: true } : n));
    await AsyncStorage.setItem(NOTIF_KEY, JSON.stringify(updated)).catch(() => {});
    return;
  }
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId)
    .eq('user_id', profile.id);
  if (error) throw new Error(error.message);
}

export async function markAllNotificationsRead(
  profile: UserProfile,
  isDemoMode: boolean
): Promise<void> {
  if (!isSupabaseConfigured || isDemoMode) {
    const all = await readDemo();
    const updated = all.map((n) =>
      n.society_id === profile.society_id ? { ...n, is_read: true } : n
    );
    await AsyncStorage.setItem(NOTIF_KEY, JSON.stringify(updated)).catch(() => {});
    return;
  }
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', profile.id)
    .eq('is_read', false);
  if (error) throw new Error(error.message);
}
