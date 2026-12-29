import { router, useFocusEffect } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { PrimaryButton } from '@/components/ui/primary-button';
import { ScreenShell } from '@/components/ui/screen-shell';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/state-view';
import { ThemeToggleButton } from '@/components/ui/theme-picker';
import { TicketCard } from '@/components/ui/ticket-card';
import { FontSize, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useTheme } from '@/hooks/use-theme';
import { useLanguage } from '@/i18n';
import { summarizeDramaFilter } from '@/lib/ai';
import { listNotifications } from '@/lib/notifications';
import { listTickets } from '@/lib/tickets';
import type { Ticket } from '@/types/database';

export default function HomeScreen() {
  const theme = useTheme();
  const { language, t } = useLanguage();
  const { profile, society, isDemoMode } = useAuth();

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Drama Filter state
  const [dramaPoints, setDramaPoints] = useState<string[]>([]);
  const [dramaMsgCount, setDramaMsgCount] = useState(0);
  const [dramaLoading, setDramaLoading] = useState(false);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');

  const runDramaFilter = useCallback(
    async (customText?: string) => {
      if (!profile?.society_id || profile.role === 'security' || profile.role === 'staff') {
        return;
      }
      setDramaLoading(true);
      try {
        const res = await summarizeDramaFilter(profile.society_id, language, isDemoMode, customText);
        setDramaPoints(res.points);
        setDramaMsgCount(res.messageCount);
      } catch {
        setDramaPoints([]);
        setDramaMsgCount(0);
      } finally {
        setDramaLoading(false);
      }
    },
    [isDemoMode, language, profile?.role, profile?.society_id]
  );

  const loadHome = useCallback(async () => {
    if (!profile) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      const notifs = await listNotifications(profile, isDemoMode);
      setUnreadCount(notifs.filter((n) => !n.is_read).length);

      if (profile.role !== 'security') {
        const data = await listTickets(profile, isDemoMode);
        setTickets(data);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.errorMessage);
    } finally {
      setLoading(false);
    }
  }, [isDemoMode, profile, t.common.errorMessage]);

  useFocusEffect(
    useCallback(() => {
      loadHome();
      runDramaFilter();
    }, [loadHome, runDramaFilter])
  );

  const recentTickets = tickets.slice(0, 3);

  return (
    <ScreenShell>
      {/* Top society row + Notification Bell */}
      <View style={styles.topRow}>
        <View style={styles.topCopy}>
          <Text style={[styles.societyName, { color: theme.text }]}>
            {society?.name ?? t.common.appName}
          </Text>
          <Text style={[styles.flatMeta, { color: theme.textSecondary }]}>
            {profile?.flat_number ?? ''} · {t.roles[profile?.role ?? 'resident']}
          </Text>
        </View>

        <View style={styles.topActions}>
          <ThemeToggleButton />
          <Pressable
            onPress={() => router.push('/notifications')}
            accessibilityLabel={t.notifications.title}
            style={({ pressed }) => [
              styles.bellBtn,
              { backgroundColor: theme.surface, borderColor: theme.border, opacity: pressed ? 0.8 : 1 },
            ]}>
            <SymbolView
              name={{ ios: 'bell.fill', android: 'notifications', web: 'notifications' }}
              tintColor={theme.text}
              size={22}
            />
            {unreadCount > 0 ? (
              <View style={[styles.badge, { backgroundColor: theme.primary }]}>
                <Text style={styles.badgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
              </View>
            ) : null}
          </Pressable>
        </View>
      </View>

      {profile?.role === 'security' ? (
        <View style={[styles.navyCard, { backgroundColor: theme.navyCard }]}>
          <Text style={[styles.eyebrow, { color: '#FDBA74' }]}>{t.roles.security}</Text>
          <Text style={[styles.navyTitle, { color: theme.navyCardText }]}>
            {t.home.securityTitle}
          </Text>
          <Text style={[styles.navyBody, { color: theme.navyCardMuted }]}>
            {t.home.securityBody}
          </Text>
          <PrimaryButton
            label={t.society.openGateBtn}
            onPress={() => router.push('/gate')}
          />
        </View>
      ) : profile?.role === 'staff' ? (
        <>
          <View style={[styles.navyCard, { backgroundColor: theme.navyCard }]}>
            <Text style={[styles.eyebrow, { color: '#FDBA74' }]}>{t.roles.staff}</Text>
            <Text style={[styles.navyTitle, { color: theme.navyCardText }]}>
              {t.home.staffTitle}
            </Text>
            <Text style={[styles.navyBody, { color: theme.navyCardMuted }]}>
              {t.home.staffBody}
            </Text>
            <PrimaryButton
              label={t.staff.title}
              onPress={() => router.push('/staff')}
            />
          </View>
          {loading ? <LoadingState /> : null}
          {!loading && errorMsg ? <ErrorState message={errorMsg} onRetry={loadHome} /> : null}
          {!loading && !errorMsg && recentTickets.length > 0
            ? recentTickets.map((item) => (
                <TicketCard
                  key={item.id}
                  ticket={item}
                  onPress={() => router.push({ pathname: '/tickets/[id]', params: { id: item.id } })}
                />
              ))
            : null}
        </>
      ) : (
        <>
          {profile?.role === 'admin' ? (
            <PrimaryButton
              label={t.admin.dashboardTitle}
              variant="navy"
              onPress={() => router.push('/admin')}
            />
          ) : null}

          {/* Dark Navy Drama Filter Card matching screenshot */}
          <View style={[styles.navyCard, { backgroundColor: theme.navyCard }]}>
            <View style={styles.dramaTop}>
              <View style={styles.dramaHeadCopy}>
                <Text style={[styles.eyebrow, { color: '#FDBA74' }]}>
                  {t.home.dramaEyebrow}
                </Text>
                <Text style={[styles.navyTitle, { color: theme.navyCardText }]}>
                  {t.home.dramaTitle}
                </Text>
              </View>
              <Pressable
                onPress={() => runDramaFilter()}
                disabled={dramaLoading}
                style={({ pressed }) => [
                  styles.refreshPill,
                  { backgroundColor: theme.primary, opacity: pressed || dramaLoading ? 0.75 : 1 },
                ]}>
                {dramaLoading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.refreshPillText}>{t.home.refresh}</Text>
                )}
              </Pressable>
            </View>

            {dramaPoints.length === 0 ? (
              <View style={styles.dramaPointRow}>
                <Text style={[styles.pointNum, { color: theme.primary }]}>1</Text>
                <Text style={[styles.pointText, { color: theme.navyCardText }]}>
                  {t.home.dramaEmpty}
                </Text>
              </View>
            ) : (
              <View style={styles.pointsList}>
                {dramaPoints.slice(0, 3).map((pt, idx) => (
                  <View key={`${idx}-${pt.slice(0, 8)}`} style={styles.dramaPointRow}>
                    <Text style={[styles.pointNum, { color: theme.primary }]}>{idx + 1}</Text>
                    <Text style={[styles.pointText, { color: theme.navyCardText }]}>{pt}</Text>
                  </View>
                ))}
              </View>
            )}

            <View style={styles.dramaFooterRow}>
              <Text style={[styles.dramaFooter, { color: theme.navyCardMuted }]}>
                {t.home.dramaSummarisedFrom} {dramaMsgCount} {t.home.dramaMessagesSuffix}
              </Text>
              {profile?.role === 'admin' ? (
                <Pressable onPress={() => setPasteOpen(true)} hitSlop={8}>
                  <Text style={styles.pasteLink}>{t.home.dramaPasteBtn}</Text>
                </Pressable>
              ) : null}
            </View>
          </View>

          {/* Quick Actions 2x2 Grid matching screenshot */}
          <Text style={[styles.sectionEyebrow, { color: theme.textSecondary }]}>
            {t.home.quickActions}
          </Text>
          <View style={styles.grid}>
            <Pressable
              onPress={() => router.push('/(tabs)/ai-chat')}
              style={({ pressed }) => [
                styles.actionCard,
                { backgroundColor: theme.surface, borderColor: theme.border, opacity: pressed ? 0.85 : 1 },
              ]}>
              <View style={[styles.actionIconBox, { backgroundColor: theme.primarySoft }]}>
                <SymbolView
                  name={{ ios: 'exclamationmark.circle', android: 'error_outline', web: 'error_outline' }}
                  tintColor={theme.primary}
                  size={22}
                />
              </View>
              <Text style={[styles.actionLabel, { color: theme.text }]}>
                {t.home.actionComplaint}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => router.push('/(tabs)/ai-chat')}
              style={({ pressed }) => [
                styles.actionCard,
                { backgroundColor: theme.surface, borderColor: theme.border, opacity: pressed ? 0.85 : 1 },
              ]}>
              <View style={[styles.actionIconBox, { backgroundColor: theme.backgroundElement }]}>
                <SymbolView
                  name={{ ios: 'book', android: 'gavel', web: 'gavel' }}
                  tintColor={theme.text}
                  size={22}
                />
              </View>
              <Text style={[styles.actionLabel, { color: theme.text }]}>
                {t.home.actionRuleBot}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => router.push('/(tabs)/society')}
              style={({ pressed }) => [
                styles.actionCard,
                { backgroundColor: theme.surface, borderColor: theme.border, opacity: pressed ? 0.85 : 1 },
              ]}>
              <View style={[styles.actionIconBox, { backgroundColor: theme.successSoft }]}>
                <SymbolView
                  name={{ ios: 'qrcode', android: 'qr_code_2', web: 'qr_code_2' }}
                  tintColor={theme.success}
                  size={22}
                />
              </View>
              <Text style={[styles.actionLabel, { color: theme.text }]}>
                {t.home.actionVisitors}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => router.push('/(tabs)/society')}
              style={({ pressed }) => [
                styles.actionCard,
                { backgroundColor: theme.surface, borderColor: theme.border, opacity: pressed ? 0.85 : 1 },
              ]}>
              <View style={[styles.actionIconBox, { backgroundColor: theme.warningSoft }]}>
                <SymbolView
                  name={{ ios: 'chart.bar', android: 'how_to_vote', web: 'how_to_vote' }}
                  tintColor={theme.warning}
                  size={22}
                />
              </View>
              <Text style={[styles.actionLabel, { color: theme.text }]}>
                {t.home.actionPolls}
              </Text>
            </Pressable>
          </View>

          {/* My Tickets section matching screenshot */}
          <Pressable
            onPress={() => router.push('/tickets')}
            style={styles.ticketsHeader}
            hitSlop={8}>
            <Text style={[styles.sectionEyebrow, { color: theme.textSecondary }]}>
              {t.home.myTickets}
            </Text>
            <Text style={[styles.countText, { color: theme.primary }]}>
              {tickets.length} {t.tickets.totalLabel} · {t.home.viewAll}
            </Text>
          </Pressable>

          {loading ? <LoadingState /> : null}
          {!loading && errorMsg ? <ErrorState message={errorMsg} onRetry={loadHome} /> : null}
          {!loading && !errorMsg && recentTickets.length === 0 ? (
            <EmptyState
              message={t.home.recentEmpty}
              actionLabel={t.tickets.newTicket}
              onAction={() => router.push('/tickets')}
            />
          ) : null}
          {!loading && !errorMsg && recentTickets.length > 0 ? (
            <View style={styles.ticketsList}>
              {recentTickets.map((item) => (
                <TicketCard
                  key={item.id}
                  ticket={item}
                  onPress={() => router.push({ pathname: '/tickets/[id]', params: { id: item.id } })}
                />
              ))}
            </View>
          ) : null}
        </>
      )}

      {/* Admin Paste Modal for Drama Filter */}
      <Modal visible={pasteOpen} animationType="slide" transparent onRequestClose={() => setPasteOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setPasteOpen(false)}>
          <Pressable style={[styles.sheet, { backgroundColor: theme.surface }]} onPress={() => {}}>
            <Text style={[styles.sheetTitle, { color: theme.text }]}>{t.home.dramaPasteBtn}</Text>
            <TextInput
              value={pasteText}
              onChangeText={setPasteText}
              placeholder={t.home.dramaPastePlaceholder}
              placeholderTextColor="#94A3B8"
              multiline
              style={[
                styles.pasteInput,
                { backgroundColor: theme.background, borderColor: theme.border, color: theme.text },
              ]}
            />
            <PrimaryButton
              label={t.home.dramaSummariseBtn}
              onPress={async () => {
                setPasteOpen(false);
                await runDramaFilter(pasteText);
              }}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  topCopy: { gap: 2, flex: 1 },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  societyName: { fontSize: FontSize.heading, fontWeight: '800' },
  flatMeta: { fontSize: FontSize.small, fontWeight: '600' },
  bellBtn: {
    width: TouchTarget - 2,
    height: TouchTarget - 2,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  navyCard: { borderRadius: Radius.xl, padding: Spacing.three + 4, gap: Spacing.three },
  dramaTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: Spacing.two },
  dramaHeadCopy: { flex: 1, gap: 4 },
  eyebrow: { fontSize: 12, fontWeight: '800', letterSpacing: 1 },
  navyTitle: { fontSize: 24, fontWeight: '800', letterSpacing: -0.3 },
  navyBody: { fontSize: FontSize.body, lineHeight: 24 },
  refreshPill: { minWidth: 88, minHeight: 40, paddingHorizontal: 16, borderRadius: Radius.full, alignItems: 'center', justifyContent: 'center' },
  refreshPillText: { color: '#FFFFFF', fontSize: FontSize.small, fontWeight: '700' },
  pointsList: { gap: 10 },
  dramaPointRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  pointNum: { fontSize: 18, fontWeight: '800' },
  pointText: { flex: 1, fontSize: FontSize.body, fontWeight: '700', lineHeight: 23 },
  dramaFooterRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  dramaFooter: { fontSize: FontSize.small },
  pasteLink: { color: '#FDBA74', fontSize: FontSize.small, fontWeight: '800' },
  sectionEyebrow: { fontSize: 13, fontWeight: '700', letterSpacing: 1, marginTop: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two + 4 },
  actionCard: {
    width: '47.5%',
    flexGrow: 1,
    minHeight: 132,
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.three,
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  actionIconBox: { width: 44, height: 44, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
  actionLabel: { fontSize: FontSize.bodyLarge, fontWeight: '700' },
  ticketsHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two, flexWrap: 'wrap' },
  countText: { fontSize: FontSize.small, fontWeight: '700' },
  ticketsList: { gap: Spacing.two + 2 },
  backdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.5)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: Radius.xl, borderTopRightRadius: Radius.xl, padding: Spacing.three + 4, gap: Spacing.three },
  sheetTitle: { fontSize: FontSize.heading, fontWeight: '800' },
  pasteInput: {
    minHeight: 120,
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.three,
    fontSize: FontSize.body,
    textAlignVertical: 'top',
  },
});
