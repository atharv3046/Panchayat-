import { router, useFocusEffect } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useState } from 'react';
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
import { FontSize, MaxContentWidth, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useTheme } from '@/hooks/use-theme';
import { useLanguage } from '@/i18n';
import {
  createAnnouncement,
  createByeLaw,
  createPoll,
  createProvider,
  createTransaction,
  listByeLaws,
  listMessages,
  listPolls,
  listProviders,
  listTransactions,
} from '@/lib/admin';
import type {
  ByeLaw,
  Poll,
  ServiceProvider,
  SocietyMessage,
  Transaction,
} from '@/types/database';

type ContentTab = 'announcements' | 'byeLaws' | 'polls' | 'accounts' | 'services';

export default function AdminContentScreen() {
  const theme = useTheme();
  const { t } = useLanguage();
  const { profile, isDemoMode } = useAuth();

  const [tab, setTab] = useState<ContentTab>('announcements');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [savedBanner, setSavedBanner] = useState('');

  const [messages, setMessages] = useState<SocietyMessage[]>([]);
  const [byeLaws, setByeLaws] = useState<ByeLaw[]>([]);
  const [polls, setPolls] = useState<Poll[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [providers, setProviders] = useState<ServiceProvider[]>([]);

  // Form states
  const [announcement, setAnnouncement] = useState('');
  const [clauseNo, setClauseNo] = useState('');
  const [lawTitle, setLawTitle] = useState('');
  const [lawContent, setLawContent] = useState('');
  const [pollTitle, setPollTitle] = useState('');
  const [pollOptions, setPollOptions] = useState('');
  const [txType, setTxType] = useState<'income' | 'expense'>('expense');
  const [txCategory, setTxCategory] = useState('');
  const [txDesc, setTxDesc] = useState('');
  const [txAmount, setTxAmount] = useState('');
  const [provName, setProvName] = useState('');
  const [provCat, setProvCat] = useState('');
  const [provPhone, setProvPhone] = useState('');
  const [provPrice, setProvPrice] = useState('');

  const load = useCallback(async () => {
    if (!profile?.society_id || profile.role !== 'admin') {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      const [m, b, p, tx, sp] = await Promise.all([
        listMessages(profile.society_id, isDemoMode),
        listByeLaws(profile.society_id, isDemoMode),
        listPolls(profile.society_id, isDemoMode),
        listTransactions(profile.society_id, isDemoMode),
        listProviders(profile.society_id, isDemoMode),
      ]);
      setMessages(m);
      setByeLaws(b);
      setPolls(p);
      setTransactions(tx);
      setProviders(sp);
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

  const runAction = async (fn: () => Promise<void>) => {
    setErrorMsg('');
    setSavedBanner('');
    try {
      await fn();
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

  const tabs: { id: ContentTab; label: string }[] = [
    { id: 'announcements', label: t.admin.tabAnnouncements },
    { id: 'byeLaws', label: t.admin.tabByeLaws },
    { id: 'polls', label: t.admin.tabPolls },
    { id: 'accounts', label: t.admin.tabAccounts },
    { id: 'services', label: t.admin.tabServices },
  ];

  const inputStyle = [
    styles.input,
    { backgroundColor: theme.background, borderColor: theme.border, color: theme.text },
  ];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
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
                <Text style={[styles.title, { color: theme.text }]}>{t.admin.manageContent}</Text>
                <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                  {t.admin.manageContentSub}
                </Text>
              </View>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
              {tabs.map((item) => {
                const active = tab === item.id;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => {
                      setTab(item.id);
                      setSavedBanner('');
                      setErrorMsg('');
                    }}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active ? theme.navyCard : theme.surface,
                        borderColor: active ? theme.navyCard : theme.border,
                      },
                    ]}>
                    <Text style={[styles.chipText, { color: active ? '#FFFFFF' : theme.text }]}>
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {savedBanner ? (
              <View style={[styles.banner, { backgroundColor: theme.successSoft, borderColor: theme.success }]}>
                <Text style={[styles.bannerText, { color: theme.success }]}>{savedBanner}</Text>
              </View>
            ) : null}

            {loading ? <LoadingState /> : null}
            {!loading && errorMsg ? <ErrorState message={errorMsg} onRetry={load} /> : null}

            {!loading ? (
              <>
                {tab === 'announcements' ? (
                  <>
                    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                      <TextInput
                        value={announcement}
                        onChangeText={setAnnouncement}
                        placeholder={t.admin.announcementPlaceholder}
                        placeholderTextColor="#94A3B8"
                        multiline
                        style={[...inputStyle, styles.textArea]}
                      />
                      <PrimaryButton
                        label={t.admin.postAnnouncement}
                        onPress={() => {
                          if (!announcement.trim()) return setErrorMsg(t.admin.errFillFields);
                          runAction(async () => {
                            await createAnnouncement(announcement, profile, isDemoMode);
                            setAnnouncement('');
                          });
                        }}
                      />
                    </View>
                    {messages.map((m) => (
                      <View key={m.id} style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                        <Text style={[styles.itemTitle, { color: theme.text }]}>{m.author_name}</Text>
                        <Text style={[styles.itemBody, { color: theme.textSecondary }]}>{m.body}</Text>
                      </View>
                    ))}
                  </>
                ) : null}

                {tab === 'byeLaws' ? (
                  <>
                    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                      <TextInput
                        value={clauseNo}
                        onChangeText={setClauseNo}
                        placeholder={t.admin.clausePlaceholder}
                        placeholderTextColor="#94A3B8"
                        style={inputStyle}
                      />
                      <TextInput
                        value={lawTitle}
                        onChangeText={setLawTitle}
                        placeholder={t.admin.titlePlaceholder}
                        placeholderTextColor="#94A3B8"
                        style={inputStyle}
                      />
                      <TextInput
                        value={lawContent}
                        onChangeText={setLawContent}
                        placeholder={t.admin.contentPlaceholder}
                        placeholderTextColor="#94A3B8"
                        multiline
                        style={[...inputStyle, styles.textArea]}
                      />
                      <PrimaryButton
                        label={t.admin.addByeLaw}
                        onPress={() => {
                          if (!clauseNo.trim() || !lawTitle.trim() || !lawContent.trim()) {
                            return setErrorMsg(t.admin.errFillFields);
                          }
                          runAction(async () => {
                            await createByeLaw(clauseNo, lawTitle, lawContent, profile, isDemoMode);
                            setClauseNo('');
                            setLawTitle('');
                            setLawContent('');
                          });
                        }}
                      />
                    </View>
                    {byeLaws.map((b) => (
                      <View key={b.id} style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                        <Text style={[styles.itemTitle, { color: theme.primary }]}>
                          {b.clause_number} · {b.title}
                        </Text>
                        <Text style={[styles.itemBody, { color: theme.text }]}>{b.content}</Text>
                      </View>
                    ))}
                  </>
                ) : null}

                {tab === 'polls' ? (
                  <>
                    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                      <TextInput
                        value={pollTitle}
                        onChangeText={setPollTitle}
                        placeholder={t.admin.pollQuestionPlaceholder}
                        placeholderTextColor="#94A3B8"
                        style={inputStyle}
                      />
                      <TextInput
                        value={pollOptions}
                        onChangeText={setPollOptions}
                        placeholder={t.admin.pollOptionsPlaceholder}
                        placeholderTextColor="#94A3B8"
                        style={inputStyle}
                      />
                      <PrimaryButton
                        label={t.admin.addPoll}
                        onPress={() => {
                          const opts = pollOptions.split(',').map((o) => o.trim()).filter(Boolean);
                          if (!pollTitle.trim() || opts.length < 2) {
                            return setErrorMsg(t.admin.errFillFields);
                          }
                          runAction(async () => {
                            await createPoll(pollTitle, opts, 7, profile, isDemoMode);
                            setPollTitle('');
                            setPollOptions('');
                          });
                        }}
                      />
                    </View>
                    {polls.map((p) => (
                      <View key={p.id} style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                        <Text style={[styles.itemTitle, { color: theme.text }]}>{p.title}</Text>
                        <Text style={[styles.itemBody, { color: theme.textSecondary }]}>
                          {p.options.join(' · ')}
                        </Text>
                      </View>
                    ))}
                  </>
                ) : null}

                {tab === 'accounts' ? (
                  <>
                    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                      <View style={styles.chipRow}>
                        {(['income', 'expense'] as const).map((kind) => (
                          <Pressable
                            key={kind}
                            onPress={() => setTxType(kind)}
                            style={[
                              styles.chip,
                              {
                                backgroundColor: txType === kind ? theme.navyCard : theme.background,
                                borderColor: txType === kind ? theme.navyCard : theme.border,
                              },
                            ]}>
                            <Text style={[styles.chipText, { color: txType === kind ? '#FFFFFF' : theme.text }]}>
                              {kind === 'income' ? t.admin.txIncome : t.admin.txExpense}
                            </Text>
                          </Pressable>
                        ))}
                      </View>
                      <TextInput
                        value={txCategory}
                        onChangeText={setTxCategory}
                        placeholder={t.admin.txCategoryPlaceholder}
                        placeholderTextColor="#94A3B8"
                        style={inputStyle}
                      />
                      <TextInput
                        value={txDesc}
                        onChangeText={setTxDesc}
                        placeholder={t.admin.txDescPlaceholder}
                        placeholderTextColor="#94A3B8"
                        style={inputStyle}
                      />
                      <TextInput
                        value={txAmount}
                        onChangeText={setTxAmount}
                        placeholder={t.admin.txAmountPlaceholder}
                        placeholderTextColor="#94A3B8"
                        keyboardType="numeric"
                        style={inputStyle}
                      />
                      <PrimaryButton
                        label={t.admin.addTransaction}
                        onPress={() => {
                          const num = Number(txAmount);
                          if (!txCategory.trim() || !txDesc.trim() || !num || num <= 0) {
                            return setErrorMsg(t.admin.errFillFields);
                          }
                          runAction(async () => {
                            await createTransaction(txType, txCategory, txDesc, num, profile, isDemoMode);
                            setTxCategory('');
                            setTxDesc('');
                            setTxAmount('');
                          });
                        }}
                      />
                    </View>
                    {transactions.map((tx) => (
                      <View key={tx.id} style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                        <View style={styles.txRow}>
                          <Text style={[styles.itemTitle, { color: theme.text, flex: 1 }]}>
                            {tx.description}
                          </Text>
                          <Text
                            style={[
                              styles.itemTitle,
                              { color: tx.type === 'income' ? theme.success : theme.primary },
                            ]}>
                            {tx.type === 'income' ? '+' : '-'}₹{tx.amount}
                          </Text>
                        </View>
                        <Text style={[styles.itemBody, { color: theme.textSecondary }]}>
                          {tx.category} · {tx.occurred_on}
                        </Text>
                      </View>
                    ))}
                  </>
                ) : null}

                {tab === 'services' ? (
                  <>
                    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                      <TextInput
                        value={provName}
                        onChangeText={setProvName}
                        placeholder={t.admin.providerNamePlaceholder}
                        placeholderTextColor="#94A3B8"
                        style={inputStyle}
                      />
                      <TextInput
                        value={provCat}
                        onChangeText={setProvCat}
                        placeholder={t.admin.providerCatPlaceholder}
                        placeholderTextColor="#94A3B8"
                        style={inputStyle}
                      />
                      <TextInput
                        value={provPhone}
                        onChangeText={setProvPhone}
                        placeholder={t.admin.providerPhonePlaceholder}
                        placeholderTextColor="#94A3B8"
                        keyboardType="phone-pad"
                        style={inputStyle}
                      />
                      <TextInput
                        value={provPrice}
                        onChangeText={setProvPrice}
                        placeholder={t.admin.providerPricePlaceholder}
                        placeholderTextColor="#94A3B8"
                        style={inputStyle}
                      />
                      <PrimaryButton
                        label={t.admin.addProvider}
                        onPress={() => {
                          if (!provName.trim() || !provCat.trim() || !provPhone.trim() || !provPrice.trim()) {
                            return setErrorMsg(t.admin.errFillFields);
                          }
                          runAction(async () => {
                            await createProvider(provName, provCat, provPhone, provPrice, profile, isDemoMode);
                            setProvName('');
                            setProvCat('');
                            setProvPhone('');
                            setProvPrice('');
                          });
                        }}
                      />
                    </View>
                    {providers.map((sp) => (
                      <View key={sp.id} style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                        <Text style={[styles.itemTitle, { color: theme.text }]}>{sp.name}</Text>
                        <Text style={[styles.itemBody, { color: theme.textSecondary }]}>
                          {sp.category} · {sp.price_label} · {sp.phone}
                        </Text>
                      </View>
                    ))}
                  </>
                ) : null}
              </>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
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
  chipRow: { flexDirection: 'row', gap: Spacing.two },
  chip: {
    minHeight: 42,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.full,
    borderWidth: 1,
    justifyContent: 'center',
  },
  chipText: { fontSize: FontSize.small, fontWeight: '700' },
  banner: { borderRadius: Radius.md, borderWidth: 1, padding: Spacing.three },
  bannerText: { fontSize: FontSize.body, fontWeight: '700' },
  card: { borderRadius: Radius.lg, borderWidth: 1, padding: Spacing.three, gap: Spacing.two + 2 },
  input: {
    minHeight: TouchTarget,
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    paddingVertical: 12,
    fontSize: FontSize.body,
  },
  textArea: { minHeight: 90, textAlignVertical: 'top' },
  itemTitle: { fontSize: FontSize.bodyLarge, fontWeight: '800' },
  itemBody: { fontSize: FontSize.body, lineHeight: 22 },
  txRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.two },
});
