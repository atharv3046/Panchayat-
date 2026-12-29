import { router, useFocusEffect } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/ui/primary-button';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/state-view';
import { StatusPill } from '@/components/ui/status-pill';
import { FontSize, MaxContentWidth, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useTheme } from '@/hooks/use-theme';
import { useLanguage } from '@/i18n';
import { listMembers } from '@/lib/admin';
import { adminUpdateTicket, listTickets } from '@/lib/tickets';
import {
  DEMO_STAFF,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  type Ticket,
  type TicketPriority,
  type TicketStatus,
} from '@/types/database';

interface StaffOption {
  id: string;
  full_name: string;
}

export default function AdminTicketsScreen() {
  const theme = useTheme();
  const { t } = useLanguage();
  const { profile, isDemoMode } = useAuth();

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [staffList, setStaffList] = useState<StaffOption[]>(DEMO_STAFF);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [savedBanner, setSavedBanner] = useState('');

  const [editing, setEditing] = useState<Ticket | null>(null);
  const [status, setStatus] = useState<TicketStatus>('open');
  const [priority, setPriority] = useState<TicketPriority>('medium');
  const [assignedTo, setAssignedTo] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!profile || profile.role !== 'admin') {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      const [ticketRows, memberRows] = await Promise.all([
        listTickets(profile, isDemoMode),
        listMembers(profile, isDemoMode),
      ]);
      setTickets(ticketRows);
      const staffMembers = memberRows
        .filter((m) => m.role === 'staff' && m.approval_status === 'approved')
        .map((m) => ({ id: m.id, full_name: m.full_name || m.email }));
      setStaffList(staffMembers.length > 0 ? staffMembers : isDemoMode ? DEMO_STAFF : []);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.errorMessage);
    } finally {
      setLoading(false);
    }
  }, [isDemoMode, profile, t.common.errorMessage]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const openEditor = (tk: Ticket) => {
    setEditing(tk);
    setStatus(tk.status);
    setPriority(tk.priority);
    setAssignedTo(tk.assigned_to);
    setSavedBanner('');
  };

  const handleSave = async () => {
    if (!profile || !editing) return;
    setSaving(true);
    try {
      const match = staffList.find((s) => s.id === assignedTo);
      await adminUpdateTicket(
        editing.id,
        {
          status,
          priority,
          assigned_to: assignedTo,
          assigned_to_name: match?.full_name ?? null,
        },
        profile,
        isDemoMode
      );
      setEditing(null);
      setSavedBanner(t.admin.savedMsg);
      await load();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.errorMessage);
    } finally {
      setSaving(false);
    }
  };

  if (profile?.role !== 'admin') {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
        <View style={styles.pad}>
          <EmptyState title={t.admin.restrictedTitle} message={t.admin.restrictedBody} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.inner}>
          <View style={styles.headerRow}>
            <Pressable
              onPress={() => router.back()}
              style={[styles.iconBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <SymbolView
                name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
                tintColor={theme.text}
                size={22}
              />
            </Pressable>
            <View style={styles.headerCopy}>
              <Text style={[styles.title, { color: theme.text }]}>{t.admin.manageTickets}</Text>
              <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                {t.admin.manageTicketsSub}
              </Text>
            </View>
          </View>

          {savedBanner ? (
            <View style={[styles.banner, { backgroundColor: theme.successSoft, borderColor: theme.success }]}>
              <Text style={[styles.bannerText, { color: theme.success }]}>{savedBanner}</Text>
            </View>
          ) : null}

          {loading ? <LoadingState /> : null}
          {!loading && errorMsg ? <ErrorState message={errorMsg} onRetry={load} /> : null}
          {!loading && !errorMsg && tickets.length === 0 ? (
            <EmptyState title={t.tickets.emptyTitle} message={t.tickets.emptyMessage} />
          ) : null}

          {!loading && !errorMsg ? (
            <View style={styles.list}>
              {tickets.map((tk) => (
                <Pressable
                  key={tk.id}
                  onPress={() => openEditor(tk)}
                  style={({ pressed }) => [
                    styles.card,
                    { backgroundColor: theme.surface, borderColor: theme.border, opacity: pressed ? 0.85 : 1 },
                  ]}>
                  <View style={styles.topRow}>
                    <Text style={[styles.cardTitle, { color: theme.text }]}>{tk.title}</Text>
                    <StatusPill status={tk.status} />
                  </View>
                  <Text style={[styles.meta, { color: theme.textSecondary }]}>
                    {tk.ticket_number} · {t.tickets.flatLabel} {tk.flat_number} · {t.tickets.priority[tk.priority]}
                  </Text>
                  <Text style={[styles.meta, { color: theme.primary }]}>
                    {t.tickets.assignedTo}: {tk.assigned_to_name || t.admin.unassigned}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>
      </ScrollView>

      {/* Edit Modal */}
      <Modal visible={editing !== null} animationType="slide" transparent onRequestClose={() => setEditing(null)}>
        <Pressable style={styles.backdrop} onPress={() => setEditing(null)}>
          <Pressable style={[styles.sheet, { backgroundColor: theme.surface }]} onPress={() => {}}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.sheetInner}>
                <View style={styles.sheetHeader}>
                  <Text style={[styles.sheetTitle, { color: theme.text }]}>{editing?.title}</Text>
                  <Pressable onPress={() => setEditing(null)} hitSlop={8}>
                    <SymbolView
                      name={{ ios: 'xmark.circle.fill', android: 'close', web: 'close' }}
                      tintColor={theme.textSecondary}
                      size={26}
                    />
                  </Pressable>
                </View>

                <View style={styles.field}>
                  <Text style={[styles.label, { color: theme.text }]}>{t.tickets.statusLabel}</Text>
                  <View style={styles.wrapRow}>
                    {TICKET_STATUSES.map((s) => (
                      <Pressable
                        key={s}
                        onPress={() => setStatus(s)}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: status === s ? theme.navyCard : theme.background,
                            borderColor: status === s ? theme.navyCard : theme.border,
                          },
                        ]}>
                        <Text style={[styles.chipText, { color: status === s ? '#FFFFFF' : theme.text }]}>
                          {t.tickets.status[s]}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>

                <View style={styles.field}>
                  <Text style={[styles.label, { color: theme.text }]}>{t.tickets.priorityLabel}</Text>
                  <View style={styles.wrapRow}>
                    {TICKET_PRIORITIES.map((p) => (
                      <Pressable
                        key={p}
                        onPress={() => setPriority(p)}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: priority === p ? theme.primary : theme.background,
                            borderColor: priority === p ? theme.primary : theme.border,
                          },
                        ]}>
                        <Text style={[styles.chipText, { color: priority === p ? '#FFFFFF' : theme.text }]}>
                          {t.tickets.priority[p]}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>

                <View style={styles.field}>
                  <Text style={[styles.label, { color: theme.text }]}>{t.admin.assignLabel}</Text>
                  <View style={styles.wrapRow}>
                    <Pressable
                      onPress={() => setAssignedTo(null)}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: assignedTo === null ? theme.navyCard : theme.background,
                          borderColor: assignedTo === null ? theme.navyCard : theme.border,
                        },
                      ]}>
                      <Text style={[styles.chipText, { color: assignedTo === null ? '#FFFFFF' : theme.text }]}>
                        {t.admin.unassigned}
                      </Text>
                    </Pressable>
                    {staffList.map((st) => (
                      <Pressable
                        key={st.id}
                        onPress={() => setAssignedTo(st.id)}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: assignedTo === st.id ? theme.navyCard : theme.background,
                            borderColor: assignedTo === st.id ? theme.navyCard : theme.border,
                          },
                        ]}>
                        <Text style={[styles.chipText, { color: assignedTo === st.id ? '#FFFFFF' : theme.text }]}>
                          {st.full_name}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>

                <PrimaryButton
                  label={saving ? t.common.loading : t.admin.saveChanges}
                  onPress={handleSave}
                  disabled={saving}
                />
              </View>
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  pad: { padding: Spacing.three },
  scroll: { padding: Spacing.three, paddingBottom: Spacing.six, alignItems: 'center' },
  inner: { width: '100%', maxWidth: MaxContentWidth, gap: Spacing.three },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two + 4 },
  iconBtn: {
    width: TouchTarget - 4,
    height: TouchTarget - 4,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCopy: { flex: 1, gap: 2 },
  title: { fontSize: FontSize.title, fontWeight: '800' },
  subtitle: { fontSize: FontSize.body, lineHeight: 22 },
  banner: { borderRadius: Radius.md, borderWidth: 1, padding: Spacing.three },
  bannerText: { fontSize: FontSize.body, fontWeight: '700' },
  list: { gap: Spacing.two + 4 },
  card: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.three,
    gap: 8,
  },
  topRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: Spacing.two },
  cardTitle: { flex: 1, fontSize: FontSize.bodyLarge, fontWeight: '800', lineHeight: 24 },
  meta: { fontSize: FontSize.small, fontWeight: '600', lineHeight: 20 },
  backdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.5)', justifyContent: 'flex-end' },
  sheet: {
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    maxHeight: '85%',
    padding: Spacing.three + 4,
  },
  sheetInner: { gap: Spacing.three },
  sheetHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: Spacing.two },
  sheetTitle: { flex: 1, fontSize: FontSize.heading, fontWeight: '800', lineHeight: 28 },
  field: { gap: 8 },
  label: { fontSize: FontSize.body, fontWeight: '700' },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: {
    minHeight: 42,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.full,
    borderWidth: 1,
    justifyContent: 'center',
  },
  chipText: { fontSize: FontSize.small, fontWeight: '700' },
});
