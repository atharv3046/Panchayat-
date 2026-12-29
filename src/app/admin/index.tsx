import { router, useFocusEffect } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState, ErrorState, LoadingState } from '@/components/ui/state-view';
import { FontSize, MaxContentWidth, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useTheme } from '@/hooks/use-theme';
import { useLanguage } from '@/i18n';
import { listTickets } from '@/lib/tickets';
import type { Ticket } from '@/types/database';

export default function AdminDashboardScreen() {
  const theme = useTheme();
  const { t } = useLanguage();
  const { profile, isDemoMode } = useAuth();

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const load = useCallback(async () => {
    if (!profile || profile.role !== 'admin') {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      const data = await listTickets(profile, isDemoMode);
      setTickets(data);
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

  const stats = useMemo(() => {
    const now = Date.now();
    const open = tickets.filter((tk) => tk.status !== 'resolved').length;
    const overdue = tickets.filter(
      (tk) => tk.status !== 'resolved' && tk.due_at && new Date(tk.due_at).getTime() < now
    ).length;
    const resolved = tickets.filter((tk) => tk.status === 'resolved').length;
    return { open, overdue, resolved };
  }, [tickets]);

  if (profile?.role !== 'admin') {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
        <View style={styles.pad}>
          <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
            <SymbolView
              name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
              tintColor={theme.text}
              size={22}
            />
            <Text style={[styles.backText, { color: theme.text }]}>{t.common.back}</Text>
          </Pressable>
          <EmptyState title={t.admin.restrictedTitle} message={t.admin.restrictedBody} />
        </View>
      </SafeAreaView>
    );
  }

  const menuCards = [
    {
      title: t.admin.manageTickets,
      sub: t.admin.manageTicketsSub,
      icon: 'assignment_ind' as const,
      ios: 'wrench.and.screwdriver.fill' as const,
      route: '/admin/tickets' as const,
    },
    {
      title: t.admin.manageMembers,
      sub: t.admin.manageMembersSub,
      icon: 'manage_accounts' as const,
      ios: 'person.2.fill' as const,
      route: '/admin/members' as const,
    },
    {
      title: t.admin.manageContent,
      sub: t.admin.manageContentSub,
      icon: 'campaign' as const,
      ios: 'megaphone.fill' as const,
      route: '/admin/content' as const,
    },
  ];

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
              <Text style={[styles.title, { color: theme.text }]}>{t.admin.dashboardTitle}</Text>
              <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                {t.admin.dashboardSub}
              </Text>
            </View>
          </View>

          {loading ? <LoadingState /> : null}
          {!loading && errorMsg ? <ErrorState message={errorMsg} onRetry={load} /> : null}

          {!loading && !errorMsg ? (
            <>
              {/* Dark Navy KPI Card */}
              <View style={[styles.navyCard, { backgroundColor: theme.navyCard }]}>
                <View style={styles.kpiRow}>
                  <View style={[styles.kpiBox, { backgroundColor: theme.navyCardSurface }]}>
                    <Text style={[styles.kpiValue, { color: '#FDBA74' }]}>{stats.open}</Text>
                    <Text style={styles.kpiLabel}>{t.admin.openCard}</Text>
                  </View>
                  <View style={[styles.kpiBox, { backgroundColor: theme.navyCardSurface }]}>
                    <Text style={[styles.kpiValue, { color: '#FCA5A5' }]}>{stats.overdue}</Text>
                    <Text style={styles.kpiLabel}>{t.admin.overdueCard}</Text>
                  </View>
                  <View style={[styles.kpiBox, { backgroundColor: theme.navyCardSurface }]}>
                    <Text style={[styles.kpiValue, { color: '#86EFAC' }]}>{stats.resolved}</Text>
                    <Text style={styles.kpiLabel}>{t.admin.resolvedCard}</Text>
                  </View>
                </View>
              </View>

              {/* Admin Action Cards */}
              <View style={styles.list}>
                {menuCards.map((card) => (
                  <Pressable
                    key={card.route}
                    onPress={() => router.push(card.route)}
                    style={({ pressed }) => [
                      styles.card,
                      {
                        backgroundColor: theme.surface,
                        borderColor: theme.border,
                        opacity: pressed ? 0.82 : 1,
                      },
                    ]}>
                    <View style={[styles.cardIcon, { backgroundColor: theme.primarySoft }]}>
                      <SymbolView
                        name={{ ios: card.ios, android: card.icon, web: card.icon }}
                        tintColor={theme.primary}
                        size={24}
                      />
                    </View>
                    <View style={styles.cardCopy}>
                      <Text style={[styles.cardTitle, { color: theme.text }]}>{card.title}</Text>
                      <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
                        {card.sub}
                      </Text>
                    </View>
                    <SymbolView
                      name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
                      tintColor={theme.textSecondary}
                      size={20}
                    />
                  </Pressable>
                ))}
              </View>
            </>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  pad: { padding: Spacing.three, gap: Spacing.three },
  scroll: { padding: Spacing.three, paddingBottom: Spacing.six, alignItems: 'center' },
  inner: { width: '100%', maxWidth: MaxContentWidth, gap: Spacing.three },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two + 4 },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: TouchTarget },
  backText: { fontSize: FontSize.bodyLarge, fontWeight: '700' },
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
  navyCard: { borderRadius: Radius.xl, padding: Spacing.three },
  kpiRow: { flexDirection: 'row', gap: Spacing.two },
  kpiBox: {
    flex: 1,
    borderRadius: Radius.lg,
    paddingVertical: Spacing.three,
    alignItems: 'center',
    gap: 4,
  },
  kpiValue: { fontSize: 28, fontWeight: '800' },
  kpiLabel: { color: '#E2E8F0', fontSize: FontSize.small, fontWeight: '700', textAlign: 'center' },
  list: { gap: Spacing.two + 4 },
  card: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  cardIcon: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardCopy: { flex: 1, gap: 2 },
  cardTitle: { fontSize: FontSize.bodyLarge, fontWeight: '800' },
  cardSub: { fontSize: FontSize.small, lineHeight: 20 },
});
