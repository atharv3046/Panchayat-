import { router, useFocusEffect } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState, ErrorState, LoadingState } from '@/components/ui/state-view';
import { FontSize, MaxContentWidth, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useTheme } from '@/hooks/use-theme';
import { useLanguage } from '@/i18n';
import { listMembers, updateMember } from '@/lib/admin';
import type { UserProfile, UserRole } from '@/types/database';

const ROLES: UserRole[] = ['resident', 'admin', 'security', 'staff'];

export default function AdminMembersScreen() {
  const theme = useTheme();
  const { t } = useLanguage();
  const { profile, isDemoMode } = useAuth();

  const [members, setMembers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [savedBanner, setSavedBanner] = useState('');

  const load = useCallback(async () => {
    if (!profile || profile.role !== 'admin') {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      const rows = await listMembers(profile, isDemoMode);
      setMembers(rows);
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

  const handleUpdate = async (
    member: UserProfile,
    role: UserRole,
    status: 'approved' | 'rejected'
  ) => {
    if (!profile) return;
    setSavedBanner('');
    try {
      await updateMember(member.id, role, status, profile, isDemoMode);
      setSavedBanner(t.admin.savedMsg);
      await load();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.errorMessage);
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

  const pending = members.filter((m) => m.approval_status === 'pending');
  const active = members.filter((m) => m.approval_status !== 'pending');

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
              <Text style={[styles.title, { color: theme.text }]}>{t.admin.manageMembers}</Text>
              <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                {t.admin.manageMembersSub}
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

          {!loading && !errorMsg ? (
            <>
              <Text style={[styles.sectionEyebrow, { color: theme.textSecondary }]}>
                {t.admin.pendingSection.toUpperCase()} ({pending.length})
              </Text>
              {pending.length === 0 ? (
                <EmptyState message={t.admin.noPending} />
              ) : (
                pending.map((m) => (
                  <View
                    key={m.id}
                    style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                    <Text style={[styles.name, { color: theme.text }]}>{m.full_name || m.email}</Text>
                    <Text style={[styles.meta, { color: theme.textSecondary }]}>
                      {m.email} · {t.tickets.flatLabel} {m.flat_number || '-'}
                    </Text>
                    <View style={styles.actionRow}>
                      <Pressable
                        onPress={() => handleUpdate(m, 'resident', 'approved')}
                        style={[styles.btn, { backgroundColor: theme.primary }]}>
                        <Text style={styles.btnPrimaryText}>{t.admin.approveBtn}</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => handleUpdate(m, m.role, 'rejected')}
                        style={[styles.btn, { backgroundColor: theme.dangerSoft }]}>
                        <Text style={[styles.btnDangerText, { color: theme.danger }]}>
                          {t.admin.rejectBtn}
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                ))
              )}

              <Text style={[styles.sectionEyebrow, { color: theme.textSecondary }]}>
                {t.admin.activeSection.toUpperCase()} ({active.length})
              </Text>
              {active.map((m) => (
                <View
                  key={m.id}
                  style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                  <Text style={[styles.name, { color: theme.text }]}>{m.full_name || m.email}</Text>
                  <Text style={[styles.meta, { color: theme.textSecondary }]}>
                    {m.email} · {t.tickets.flatLabel} {m.flat_number || '-'}
                  </Text>
                  <Text style={[styles.label, { color: theme.textSecondary }]}>
                    {t.admin.roleLabel}
                  </Text>
                  <View style={styles.roleRow}>
                    {ROLES.map((r) => {
                      const activeRole = m.role === r;
                      return (
                        <Pressable
                          key={r}
                          onPress={() => handleUpdate(m, r, 'approved')}
                          style={[
                            styles.chip,
                            {
                              backgroundColor: activeRole ? theme.navyCard : theme.background,
                              borderColor: activeRole ? theme.navyCard : theme.border,
                            },
                          ]}>
                          <Text
                            style={[
                              styles.chipText,
                              { color: activeRole ? '#FFFFFF' : theme.text },
                            ]}>
                            {t.roles[r]}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ))}
            </>
          ) : null}
        </View>
      </ScrollView>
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
  sectionEyebrow: { fontSize: 12, fontWeight: '800', letterSpacing: 0.9, marginTop: 4 },
  card: { borderRadius: Radius.lg, borderWidth: 1, padding: Spacing.three, gap: 8 },
  name: { fontSize: FontSize.bodyLarge, fontWeight: '800' },
  meta: { fontSize: FontSize.small, lineHeight: 20 },
  label: { fontSize: FontSize.small, fontWeight: '700', marginTop: 2 },
  actionRow: { flexDirection: 'row', gap: Spacing.two, marginTop: 4 },
  btn: {
    flex: 1,
    minHeight: TouchTarget - 4,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnPrimaryText: { color: '#FFFFFF', fontSize: FontSize.body, fontWeight: '700' },
  btnDangerText: { fontSize: FontSize.body, fontWeight: '700' },
  roleRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 40,
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: Radius.full,
    borderWidth: 1,
    justifyContent: 'center',
  },
  chipText: { fontSize: FontSize.small, fontWeight: '700' },
});
