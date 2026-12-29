import { router, useFocusEffect } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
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
import { listTickets, staffUpdateTicket } from '@/lib/tickets';
import { TICKET_STATUSES, type Ticket, type TicketStatus } from '@/types/database';

export default function StaffJobsScreen() {
  const theme = useTheme();
  const { t } = useLanguage();
  const { profile, isDemoMode } = useAuth();

  const [jobs, setJobs] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [savedBanner, setSavedBanner] = useState('');

  const [selected, setSelected] = useState<Ticket | null>(null);
  const [status, setStatus] = useState<TicketStatus>('in_progress');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!profile || (profile.role !== 'staff' && profile.role !== 'admin')) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      const data = await listTickets(profile, isDemoMode);
      setJobs(data);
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

  const handleUpdate = async () => {
    if (!profile || !selected) return;
    setSaving(true);
    try {
      await staffUpdateTicket(selected.id, status, note, profile, isDemoMode);
      setSelected(null);
      setNote('');
      setSavedBanner(t.staff.updatedMsg);
      await load();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.errorMessage);
    } finally {
      setSaving(false);
    }
  };

  if (profile?.role !== 'staff' && profile?.role !== 'admin') {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
        <View style={styles.pad}>
          <EmptyState title={t.staff.restrictedTitle} message={t.staff.restrictedBody} />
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
              <Text style={[styles.title, { color: theme.text }]}>{t.staff.title}</Text>
              <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                {t.staff.subtitle}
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
          {!loading && !errorMsg && jobs.length === 0 ? (
            <EmptyState title={t.staff.emptyTitle} message={t.staff.emptyMessage} />
          ) : null}

          {!loading && !errorMsg ? (
            <View style={styles.list}>
              {jobs.map((job) => (
                <Pressable
                  key={job.id}
                  onPress={() => {
                    setSelected(job);
                    setStatus(job.status);
                    setNote('');
                    setSavedBanner('');
                  }}
                  style={({ pressed }) => [
                    styles.card,
                    { backgroundColor: theme.surface, borderColor: theme.border, opacity: pressed ? 0.85 : 1 },
                  ]}>
                  <View style={styles.topRow}>
                    <Text style={[styles.cardTitle, { color: theme.text }]}>{job.title}</Text>
                    <StatusPill status={job.status} />
                  </View>
                  <Text style={[styles.cardDesc, { color: theme.textSecondary }]}>
                    {job.description}
                  </Text>
                  <Text style={[styles.meta, { color: theme.primary }]}>
                    {job.ticket_number} · {t.tickets.flatLabel} {job.flat_number} · {t.tickets.priority[job.priority]}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>
      </ScrollView>

      <Modal visible={selected !== null} animationType="slide" transparent onRequestClose={() => setSelected(null)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.backdrop}>
          <Pressable style={[styles.sheet, { backgroundColor: theme.surface }]} onPress={() => {}}>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <View style={styles.sheetInner}>
                <View style={styles.sheetHeader}>
                  <Text style={[styles.sheetTitle, { color: theme.text }]}>{selected?.title}</Text>
                  <Pressable onPress={() => setSelected(null)} hitSlop={8}>
                    <SymbolView
                      name={{ ios: 'xmark.circle.fill', android: 'close', web: 'close' }}
                      tintColor={theme.textSecondary}
                      size={26}
                    />
                  </Pressable>
                </View>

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

                <TextInput
                  value={note}
                  onChangeText={setNote}
                  placeholder={t.staff.notePlaceholder}
                  placeholderTextColor="#94A3B8"
                  multiline
                  style={[
                    styles.input,
                    { backgroundColor: theme.background, borderColor: theme.border, color: theme.text },
                  ]}
                />

                <PrimaryButton
                  label={saving ? t.common.loading : t.staff.updateStatus}
                  onPress={handleUpdate}
                  disabled={saving}
                />
              </View>
            </ScrollView>
          </Pressable>
        </KeyboardAvoidingView>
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
  card: { borderRadius: Radius.lg, borderWidth: 1, padding: Spacing.three, gap: 8 },
  topRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: Spacing.two },
  cardTitle: { flex: 1, fontSize: FontSize.bodyLarge, fontWeight: '800', lineHeight: 24 },
  cardDesc: { fontSize: FontSize.body, lineHeight: 22 },
  meta: { fontSize: FontSize.small, fontWeight: '700' },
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
  input: {
    minHeight: 96,
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    paddingVertical: 12,
    fontSize: FontSize.body,
    textAlignVertical: 'top',
  },
});
