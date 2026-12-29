import { router, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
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
import { addTicketComment, getTicketDetail, reopenTicket } from '@/lib/tickets';
import {
  TICKET_STATUSES,
  type Ticket,
  type TicketComment,
  type TicketHistoryEntry,
} from '@/types/database';

function formatShortDate(iso: string) {
  try {
    return new Date(iso).toLocaleString(undefined, {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export default function TicketDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const { t } = useLanguage();
  const { profile, isDemoMode } = useAuth();

  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [comments, setComments] = useState<TicketComment[]>([]);
  const [history, setHistory] = useState<TicketHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [commentText, setCommentText] = useState('');
  const [sending, setSending] = useState(false);
  const [reopening, setReopening] = useState(false);
  const [bannerMsg, setBannerMsg] = useState('');

  const load = useCallback(async () => {
    if (!profile || !id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      const bundle = await getTicketDetail(id, profile, isDemoMode);
      if (!bundle) {
        setTicket(null);
        setComments([]);
        setHistory([]);
      } else {
        setTicket(bundle.ticket);
        setComments(bundle.comments);
        setHistory(bundle.history);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.errorMessage);
    } finally {
      setLoading(false);
    }
  }, [id, isDemoMode, profile, t.common.errorMessage]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSendComment = async () => {
    if (!profile || !ticket || !commentText.trim()) return;
    setSending(true);
    try {
      const created = await addTicketComment(ticket.id, commentText, profile, isDemoMode);
      setComments((prev) => [...prev, created]);
      setCommentText('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.errorMessage);
    } finally {
      setSending(false);
    }
  };

  const handleReopen = async () => {
    if (!profile || !ticket) return;
    setReopening(true);
    setBannerMsg('');
    try {
      await reopenTicket(ticket.id, t.tickets.reopenNote, profile, isDemoMode);
      await load();
      setBannerMsg(t.tickets.reopenSuccess);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.errorMessage);
    } finally {
      setReopening(false);
    }
  };

  const currentStageIndex = ticket ? TICKET_STATUSES.indexOf(ticket.status) : -1;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          <View style={styles.inner}>
            {/* Top Bar */}
            <View style={styles.topBar}>
              <Pressable
                onPress={() => router.back()}
                style={[styles.iconBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
                accessibilityLabel={t.common.back}>
                <SymbolView
                  name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
                  tintColor={theme.text}
                  size={22}
                />
              </Pressable>
              <Text style={[styles.ticketNum, { color: theme.textSecondary }]}>
                {ticket?.ticket_number ?? t.tickets.title}
              </Text>
              {ticket ? <StatusPill status={ticket.status} /> : <View style={styles.spacer} />}
            </View>

            {loading ? <LoadingState /> : null}
            {!loading && errorMsg ? <ErrorState message={errorMsg} onRetry={load} /> : null}
            {!loading && !errorMsg && !ticket ? (
              <EmptyState
                title={t.tickets.notFoundTitle}
                message={t.tickets.notFoundBody}
                actionLabel={t.tickets.backToList}
                onAction={() => router.back()}
              />
            ) : null}

            {!loading && ticket ? (
              <>
                {bannerMsg ? (
                  <View
                    style={[
                      styles.banner,
                      { backgroundColor: theme.successSoft, borderColor: theme.success },
                    ]}>
                    <Text style={[styles.bannerText, { color: theme.success }]}>
                      {bannerMsg}
                    </Text>
                  </View>
                ) : null}

                {/* Dark Navy Summary Card */}
                <View style={[styles.navyCard, { backgroundColor: theme.navyCard }]}>
                  <Text style={[styles.navyTitle, { color: theme.navyCardText }]}>
                    {ticket.title}
                  </Text>
                  <Text style={[styles.navyDesc, { color: theme.navyCardMuted }]}>
                    {ticket.description}
                  </Text>

                  <View style={styles.metaGrid}>
                    <View style={[styles.metaChip, { backgroundColor: theme.navyCardSurface }]}>
                      <Text style={styles.metaChipLabel}>
                        {t.tickets.category[ticket.category]}
                      </Text>
                    </View>
                    <View style={[styles.metaChip, { backgroundColor: theme.navyCardSurface }]}>
                      <Text style={styles.metaChipLabel}>
                        {t.tickets.priority[ticket.priority]}
                      </Text>
                    </View>
                    <View style={[styles.metaChip, { backgroundColor: theme.navyCardSurface }]}>
                      <Text style={styles.metaChipLabel}>
                        {t.tickets.flatLabel} {ticket.flat_number}
                      </Text>
                    </View>
                    {ticket.is_private ? (
                      <View style={[styles.metaChip, { backgroundColor: theme.navyCardSurface }]}>
                        <Text style={styles.metaChipLabel}>{t.tickets.privateBadge}</Text>
                      </View>
                    ) : null}
                  </View>
                </View>

                {/* People card */}
                <View
                  style={[
                    styles.card,
                    { backgroundColor: theme.surface, borderColor: theme.border },
                  ]}>
                  <View style={styles.infoRow}>
                    <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>
                      {t.tickets.assignedTo}
                    </Text>
                    <Text style={[styles.infoValue, { color: theme.text }]}>
                      {ticket.assigned_to_name || t.tickets.unassigned}
                    </Text>
                  </View>
                  <View style={[styles.divider, { backgroundColor: theme.border }]} />
                  <View style={styles.infoRow}>
                    <Text style={[styles.infoLabel, { color: theme.textSecondary }]}>
                      {t.tickets.reportedBy}
                    </Text>
                    <Text style={[styles.infoValue, { color: theme.text }]}>
                      {ticket.created_by_name || ticket.flat_number}
                    </Text>
                  </View>
                </View>

                {/* Timeline */}
                <View
                  style={[
                    styles.card,
                    { backgroundColor: theme.surface, borderColor: theme.border },
                  ]}>
                  <Text style={[styles.sectionTitle, { color: theme.text }]}>
                    {t.tickets.timelineTitle}
                  </Text>

                  <View style={styles.timeline}>
                    {TICKET_STATUSES.map((stage, idx) => {
                      const reached = idx <= currentStageIndex;
                      const matchEvent = [...history].reverse().find((h) => h.status === stage);
                      return (
                        <View key={stage} style={styles.timelineRow}>
                          <View style={styles.rail}>
                            <View
                              style={[
                                styles.dot,
                                {
                                  backgroundColor: reached ? theme.primary : theme.backgroundElement,
                                  borderColor: reached ? theme.primary : theme.border,
                                },
                              ]}
                            />
                            {idx < TICKET_STATUSES.length - 1 ? (
                              <View
                                style={[
                                  styles.line,
                                  {
                                    backgroundColor:
                                      idx < currentStageIndex ? theme.primary : theme.border,
                                  },
                                ]}
                              />
                            ) : null}
                          </View>
                          <View style={styles.timelineCopy}>
                            <Text
                              style={[
                                styles.stageLabel,
                                { color: reached ? theme.text : theme.textSecondary },
                              ]}>
                              {t.tickets.status[stage]}
                            </Text>
                            {matchEvent ? (
                              <Text style={[styles.stageMeta, { color: theme.textSecondary }]}>
                                {matchEvent.note ? `${matchEvent.note} · ` : ''}
                                {formatShortDate(matchEvent.created_at)}
                              </Text>
                            ) : null}
                          </View>
                        </View>
                      );
                    })}
                  </View>
                </View>

                {/* Reopen button when resolved */}
                {ticket.status === 'resolved' ? (
                  <PrimaryButton
                    label={reopening ? t.common.loading : t.tickets.reopenBtn}
                    onPress={handleReopen}
                    disabled={reopening}
                    variant="outline"
                  />
                ) : null}

                {/* Comments */}
                <View
                  style={[
                    styles.card,
                    { backgroundColor: theme.surface, borderColor: theme.border },
                  ]}>
                  <Text style={[styles.sectionTitle, { color: theme.text }]}>
                    {t.tickets.commentsTitle} ({comments.length})
                  </Text>

                  {comments.length === 0 ? (
                    <Text style={[styles.noComments, { color: theme.textSecondary }]}>
                      {t.tickets.noComments}
                    </Text>
                  ) : (
                    <View style={styles.commentList}>
                      {comments.map((c) => (
                        <View
                          key={c.id}
                          style={[
                            styles.commentBox,
                            { backgroundColor: theme.background, borderColor: theme.border },
                          ]}>
                          <View style={styles.commentHead}>
                            <Text style={[styles.commentAuthor, { color: theme.text }]}>
                              {c.author_name}
                            </Text>
                            <Text style={[styles.commentDate, { color: theme.textSecondary }]}>
                              {formatShortDate(c.created_at)}
                            </Text>
                          </View>
                          <Text style={[styles.commentBody, { color: theme.text }]}>{c.body}</Text>
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              </>
            ) : null}
          </View>
        </ScrollView>

        {/* Bottom comment composer */}
        {!loading && ticket ? (
          <View
            style={[
              styles.composer,
              { backgroundColor: theme.surface, borderTopColor: theme.border },
            ]}>
            <TextInput
              value={commentText}
              onChangeText={setCommentText}
              placeholder={t.tickets.commentPlaceholder}
              placeholderTextColor="#94A3B8"
              multiline
              style={[
                styles.composerInput,
                {
                  backgroundColor: theme.background,
                  borderColor: theme.border,
                  color: theme.text,
                },
              ]}
            />
            <Pressable
              onPress={handleSendComment}
              disabled={sending || !commentText.trim()}
              accessibilityLabel={t.tickets.send}
              style={[
                styles.sendBtn,
                {
                  backgroundColor: theme.primary,
                  opacity: sending || !commentText.trim() ? 0.45 : 1,
                },
              ]}>
              <SymbolView
                name={{ ios: 'arrow.up', android: 'send', web: 'send' }}
                tintColor="#FFFFFF"
                size={20}
              />
            </Pressable>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    padding: Spacing.three,
    paddingBottom: Spacing.five,
    alignItems: 'center',
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.three,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  iconBtn: {
    width: TouchTarget - 4,
    height: TouchTarget - 4,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ticketNum: {
    fontSize: FontSize.body,
    fontWeight: '800',
  },
  spacer: {
    width: 48,
  },
  banner: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.three,
  },
  bannerText: {
    fontSize: FontSize.body,
    fontWeight: '700',
  },
  navyCard: {
    borderRadius: Radius.xl,
    padding: Spacing.three + 4,
    gap: Spacing.two + 2,
  },
  navyTitle: {
    fontSize: FontSize.heading,
    fontWeight: '800',
    lineHeight: 29,
  },
  navyDesc: {
    fontSize: FontSize.body,
    lineHeight: 24,
  },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 2,
  },
  metaChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.full,
  },
  metaChipLabel: {
    color: '#F8FAFC',
    fontSize: FontSize.small,
    fontWeight: '700',
  },
  card: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: Spacing.three,
    gap: Spacing.two + 2,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: Spacing.two,
  },
  infoLabel: {
    fontSize: FontSize.body,
    fontWeight: '600',
  },
  infoValue: {
    fontSize: FontSize.body,
    fontWeight: '700',
    textAlign: 'right',
    flexShrink: 1,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  sectionTitle: {
    fontSize: FontSize.bodyLarge,
    fontWeight: '800',
  },
  timeline: {
    paddingTop: 4,
  },
  timelineRow: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  rail: {
    width: 18,
    alignItems: 'center',
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    marginTop: 4,
  },
  line: {
    width: 2.5,
    flex: 1,
    minHeight: 26,
    marginVertical: 2,
  },
  timelineCopy: {
    flex: 1,
    paddingBottom: Spacing.three,
    gap: 2,
  },
  stageLabel: {
    fontSize: FontSize.body,
    fontWeight: '700',
  },
  stageMeta: {
    fontSize: FontSize.small,
    lineHeight: 20,
  },
  noComments: {
    fontSize: FontSize.body,
    lineHeight: 22,
  },
  commentList: {
    gap: Spacing.two + 2,
  },
  commentBox: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.three,
    gap: 4,
  },
  commentHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
  },
  commentAuthor: {
    fontSize: FontSize.small,
    fontWeight: '800',
  },
  commentDate: {
    fontSize: 12,
    fontWeight: '600',
  },
  commentBody: {
    fontSize: FontSize.body,
    lineHeight: 22,
  },
  composer: {
    borderTopWidth: 1,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.two,
  },
  composerInput: {
    flex: 1,
    minHeight: TouchTarget - 4,
    maxHeight: 110,
    borderRadius: Radius.lg,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: FontSize.body,
  },
  sendBtn: {
    width: TouchTarget - 2,
    height: TouchTarget - 2,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
