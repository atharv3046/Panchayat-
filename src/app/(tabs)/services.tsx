import { useFocusEffect } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ScreenShell } from '@/components/ui/screen-shell';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/state-view';
import { FontSize, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useTheme } from '@/hooks/use-theme';
import { useLanguage } from '@/i18n';
import { listProviders } from '@/lib/admin';
import type { ServiceProvider } from '@/types/database';

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? '')
    .join('')
    .toUpperCase();
}

export default function ServicesScreen() {
  const theme = useTheme();
  const { t } = useLanguage();
  const { profile, isDemoMode } = useAuth();

  const [providers, setProviders] = useState<ServiceProvider[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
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
      const rows = await listProviders(profile.society_id, isDemoMode);
      setProviders(rows);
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

  const categories = useMemo(() => {
    const unique = Array.from(new Set(providers.map((p) => p.category)));
    return ['All', ...unique];
  }, [providers]);

  const filtered = useMemo(
    () =>
      selectedCategory === 'All'
        ? providers
        : providers.filter((p) => p.category === selectedCategory),
    [providers, selectedCategory]
  );

  const handleCall = (phone: string) => {
    Linking.openURL(`tel:${phone.replace(/[^0-9+]/g, '')}`).catch(() => {});
  };

  return (
    <ScreenShell>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>{t.services.title}</Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          {t.services.subtitle}
        </Text>
      </View>

      {/* Category Chips matching screenshot */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
        {categories.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <Pressable
              key={cat}
              onPress={() => setSelectedCategory(cat)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? theme.navyCard : theme.surface,
                  borderColor: active ? theme.navyCard : theme.border,
                },
              ]}>
              <Text style={[styles.chipText, { color: active ? '#FFFFFF' : theme.text }]}>
                {cat === 'All' ? t.services.allChip : cat}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {loading ? <LoadingState /> : null}
      {!loading && errorMsg ? <ErrorState message={errorMsg} onRetry={load} /> : null}
      {!loading && !errorMsg && filtered.length === 0 ? (
        <EmptyState title={t.services.emptyTitle} message={t.services.emptyMessage} />
      ) : null}

      {!loading && !errorMsg && filtered.length > 0 ? (
        <View style={styles.list}>
          {filtered.map((item) => (
            <View
              key={item.id}
              style={[
                styles.card,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <View style={[styles.avatar, { backgroundColor: theme.primarySoft }]}>
                <Text style={[styles.avatarText, { color: theme.primary }]}>
                  {getInitials(item.name)}
                </Text>
              </View>

              <View style={styles.copy}>
                <Text style={[styles.name, { color: theme.text }]}>{item.name}</Text>
                <Text style={[styles.meta, { color: theme.textSecondary }]}>
                  {item.category} · {item.price_label}
                </Text>
                <View style={styles.ratingRow}>
                  <SymbolView
                    name={{ ios: 'star.fill', android: 'star', web: 'star' }}
                    tintColor="#F59E0B"
                    size={16}
                  />
                  <Text style={[styles.ratingText, { color: theme.text }]}>
                    {Number(item.rating).toFixed(1)}
                  </Text>
                </View>
              </View>

              <Pressable
                onPress={() => handleCall(item.phone)}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.callPill,
                  { backgroundColor: theme.primary, opacity: pressed ? 0.85 : 1 },
                ]}>
                <SymbolView
                  name={{ ios: 'phone.fill', android: 'call', web: 'call' }}
                  tintColor="#FFFFFF"
                  size={16}
                />
                <Text style={styles.callText}>{t.services.callButton}</Text>
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  header: { gap: 4 },
  title: { fontSize: 30, fontWeight: '800', letterSpacing: -0.4 },
  subtitle: { fontSize: FontSize.body, lineHeight: 24 },
  chipRow: { gap: Spacing.two },
  chip: {
    minHeight: 44,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: Radius.full,
    borderWidth: 1,
    justifyContent: 'center',
  },
  chipText: { fontSize: FontSize.body, fontWeight: '700' },
  list: { gap: Spacing.two + 4 },
  card: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + 4,
  },
  avatar: {
    width: 58,
    height: 58,
    borderRadius: Radius.md + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 20, fontWeight: '800' },
  copy: { flex: 1, gap: 3 },
  name: { fontSize: FontSize.bodyLarge, fontWeight: '800', lineHeight: 23 },
  meta: { fontSize: FontSize.small, fontWeight: '600', lineHeight: 19 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  ratingText: { fontSize: FontSize.small, fontWeight: '800' },
  callPill: {
    minHeight: TouchTarget - 4,
    paddingHorizontal: 16,
    borderRadius: Radius.full,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  callText: { color: '#FFFFFF', fontSize: FontSize.body, fontWeight: '700' },
});
