import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
} from 'expo-audio';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/ui/primary-button';
import { EmptyState } from '@/components/ui/state-view';
import { BottomTabInset, FontSize, MaxContentWidth, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useTheme } from '@/hooks/use-theme';
import { useLanguage } from '@/i18n';
import { askComplaintBot, askRuleBot, stripMarkdown, type TicketDraft } from '@/lib/ai';
import { isSupabaseConfigured } from '@/lib/supabase';
import { createTicket } from '@/lib/tickets';
import { transcribeComplaintAudio } from '@/lib/voice';
import {
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  type TicketCategory,
  type TicketPriority,
} from '@/types/database';

interface DisplayMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  citations?: string[];
  notFound?: boolean;
  createdTicketId?: string;
}

export default function AiChatScreen() {
  const theme = useTheme();
  const { language, t } = useLanguage();
  const { profile, isDemoMode } = useAuth();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const [tab, setTab] = useState<'complaint' | 'rule'>('complaint');
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Complaint Bot state
  const [complaintMsgs, setComplaintMsgs] = useState<DisplayMessage[]>([]);
  const [followUpsAsked, setFollowUpsAsked] = useState(0);
  const [draft, setDraft] = useState<TicketDraft | null>(null);
  const [draftPrivate, setDraftPrivate] = useState(false);
  const [creating, setCreating] = useState(false);

  // Rule Bot state
  const [ruleMsgs, setRuleMsgs] = useState<DisplayMessage[]>([]);

  // Voice recording state (expo-audio + server-side free Groq Whisper)
  const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);

  const messages = tab === 'complaint' ? complaintMsgs : ruleMsgs;

  const scrollToEnd = () => {
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);
  };

  const resetCurrentChat = () => {
    setErrorMsg('');
    if (tab === 'complaint') {
      setComplaintMsgs([]);
      setFollowUpsAsked(0);
      setDraft(null);
      setDraftPrivate(false);
    } else {
      setRuleMsgs([]);
    }
  };

  const sendMessage = async (textOverride?: string) => {
    const clean = (textOverride ?? input).trim();
    if (!clean || !profile || busy) return;

    setInput('');
    setErrorMsg('');
    const userMsg: DisplayMessage = { id: `u-${Date.now()}`, role: 'user', text: clean };

    if (tab === 'complaint') {
      const nextList = [...complaintMsgs, userMsg];
      setComplaintMsgs(nextList);
      setDraft(null);
      setBusy(true);
      scrollToEnd();

      try {
        const res = await askComplaintBot(
          nextList.map((m) => ({ role: m.role, content: m.text })),
          followUpsAsked,
          language,
          isDemoMode
        );
        const botMsg: DisplayMessage = {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: stripMarkdown(res.reply),
        };
        setComplaintMsgs((prev) => [...prev, botMsg]);

        if (res.done && res.ticketDraft) {
          setDraft(res.ticketDraft);
        } else {
          setFollowUpsAsked((count) => Math.min(2, count + 1));
        }
        scrollToEnd();
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : t.common.errorMessage);
      } finally {
        setBusy(false);
      }
      return;
    }

    // Rule Bot
    setRuleMsgs((prev) => [...prev, userMsg]);
    setBusy(true);
    scrollToEnd();

    try {
      const res = await askRuleBot(clean, profile, language, isDemoMode);
      const botMsg: DisplayMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: stripMarkdown(res.reply),
        citations: res.citations,
        notFound: !res.foundInByeLaws,
      };
      setRuleMsgs((prev) => [...prev, botMsg]);
      scrollToEnd();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.errorMessage);
    } finally {
      setBusy(false);
    }
  };

  const toggleVoiceRecording = async () => {
    if (busy || transcribing) return;
    setErrorMsg('');

    if (recording) {
      setRecording(false);
      setTranscribing(true);
      try {
        await audioRecorder.stop();
        const uri = audioRecorder.uri;
        if (!uri) {
          throw new Error('Could not read recorded audio.');
        }
        const transcript = await transcribeComplaintAudio(uri, language, isDemoMode);
        await sendMessage(transcript);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : t.common.errorMessage);
      } finally {
        setTranscribing(false);
      }
      return;
    }

    try {
      const perm = await requestRecordingPermissionsAsync();
      if (!perm.granted) {
        setErrorMsg(t.aiChat.micDenied);
        return;
      }
      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });
      await audioRecorder.prepareToRecordAsync();
      audioRecorder.record();
      setRecording(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.errorMessage);
    }
  };

  const handleConfirmTicket = async () => {
    if (!profile || !draft || creating) return;
    setCreating(true);
    setErrorMsg('');
    try {
      const created = await createTicket(
        {
          title: draft.title,
          description: draft.description,
          category: draft.category,
          priority: draft.priority,
          is_private: draftPrivate,
        },
        profile,
        isDemoMode
      );
      setDraft(null);
      setDraftPrivate(false);
      setFollowUpsAsked(0);
      setComplaintMsgs((prev) => [
        ...prev,
        {
          id: `ok-${Date.now()}`,
          role: 'assistant',
          text: `${t.aiChat.ticketCreatedPrefix} "${created.title}" (${t.tickets.category[created.category]}, ${t.tickets.priority[created.priority]}).`,
          createdTicketId: created.id,
        },
      ]);
      scrollToEnd();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.errorMessage);
    } finally {
      setCreating(false);
    }
  };

  if (profile?.role === 'security') {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top']}>
        <View style={styles.pad}>
          <Text style={[styles.title, { color: theme.text }]}>{t.aiChat.title}</Text>
          <EmptyState message={t.aiChat.securityRestricted} />
        </View>
      </SafeAreaView>
    );
  }

  const examples = [
    t.aiChat.example1,
    t.aiChat.example2,
    t.aiChat.example3,
    t.aiChat.example4,
  ];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}>
        <View style={styles.inner}>
          {/* Header & pill toggle matching screenshots */}
          <View style={styles.topArea}>
            <View style={styles.headerRow}>
              <Text style={[styles.title, { color: theme.text }]}>{t.aiChat.title}</Text>
              {messages.length > 0 || draft ? (
                <Pressable onPress={resetCurrentChat} hitSlop={8}>
                  <Text style={[styles.resetText, { color: theme.primary }]}>
                    {t.aiChat.resetChat}
                  </Text>
                </Pressable>
              ) : null}
            </View>

            <View style={styles.pillRow}>
              <Pressable
                onPress={() => {
                  setTab('complaint');
                  setErrorMsg('');
                }}
                style={[
                  styles.pill,
                  {
                    backgroundColor: tab === 'complaint' ? theme.navyCard : theme.surface,
                    borderColor: tab === 'complaint' ? theme.navyCard : theme.border,
                  },
                ]}>
                <SymbolView
                  name={{ ios: 'exclamationmark.circle.fill', android: 'error_outline', web: 'error_outline' }}
                  tintColor={tab === 'complaint' ? '#FFFFFF' : theme.text}
                  size={18}
                />
                <Text
                  style={[
                    styles.pillText,
                    { color: tab === 'complaint' ? '#FFFFFF' : theme.text },
                  ]}>
                  {t.aiChat.complaintPill}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  setTab('rule');
                  setErrorMsg('');
                }}
                style={[
                  styles.pill,
                  {
                    backgroundColor: tab === 'rule' ? theme.navyCard : theme.surface,
                    borderColor: tab === 'rule' ? theme.navyCard : theme.border,
                  },
                ]}>
                <SymbolView
                  name={{ ios: 'book.fill', android: 'menu_book', web: 'menu_book' }}
                  tintColor={tab === 'rule' ? '#FFFFFF' : theme.text}
                  size={18}
                />
                <Text
                  style={[
                    styles.pillText,
                    { color: tab === 'rule' ? '#FFFFFF' : theme.text },
                  ]}>
                  {t.aiChat.rulePill}
                </Text>
              </Pressable>
            </View>

            {(!isSupabaseConfigured || isDemoMode) ? (
              <Text style={[styles.demoHint, { color: theme.textSecondary }]}>
                {t.aiChat.demoBadge}
              </Text>
            ) : null}
          </View>

          {/* Chat messages */}
          <ScrollView
            ref={scrollRef}
            style={styles.flex}
            contentContainerStyle={styles.chatContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            {/* Greeting bubble */}
            <View
              style={[
                styles.botBubble,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <Text style={[styles.botText, { color: theme.text }]}>
                {tab === 'complaint' ? t.aiChat.complaintGreeting : t.aiChat.ruleGreeting}
              </Text>
            </View>

            {/* Example questions for Rule Bot */}
            {tab === 'rule' && ruleMsgs.length === 0 ? (
              <View style={styles.examplesBlock}>
                <Text style={[styles.eyebrow, { color: theme.textSecondary }]}>
                  {t.aiChat.examplesLabel}
                </Text>
                <View style={styles.wrapRow}>
                  {examples.map((q) => (
                    <Pressable
                      key={q}
                      onPress={() => sendMessage(q)}
                      style={[
                        styles.exampleChip,
                        { backgroundColor: theme.surface, borderColor: theme.border },
                      ]}>
                      <Text style={[styles.exampleText, { color: theme.text }]}>{q}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            ) : null}

            {/* Conversation history */}
            {messages.map((msg) =>
              msg.role === 'user' ? (
                <View
                  key={msg.id}
                  style={[styles.userBubble, { backgroundColor: theme.primary }]}>
                  <Text style={styles.userText}>{msg.text}</Text>
                </View>
              ) : (
                <View
                  key={msg.id}
                  style={[
                    styles.botBubble,
                    { backgroundColor: theme.surface, borderColor: theme.border },
                  ]}>
                  {msg.notFound ? (
                    <View style={[styles.warnPill, { backgroundColor: theme.warningSoft }]}>
                      <Text style={[styles.warnPillText, { color: theme.warning }]}>
                        {t.aiChat.notInByeLaws}
                      </Text>
                    </View>
                  ) : null}

                  <Text style={[styles.botText, { color: theme.text }]}>{msg.text}</Text>

                  {msg.citations && msg.citations.length > 0 ? (
                    <View style={styles.citeRow}>
                      {msg.citations.map((cite) => (
                        <View
                          key={cite}
                          style={[styles.citePill, { backgroundColor: theme.primarySoft }]}>
                          <Text style={[styles.citeText, { color: theme.primary }]}>
                            {t.aiChat.citationLabel}: {cite}
                          </Text>
                        </View>
                      ))}
                    </View>
                  ) : null}

                  {msg.createdTicketId ? (
                    <PrimaryButton
                      label={t.aiChat.openTicketBtn}
                      variant="navy"
                      onPress={() =>
                        router.push({
                          pathname: '/tickets/[id]',
                          params: { id: msg.createdTicketId! },
                        })
                      }
                      style={styles.openBtn}
                    />
                  ) : null}
                </View>
              )
            )}

            {/* Clean Confirmation Card (ticket created ONLY after Confirm) */}
            {tab === 'complaint' && draft ? (
              <View style={[styles.confirmCard, { backgroundColor: theme.navyCard }]}>
                <Text style={styles.confirmTitle}>{t.aiChat.confirmCardTitle}</Text>

                <View style={styles.confirmField}>
                  <Text style={styles.confirmLabel}>{t.aiChat.confirmTitleLabel}</Text>
                  <TextInput
                    value={draft.title}
                    onChangeText={(val) => setDraft({ ...draft, title: val })}
                    style={styles.confirmInput}
                    placeholderTextColor="#94A3B8"
                  />
                </View>

                <View style={styles.confirmField}>
                  <Text style={styles.confirmLabel}>{t.aiChat.confirmDescLabel}</Text>
                  <Text style={styles.confirmDesc}>{draft.description}</Text>
                </View>

                <View style={styles.confirmField}>
                  <Text style={styles.confirmLabel}>{t.aiChat.confirmCategoryLabel}</Text>
                  <View style={styles.wrapRow}>
                    {TICKET_CATEGORIES.map((cat: TicketCategory) => {
                      const active = draft.category === cat;
                      return (
                        <Pressable
                          key={cat}
                          onPress={() => setDraft({ ...draft, category: cat })}
                          style={[
                            styles.draftChip,
                            { backgroundColor: active ? theme.primary : theme.navyCardSurface },
                          ]}>
                          <Text style={styles.draftChipText}>{t.tickets.category[cat]}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.confirmField}>
                  <Text style={styles.confirmLabel}>{t.aiChat.confirmPriorityLabel}</Text>
                  <View style={styles.wrapRow}>
                    {TICKET_PRIORITIES.map((prio: TicketPriority) => {
                      const active = draft.priority === prio;
                      return (
                        <Pressable
                          key={prio}
                          onPress={() => setDraft({ ...draft, priority: prio })}
                          style={[
                            styles.draftChip,
                            { backgroundColor: active ? theme.primary : theme.navyCardSurface },
                          ]}>
                          <Text style={styles.draftChipText}>{t.tickets.priority[prio]}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.privateRow}>
                  <Text style={styles.confirmLabel}>{t.aiChat.confirmPrivate}</Text>
                  <Switch
                    value={draftPrivate}
                    onValueChange={setDraftPrivate}
                    trackColor={{ true: theme.primary, false: '#475569' }}
                    thumbColor="#FFFFFF"
                  />
                </View>

                <View style={styles.confirmBtnRow}>
                  <PrimaryButton
                    label={t.aiChat.cancelBtn}
                    variant="outline"
                    onPress={() => setDraft(null)}
                    style={styles.flex}
                  />
                  <PrimaryButton
                    label={creating ? t.common.loading : t.aiChat.confirmBtn}
                    onPress={handleConfirmTicket}
                    disabled={creating || !draft.title.trim()}
                    style={styles.flex}
                  />
                </View>
              </View>
            ) : null}

            {busy ? (
              <View
                style={[
                  styles.botBubble,
                  styles.loadingRow,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}>
                <ActivityIndicator size="small" color={theme.primary} />
                <Text style={[styles.botText, { color: theme.textSecondary }]}>
                  {t.aiChat.thinking}
                </Text>
              </View>
            ) : null}

            {errorMsg ? (
              <View style={[styles.errBox, { backgroundColor: theme.dangerSoft, borderColor: theme.danger }]}>
                <Text style={[styles.errText, { color: theme.danger }]}>{errorMsg}</Text>
              </View>
            ) : null}
          </ScrollView>

          {/* Bottom Composer matching screenshots */}
          {recording || transcribing ? (
            <View
              style={[
                styles.voiceBanner,
                { backgroundColor: theme.navyCard },
              ]}>
              <ActivityIndicator size="small" color={theme.primary} />
              <Text style={styles.voiceBannerText}>
                {recording ? t.aiChat.micListening : t.aiChat.micTranscribing}
              </Text>
            </View>
          ) : null}

          <View
            style={[
              styles.composerWrap,
              {
                backgroundColor: theme.background,
                paddingBottom: BottomTabInset - 6,
              },
            ]}>
            <View
              style={[
                styles.inputPill,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <TextInput
                value={input}
                onChangeText={setInput}
                placeholder={tab === 'complaint' ? t.aiChat.inputComplaint : t.aiChat.inputRule}
                placeholderTextColor="#94A3B8"
                multiline
                editable={!busy && !recording && !transcribing}
                style={[styles.textInput, { color: theme.text }]}
              />
            </View>
            {tab === 'complaint' ? (
              <Pressable
                onPress={toggleVoiceRecording}
                disabled={busy || transcribing}
                accessibilityLabel={recording ? t.aiChat.micStop : t.aiChat.micStart}
                style={[
                  styles.sendCircle,
                  {
                    backgroundColor: recording ? theme.danger : theme.navyCard,
                    opacity: busy || transcribing ? 0.5 : 1,
                  },
                ]}>
                <SymbolView
                  name={{
                    ios: recording ? 'stop.fill' : 'mic.fill',
                    android: recording ? 'stop' : 'mic',
                    web: recording ? 'stop' : 'mic',
                  }}
                  tintColor="#FFFFFF"
                  size={22}
                />
              </Pressable>
            ) : null}
            <Pressable
              onPress={() => sendMessage()}
              disabled={busy || recording || transcribing || !input.trim()}
              accessibilityLabel={t.aiChat.send}
              style={[
                styles.sendCircle,
                {
                  backgroundColor: theme.primary,
                  opacity: busy || recording || transcribing || !input.trim() ? 0.5 : 1,
                },
              ]}>
              <SymbolView
                name={{ ios: 'arrow.up', android: 'send', web: 'send' }}
                tintColor="#FFFFFF"
                size={22}
              />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  pad: { padding: Spacing.three, gap: Spacing.three },
  inner: {
    flex: 1,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  topArea: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.two,
    gap: Spacing.two,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  title: { fontSize: 30, fontWeight: '800', letterSpacing: -0.4 },
  resetText: { fontSize: FontSize.body, fontWeight: '700' },
  pillRow: { flexDirection: 'row', gap: Spacing.two + 2, flexWrap: 'wrap' },
  pill: {
    minHeight: TouchTarget - 6,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: Radius.full,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pillText: { fontSize: FontSize.body, fontWeight: '700' },
  demoHint: { fontSize: 12, fontWeight: '600' },
  chatContent: {
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.three,
    gap: Spacing.two + 4,
  },
  botBubble: {
    alignSelf: 'flex-start',
    maxWidth: '92%',
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.three,
    gap: 8,
  },
  botText: { fontSize: FontSize.body, lineHeight: 24, fontWeight: '500' },
  userBubble: {
    alignSelf: 'flex-end',
    maxWidth: '85%',
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.three,
    paddingVertical: 12,
  },
  userText: { color: '#FFFFFF', fontSize: FontSize.body, lineHeight: 23, fontWeight: '600' },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  examplesBlock: { gap: 8, marginTop: 4 },
  eyebrow: { fontSize: 12, fontWeight: '800', letterSpacing: 0.9 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  exampleChip: {
    borderRadius: Radius.full,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  exampleText: { fontSize: FontSize.small, fontWeight: '600' },
  citeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  citePill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: Radius.full },
  citeText: { fontSize: 12, fontWeight: '800' },
  warnPill: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.full },
  warnPillText: { fontSize: 12, fontWeight: '800' },
  openBtn: { marginTop: 4 },
  confirmCard: {
    borderRadius: Radius.xl,
    padding: Spacing.three + 2,
    gap: Spacing.two + 4,
  },
  confirmTitle: { color: '#FFFFFF', fontSize: FontSize.heading, fontWeight: '800' },
  confirmField: { gap: 6 },
  confirmLabel: { color: '#CBD5E1', fontSize: FontSize.small, fontWeight: '700' },
  confirmInput: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    color: '#FFFFFF',
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: FontSize.body,
    fontWeight: '700',
  },
  confirmDesc: { color: '#F1F5F9', fontSize: FontSize.body, lineHeight: 22 },
  draftChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.full,
  },
  draftChipText: { color: '#FFFFFF', fontSize: FontSize.small, fontWeight: '700' },
  privateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  confirmBtnRow: { flexDirection: 'row', gap: Spacing.two },
  errBox: { borderRadius: Radius.md, borderWidth: 1, padding: Spacing.three },
  errText: { fontSize: FontSize.small, fontWeight: '700' },
  voiceBanner: {
    marginHorizontal: Spacing.three,
    marginBottom: 4,
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.three,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  voiceBannerText: { color: '#FFFFFF', fontSize: FontSize.small, fontWeight: '700' },
  composerWrap: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    gap: Spacing.two,
  },
  inputPill: {
    flex: 1,
    minHeight: TouchTarget,
    maxHeight: 110,
    borderRadius: Radius.full,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    justifyContent: 'center',
  },
  textInput: { fontSize: FontSize.body, paddingVertical: 10 },
  sendCircle: {
    width: TouchTarget,
    height: TouchTarget,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
