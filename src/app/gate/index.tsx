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
  listVisitors,
  requestWalkInVisitor,
  updateVisitorStatus,
} from '@/lib/society';
import type { Visitor } from '@/types/database';

export default function GateScreen() {
  const theme = useTheme();
  const { t } = useLanguage();
  const { profile, isDemoMode } = useAuth();

  const [visitors, setVisitors] = useState<Visitor[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const [codeInput, setCodeInput] = useState('');
  const [matched, setMatched] = useState<Visitor | null>(null);

  const [walkName, setWalkName] = useState('');
  const [walkFlat, setWalkFlat] = useState('');
  const [walkPurpose, setWalkPurpose] = useState('');

  const load = useCallback(async () => {
    if (!profile || (profile.role !== 'security' && profile.role !== 'admin')) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      const rows = await listVisitors(profile, isDemoMode);
      setVisitors(rows);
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

  if (profile?.role !== 'security' && profile?.role !== 'admin') {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
        <View style={styles.pad}>
          <EmptyState title={t.gate.restrictedTitle} message={t.gate.restrictedBody} />
        </View>
      </SafeAreaView>
    );
  }

  const handleVerify = () => {
    setErrorMsg('');
    setInfoMsg('');
    const cleaned = codeInput.replace(/[^0-9]/g, '');
    const found = visitors.find((v) => v.pass_code === cleaned);
    if (!found) {
      setMatched(null);
      setErrorMsg(t.gate.codeNotFound);
      return;
    }
    setMatched(found);
  };

  const handleWalkIn = async () => {
    if (!profile || !walkName.trim() || !walkFlat.trim()) {
      setErrorMsg(t.admin.errFillFields);
      return;
    }
    setErrorMsg('');
    setInfoMsg('');
    try {
      await requestWalkInVisitor(walkName, walkFlat, walkPurpose, profile, isDemoMode);
      setWalkName('');
      setWalkFlat('');
      setWalkPurpose('');
      setInfoMsg(t.gate.walkInSent);
      await load();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.errorMessage);
    }
  };

  const handleStatus = async (v: Visitor, next: 'entered' | 'exited') => {
    if (!profile) return;
    await updateVisitorStatus(v.id, next, profile, isDemoMode);
    setMatched(null);
    await load();
  };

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
                <Text style={[styles.title, { color: theme.text }]}>{t.gate.title}</Text>
                <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                  {t.gate.subtitle}
                </Text>
              </View>
            </View>

            {/* Dark Navy Pass Code Verifier */}
            <View style={[styles.navyCard, { backgroundColor: theme.navyCard }]}>
              <TextInput
                value={codeInput}
                onChangeText={setCodeInput}
                placeholder={t.gate.codePlaceholder}
                placeholderTextColor="#94A3B8"
                keyboardType="number-pad"
                maxLength={6}
                style={styles.codeInput}
              />
              <PrimaryButton label={t.gate.verifyBtn} onPress={handleVerify} />

              {matched ? (
                <View style={[styles.matchBox, { backgroundColor: theme.navyCardSurface }]}>
                  <Text style={styles.matchName}>{matched.visitor_name}</Text>
                  <Text style={styles.matchMeta}>
                    {t.tickets.flatLabel} {matched.flat_number} · {matched.purpose} ·{' '}
                    {t.society.visitorStatus[matched.status]}
                  </Text>
                  <View style={styles.actionRow}>
                    <Pressable
                      onPress={() => handleStatus(matched, 'entered')}
                      style={[styles.miniBtn, { backgroundColor: '#22C55E' }]}>
                      <Text style={styles.miniBtnText}>{t.gate.markEntry}</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => handleStatus(matched, 'exited')}
                      style={[styles.miniBtn, { backgroundColor: theme.primary }]}>
                      <Text style={styles.miniBtnText}>{t.gate.markExit}</Text>
                    </Pressable>
                  </View>
                </View>
              ) : null}
            </View>

            {infoMsg ? (
              <View style={[styles.banner, { backgroundColor: theme.successSoft, borderColor: theme.success }]}>
                <Text style={[styles.bannerText, { color: theme.success }]}>{infoMsg}</Text>
              </View>
            ) : null}
            {errorMsg ? <ErrorState message={errorMsg} onRetry={load} /> : null}

            {/* Walk-in Approval Request */}
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>{t.gate.walkInTitle}</Text>
              <TextInput
                value={walkName}
                onChangeText={setWalkName}
                placeholder={t.gate.walkInNamePlaceholder}
                placeholderTextColor="#94A3B8"
                style={[styles.input, { backgroundColor: theme.background, borderColor: theme.border, color: theme.text }]}
              />
              <TextInput
                value={walkFlat}
                onChangeText={setWalkFlat}
                placeholder={t.gate.walkInFlatPlaceholder}
                placeholderTextColor="#94A3B8"
                autoCapitalize="characters"
                style={[styles.input, { backgroundColor: theme.background, borderColor: theme.border, color: theme.text }]}
              />
              <TextInput
                value={walkPurpose}
                onChangeText={setWalkPurpose}
                placeholder={t.gate.walkInPurposePlaceholder}
                placeholderTextColor="#94A3B8"
                style={[styles.input, { backgroundColor: theme.background, borderColor: theme.border, color: theme.text }]}
              />
              <PrimaryButton label={t.gate.sendApproval} variant="navy" onPress={handleWalkIn} />
            </View>

            <Text style={[styles.sectionEyebrow, { color: theme.textSecondary }]}>
              {t.gate.todayLog} ({visitors.length})
            </Text>

            {loading ? <LoadingState /> : null}
            {!loading && visitors.length === 0 ? (
              <EmptyState title={t.society.noVisitors} />
            ) : null}

            {!loading
              ? visitors.map((v) => (
                  <View
                    key={v.id}
                    style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                    <View style={styles.topRow}>
                      <Text style={[styles.cardTitle, { color: theme.text }]}>{v.visitor_name}</Text>
                      <Text style={[styles.statusText, { color: theme.primary }]}>
                        {t.society.visitorStatus[v.status]}
                      </Text>
                    </View>
                    <Text style={[styles.meta, { color: theme.textSecondary }]}>
                      {t.tickets.flatLabel} {v.flat_number} · {v.purpose} · #{v.pass_code}
                    </Text>
                    {v.status === 'expected' ? (
                      <PrimaryButton
                        label={t.gate.markEntry}
                        onPress={() => handleStatus(v, 'entered')}
                      />
                    ) : v.status === 'entered' ? (
                      <PrimaryButton
                        label={t.gate.markExit}
                        variant="outline"
                        onPress={() => handleStatus(v, 'exited')}
                      />
                    ) : null}
                  </View>
                ))
              : null}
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
  navyCard: { borderRadius: Radius.xl, padding: Spacing.three + 2, gap: Spacing.two + 4 },
  codeInput: {
    minHeight: 58,
    backgroundColor: 'rgba(255,255,255,0.12)',
    color: '#FFFFFF',
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.three,
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 4,
    textAlign: 'center',
  },
  matchBox: { borderRadius: Radius.lg, padding: Spacing.three, gap: 8 },
  matchName: { color: '#FFFFFF', fontSize: FontSize.heading, fontWeight: '800' },
  matchMeta: { color: '#E2E8F0', fontSize: FontSize.body },
  actionRow: { flexDirection: 'row', gap: Spacing.two, marginTop: 4 },
  miniBtn: {
    flex: 1,
    minHeight: TouchTarget - 4,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniBtnText: { color: '#FFFFFF', fontSize: FontSize.body, fontWeight: '700' },
  banner: { borderRadius: Radius.md, borderWidth: 1, padding: Spacing.three },
  bannerText: { fontSize: FontSize.body, fontWeight: '700' },
  card: { borderRadius: Radius.lg, borderWidth: 1, padding: Spacing.three, gap: Spacing.two + 2 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  cardTitle: { fontSize: FontSize.bodyLarge, fontWeight: '800' },
  statusText: { fontSize: FontSize.small, fontWeight: '800' },
  meta: { fontSize: FontSize.small, fontWeight: '600' },
  input: {
    minHeight: TouchTarget,
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    fontSize: FontSize.body,
  },
  sectionEyebrow: { fontSize: 12, fontWeight: '800', letterSpacing: 0.9 },
});
