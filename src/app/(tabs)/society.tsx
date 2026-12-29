import { router, useFocusEffect } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useMemo, useState } from 'react';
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

import { PassQr } from '@/components/ui/pass-qr';
import { PrimaryButton } from '@/components/ui/primary-button';
import { ScreenShell } from '@/components/ui/screen-shell';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/state-view';
import { FontSize, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useTheme } from '@/hooks/use-theme';
import { useLanguage } from '@/i18n';
import {
  castVote,
  listPollsWithResults,
  listTransactions,
  listVisitors,
  preApproveVisitor,
  summarizeTransactions,
  updateVisitorStatus,
  type PollWithResults,
} from '@/lib/society';
import type { Transaction, Visitor } from '@/types/database';

function formatINR(amount: number) {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export default function SocietyScreen() {
  const theme = useTheme();
  const { t } = useLanguage();
  const { profile, isDemoMode } = useAuth();

  const [tab, setTab] = useState<'polls' | 'accounts' | 'visitors'>('polls');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [polls, setPolls] = useState<PollWithResults[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [monthFilter, setMonthFilter] = useState('all');
  const [visitors, setVisitors] = useState<Visitor[]>([]);

  // Pre-approve modal state
  const [addOpen, setAddOpen] = useState(false);
  const [vName, setVName] = useState('');
  const [vPhone, setVPhone] = useState('');
  const [vPurpose, setVPurpose] = useState('');
  const [vErr, setVErr] = useState('');
  const [saving, setSaving] = useState(false);
  const [activePass, setActivePass] = useState<Visitor | null>(null);

  const load = useCallback(async () => {
    if (!profile?.society_id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      if (profile.role === 'security') {
        const vRows = await listVisitors(profile, isDemoMode);
        setVisitors(vRows);
        return;
      }
      const [pRows, txRows, vRows] = await Promise.all([
        listPollsWithResults(profile, isDemoMode),
        listTransactions(profile.society_id, isDemoMode),
        listVisitors(profile, isDemoMode),
      ]);
      setPolls(pRows);
      setTransactions(txRows);
      setVisitors(vRows);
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

  const months = useMemo(() => {
    const unique = Array.from(new Set(transactions.map((tx) => tx.occurred_on.slice(0, 7))));
    return ['all', ...unique.sort().reverse()];
  }, [transactions]);

  const filteredTx = useMemo(
    () =>
      monthFilter === 'all'
        ? transactions
        : transactions.filter((tx) => tx.occurred_on.startsWith(monthFilter)),
    [monthFilter, transactions]
  );

  const totals = useMemo(() => summarizeTransactions(filteredTx), [filteredTx]);
  const expenseRatio = totals.income > 0 ? Math.min(1, totals.expense / totals.income) : 0;

  const handleVote = async (pollId: string, optionIdx: number) => {
    if (!profile) return;
    setErrorMsg('');
    try {
      await castVote(pollId, optionIdx, profile, isDemoMode);
      await load();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.errorMessage);
    }
  };

  const handleCreateVisitor = async () => {
    if (!profile) return;
    if (!vName.trim()) {
      setVErr(t.society.visitorErrName);
      return;
    }
    setSaving(true);
    setVErr('');
    try {
      const created = await preApproveVisitor(vName, vPhone, vPurpose, profile, isDemoMode);
      setAddOpen(false);
      setVName('');
      setVPhone('');
      setVPurpose('');
      setActivePass(created);
      await load();
    } catch (err) {
      setVErr(err instanceof Error ? err.message : t.common.errorMessage);
    } finally {
      setSaving(false);
    }
  };

  if (profile?.role === 'security') {
    return (
      <ScreenShell>
        <Text style={[styles.title, { color: theme.text }]}>{t.society.title}</Text>
        <View style={[styles.navyCard, { backgroundColor: theme.navyCard }]}>
          <Text style={[styles.navyTitle, { color: theme.navyCardText }]}>
            {t.gate.title}
          </Text>
          <Text style={[styles.navyBody, { color: theme.navyCardMuted }]}>
            {t.society.securityNotice}
          </Text>
          <PrimaryButton
            label={t.society.openGateBtn}
            onPress={() => router.push('/gate')}
          />
        </View>
      </ScreenShell>
    );
  }

  return (
    <ScreenShell>
      <Text style={[styles.title, { color: theme.text }]}>{t.society.title}</Text>

      {/* Segmented pill tabs matching screenshot */}
      <View style={[styles.segmentWrap, { backgroundColor: theme.backgroundElement }]}>
        {(
          [
            { id: 'polls', label: t.society.pollsTab },
            { id: 'accounts', label: t.society.accountsTab },
            { id: 'visitors', label: t.society.visitorsTab },
          ] as const
        ).map((item) => {
          const active = tab === item.id;
          return (
            <Pressable
              key={item.id}
              onPress={() => setTab(item.id)}
              style={[
                styles.segmentBtn,
                active && [styles.segmentActive, { backgroundColor: theme.surface }],
              ]}>
              <Text
                style={[
                  styles.segmentText,
                  { color: active ? theme.text : theme.textSecondary },
                ]}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {loading ? <LoadingState /> : null}
      {!loading && errorMsg ? <ErrorState message={errorMsg} onRetry={load} /> : null}

      {/* POLLS TAB */}
      {!loading && !errorMsg && tab === 'polls' ? (
        polls.length === 0 ? (
          <EmptyState title={t.society.noPolls} message={t.society.noPollsBody} />
        ) : (
          <View style={styles.list}>
            {polls.map((poll) => (
              <View
                key={poll.id}
                style={[
                  styles.card,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}>
                <Text style={[styles.pollQuestion, { color: theme.text }]}>{poll.title}</Text>
                <View style={styles.pollOptions}>
                  {poll.options.map((opt, idx) => {
                    const count = poll.counts[idx] ?? 0;
                    const pct = poll.totalVotes > 0 ? Math.round((count / poll.totalVotes) * 100) : 0;
                    const selected = poll.myFlatVote === idx;
                    const hasVoted = poll.myFlatVote !== null;

                    return (
                      <Pressable
                        key={`${poll.id}-${idx}`}
                        disabled={hasVoted}
                        onPress={() => handleVote(poll.id, idx)}
                        style={[
                          styles.optionBox,
                          {
                            borderColor: selected ? theme.primary : theme.border,
                            borderWidth: selected ? 2 : 1,
                            backgroundColor: theme.background,
                          },
                        ]}>
                        <View
                          style={[
                            styles.fillBar,
                            {
                              width: `${pct}%`,
                              backgroundColor: selected ? theme.primarySoft : theme.backgroundElement,
                            },
                          ]}
                        />
                        <View style={styles.optionTextRow}>
                          <Text style={[styles.optionLabel, { color: theme.text }]}>{opt}</Text>
                          <Text
                            style={[
                              styles.optionPct,
                              { color: selected ? theme.primary : theme.textSecondary },
                            ]}>
                            {pct}%
                          </Text>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>

                <View style={styles.pollFooter}>
                  <Text style={[styles.meta, { color: theme.textSecondary }]}>
                    {poll.totalVotes} {t.society.votesLabel} · {t.society.closesLabel}{' '}
                    {new Date(poll.closes_at).toLocaleDateString()}
                  </Text>
                  {poll.myFlatVote !== null ? (
                    <Text style={[styles.votedTag, { color: theme.primary }]}>
                      {t.society.votedBadge}
                    </Text>
                  ) : null}
                </View>
              </View>
            ))}
          </View>
        )
      ) : null}

      {/* ACCOUNTS TAB */}
      {!loading && !errorMsg && tab === 'accounts' ? (
        <>
          <View style={[styles.navyCard, { backgroundColor: theme.navyCard }]}>
            <Text style={styles.balanceEyebrow}>{t.society.currentBalance}</Text>
            <Text style={styles.balanceValue}>{formatINR(totals.balance)}</Text>

            <View style={styles.barGroup}>
              <View style={styles.barLabelRow}>
                <Text style={styles.barLabel}>{t.society.incomeLabel}</Text>
                <Text style={styles.barValue}>{formatINR(totals.income)}</Text>
              </View>
              <View style={styles.barTrack}>
                <View style={[styles.barFill, { width: '100%', backgroundColor: '#22C55E' }]} />
              </View>
            </View>

            <View style={styles.barGroup}>
              <View style={styles.barLabelRow}>
                <Text style={styles.barLabel}>{t.society.expenseLabel}</Text>
                <Text style={styles.barValue}>{formatINR(totals.expense)}</Text>
              </View>
              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.barFill,
                    { width: `${Math.round(expenseRatio * 100)}%`, backgroundColor: theme.primary },
                  ]}
                />
              </View>
            </View>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            {months.map((m) => {
              const active = monthFilter === m;
              return (
                <Pressable
                  key={m}
                  onPress={() => setMonthFilter(m)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? theme.navyCard : theme.surface,
                      borderColor: active ? theme.navyCard : theme.border,
                    },
                  ]}>
                  <Text style={[styles.chipText, { color: active ? '#FFFFFF' : theme.text }]}>
                    {m === 'all' ? t.society.allMonths : m}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <Text style={[styles.sectionEyebrow, { color: theme.textSecondary }]}>
            {t.society.recentTransactions}
          </Text>

          {filteredTx.length === 0 ? (
            <EmptyState message={t.society.noTransactions} />
          ) : (
            <View style={styles.list}>
              {filteredTx.map((tx) => {
                const isIncome = tx.type === 'income';
                return (
                  <View
                    key={tx.id}
                    style={[
                      styles.txCard,
                      { backgroundColor: theme.surface, borderColor: theme.border },
                    ]}>
                    <View
                      style={[
                        styles.txIconBox,
                        { backgroundColor: isIncome ? theme.successSoft : theme.primarySoft },
                      ]}>
                      <SymbolView
                        name={{
                          ios: isIncome ? 'arrow.down' : 'arrow.up',
                          android: isIncome ? 'arrow_downward' : 'arrow_upward',
                          web: isIncome ? 'arrow_downward' : 'arrow_upward',
                        }}
                        tintColor={isIncome ? theme.success : theme.primary}
                        size={20}
                      />
                    </View>
                    <View style={styles.txCopy}>
                      <Text style={[styles.txTitle, { color: theme.text }]}>{tx.description}</Text>
                      <Text style={[styles.meta, { color: theme.textSecondary }]}>
                        {tx.category} · {tx.occurred_on}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.txAmount,
                        { color: isIncome ? theme.success : theme.text },
                      ]}>
                      {isIncome ? '+' : '-'}
                      {formatINR(tx.amount)}
                    </Text>
                  </View>
                );
              })}
            </View>
          )}
        </>
      ) : null}

      {/* VISITORS TAB */}
      {!loading && !errorMsg && tab === 'visitors' ? (
        <>
          <PrimaryButton
            label={t.society.preApproveBtn}
            onPress={() => {
              setVErr('');
              setAddOpen(true);
            }}
          />

          {visitors.length === 0 ? (
            <EmptyState title={t.society.noVisitors} message={t.society.noVisitorsBody} />
          ) : (
            <View style={styles.list}>
              {visitors.map((v) => (
                <Pressable
                  key={v.id}
                  onPress={() => setActivePass(v)}
                  style={[
                    styles.card,
                    { backgroundColor: theme.surface, borderColor: theme.border },
                  ]}>
                  <View style={styles.pollFooter}>
                    <Text style={[styles.txTitle, { color: theme.text }]}>{v.visitor_name}</Text>
                    <View
                      style={[
                        styles.statusBadge,
                        {
                          backgroundColor:
                            v.status === 'waiting_approval'
                              ? theme.warningSoft
                              : v.status === 'entered'
                                ? theme.successSoft
                                : v.status === 'denied'
                                  ? theme.dangerSoft
                                  : theme.primarySoft,
                        },
                      ]}>
                      <Text
                        style={[
                          styles.statusText,
                          {
                            color:
                              v.status === 'waiting_approval'
                                ? theme.warning
                                : v.status === 'entered'
                                  ? theme.success
                                  : v.status === 'denied'
                                    ? theme.danger
                                    : theme.primary,
                          },
                        ]}>
                        {t.society.visitorStatus[v.status]}
                      </Text>
                    </View>
                  </View>

                  <Text style={[styles.meta, { color: theme.textSecondary }]}>
                    {v.purpose} · {t.tickets.flatLabel} {v.flat_number} · #{v.pass_code}
                  </Text>

                  {v.status === 'waiting_approval' ? (
                    <View style={styles.walkInActions}>
                      <Pressable
                        onPress={async () => {
                          if (!profile) return;
                          await updateVisitorStatus(v.id, 'expected', profile, isDemoMode);
                          await load();
                        }}
                        style={[styles.walkBtn, { backgroundColor: theme.primary }]}>
                        <Text style={styles.walkBtnPrimaryText}>{t.society.approveWalkIn}</Text>
                      </Pressable>
                      <Pressable
                        onPress={async () => {
                          if (!profile) return;
                          await updateVisitorStatus(v.id, 'denied', profile, isDemoMode);
                          await load();
                        }}
                        style={[styles.walkBtn, { backgroundColor: theme.dangerSoft }]}>
                        <Text style={[styles.walkBtnDangerText, { color: theme.danger }]}>
                          {t.society.denyWalkIn}
                        </Text>
                      </Pressable>
                    </View>
                  ) : null}
                </Pressable>
              ))}
            </View>
          )}
        </>
      ) : null}

      {/* Pre-approve Visitor Modal */}
      <Modal visible={addOpen} animationType="slide" transparent onRequestClose={() => setAddOpen(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.backdrop}>
          <Pressable style={[styles.sheet, { backgroundColor: theme.surface }]} onPress={() => {}}>
            <View style={styles.sheetInner}>
              <View style={styles.pollFooter}>
                <Text style={[styles.sheetTitle, { color: theme.text }]}>
                  {t.society.preApproveBtn}
                </Text>
                <Pressable onPress={() => setAddOpen(false)} hitSlop={8}>
                  <SymbolView
                    name={{ ios: 'xmark.circle.fill', android: 'close', web: 'close' }}
                    tintColor={theme.textSecondary}
                    size={26}
                  />
                </Pressable>
              </View>

              <TextInput
                value={vName}
                onChangeText={setVName}
                placeholder={t.society.visitorNamePlaceholder}
                placeholderTextColor="#94A3B8"
                style={[styles.input, { backgroundColor: theme.background, borderColor: theme.border, color: theme.text }]}
              />
              <TextInput
                value={vPhone}
                onChangeText={setVPhone}
                placeholder={t.society.visitorPhonePlaceholder}
                placeholderTextColor="#94A3B8"
                keyboardType="phone-pad"
                style={[styles.input, { backgroundColor: theme.background, borderColor: theme.border, color: theme.text }]}
              />
              <TextInput
                value={vPurpose}
                onChangeText={setVPurpose}
                placeholder={t.society.visitorPurposePlaceholder}
                placeholderTextColor="#94A3B8"
                style={[styles.input, { backgroundColor: theme.background, borderColor: theme.border, color: theme.text }]}
              />

              {vErr ? <Text style={[styles.errText, { color: theme.danger }]}>{vErr}</Text> : null}

              <PrimaryButton
                label={saving ? t.common.loading : t.society.createPassBtn}
                onPress={handleCreateVisitor}
                disabled={saving}
              />
            </View>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>

      {/* QR & Number Code Pass Modal */}
      <Modal visible={activePass !== null} animationType="fade" transparent onRequestClose={() => setActivePass(null)}>
        <Pressable style={styles.centerBackdrop} onPress={() => setActivePass(null)}>
          <Pressable style={[styles.passModal, { backgroundColor: theme.surface }]} onPress={() => {}}>
            {activePass ? (
              <>
                <Text style={[styles.passEyebrow, { color: theme.textSecondary }]}>
                  {t.society.passCodeLabel}
                </Text>
                <Text style={[styles.passCode, { color: theme.text }]}>
                  {activePass.pass_code}
                </Text>
                <PassQr code={activePass.pass_code} />
                <Text style={[styles.txTitle, { color: theme.text, textAlign: 'center' }]}>
                  {activePass.visitor_name}
                </Text>
                <Text style={[styles.meta, { color: theme.textSecondary, textAlign: 'center' }]}>
                  {activePass.purpose} · {t.tickets.flatLabel} {activePass.flat_number}
                </Text>
                <PrimaryButton label={t.tickets.cancel} variant="outline" onPress={() => setActivePass(null)} />
              </>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 30, fontWeight: '800', letterSpacing: -0.4 },
  segmentWrap: { flexDirection: 'row', padding: 4, borderRadius: Radius.md },
  segmentBtn: {
    flex: 1,
    minHeight: TouchTarget - 6,
    borderRadius: Radius.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentActive: {
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  segmentText: { fontSize: FontSize.body, fontWeight: '700' },
  list: { gap: Spacing.two + 4 },
  card: { borderRadius: Radius.xl, borderWidth: 1, padding: Spacing.three, gap: Spacing.two + 2 },
  pollQuestion: { fontSize: FontSize.bodyLarge, fontWeight: '800', lineHeight: 25 },
  pollOptions: { gap: 10 },
  optionBox: {
    minHeight: 50,
    borderRadius: Radius.md,
    overflow: 'hidden',
    justifyContent: 'center',
    position: 'relative',
  },
  fillBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
  },
  optionTextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: Spacing.two,
  },
  optionLabel: { flex: 1, fontSize: FontSize.body, fontWeight: '700' },
  optionPct: { fontSize: FontSize.body, fontWeight: '800' },
  pollFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  meta: { fontSize: FontSize.small, fontWeight: '600', lineHeight: 20 },
  votedTag: { fontSize: FontSize.small, fontWeight: '800' },
  navyCard: { borderRadius: Radius.xl, padding: Spacing.three + 4, gap: Spacing.two + 4 },
  navyTitle: { fontSize: FontSize.heading, fontWeight: '800' },
  navyBody: { fontSize: FontSize.body, lineHeight: 24 },
  balanceEyebrow: { color: '#CBD5E1', fontSize: 12, fontWeight: '800', letterSpacing: 1 },
  balanceValue: { color: '#FFFFFF', fontSize: 38, fontWeight: '800', letterSpacing: -0.6 },
  barGroup: { gap: 6 },
  barLabelRow: { flexDirection: 'row', justifyContent: 'space-between' },
  barLabel: { color: '#E2E8F0', fontSize: FontSize.body, fontWeight: '600' },
  barValue: { color: '#FFFFFF', fontSize: FontSize.body, fontWeight: '800' },
  barTrack: { height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.14)', overflow: 'hidden' },
  barFill: { height: 10, borderRadius: 5 },
  chipRow: { gap: Spacing.two },
  chip: {
    minHeight: 40,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.full,
    borderWidth: 1,
    justifyContent: 'center',
  },
  chipText: { fontSize: FontSize.small, fontWeight: '700' },
  sectionEyebrow: { fontSize: 12, fontWeight: '800', letterSpacing: 0.9 },
  txCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + 4,
  },
  txIconBox: { width: 42, height: 42, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
  txCopy: { flex: 1, gap: 2 },
  txTitle: { fontSize: FontSize.bodyLarge, fontWeight: '700', lineHeight: 23 },
  txAmount: { fontSize: FontSize.bodyLarge, fontWeight: '800' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.full },
  statusText: { fontSize: 12, fontWeight: '800' },
  walkInActions: { flexDirection: 'row', gap: Spacing.two, marginTop: 4 },
  walkBtn: {
    flex: 1,
    minHeight: TouchTarget - 6,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  walkBtnPrimaryText: { color: '#FFFFFF', fontSize: FontSize.small, fontWeight: '700' },
  walkBtnDangerText: { fontSize: FontSize.small, fontWeight: '700' },
  backdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.5)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: Radius.xl, borderTopRightRadius: Radius.xl, padding: Spacing.three + 4 },
  sheetInner: { gap: Spacing.two + 4 },
  sheetTitle: { fontSize: FontSize.heading, fontWeight: '800' },
  input: {
    minHeight: TouchTarget,
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    fontSize: FontSize.body,
  },
  errText: { fontSize: FontSize.small, fontWeight: '700' },
  centerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.55)',
    justifyContent: 'center',
    padding: Spacing.four,
  },
  passModal: { borderRadius: Radius.xl, padding: Spacing.four, gap: Spacing.two + 4 },
  passEyebrow: { fontSize: 12, fontWeight: '800', letterSpacing: 1, textAlign: 'center' },
  passCode: { fontSize: 34, fontWeight: '800', letterSpacing: 6, textAlign: 'center' },
});
