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
import { listByeLaws } from '@/lib/admin';
import type { ByeLaw } from '@/types/database';

export default function ByeLawsViewerScreen() {
  const theme = useTheme();
  const { t } = useLanguage();
  const { profile, isDemoMode } = useAuth();

  const [laws, setLaws] = useState<ByeLaw[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const load = useCallback(async () => {
    if (!profile?.society_id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      const rows = await listByeLaws(profile.society_id, isDemoMode);
      setLaws(rows);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.errorMessage);
    } finally {
      setLoading(false);
    }
  }, [isDemoMode, profile?.society_id, t.common.errorMessage]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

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
              <Text style={[styles.title, { color: theme.text }]}>{t.byeLaws.title}</Text>
              <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                {t.byeLaws.subtitle}
              </Text>
            </View>
          </View>

          {loading ? <LoadingState /> : null}
          {!loading && errorMsg ? <ErrorState message={errorMsg} onRetry={load} /> : null}
          {!loading && !errorMsg && laws.length === 0 ? (
            <EmptyState title={t.byeLaws.emptyTitle} message={t.byeLaws.emptyMessage} />
          ) : null}

          {!loading && !errorMsg
            ? laws.map((law) => (
                <View
                  key={law.id}
                  style={[
                    styles.card,
                    { backgroundColor: theme.surface, borderColor: theme.border },
                  ]}>
                  <View style={[styles.clausePill, { backgroundColor: theme.primarySoft }]}>
                    <Text style={[styles.clauseText, { color: theme.primary }]}>
                      {law.clause_number}
                    </Text>
                  </View>
                  <Text style={[styles.cardTitle, { color: theme.text }]}>{law.title}</Text>
                  <Text style={[styles.cardBody, { color: theme.textSecondary }]}>
                    {law.content}
                  </Text>
                </View>
              ))
            : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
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
  card: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.three,
    gap: 8,
  },
  clausePill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: Radius.full,
  },
  clauseText: { fontSize: 12, fontWeight: '800' },
  cardTitle: { fontSize: FontSize.bodyLarge, fontWeight: '800' },
  cardBody: { fontSize: FontSize.body, lineHeight: 24 },
});
