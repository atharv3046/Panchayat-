import { router, useFocusEffect } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/ui/primary-button';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/state-view';
import { FontSize, MaxContentWidth, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useTheme } from '@/hooks/use-theme';
import { useLanguage } from '@/i18n';
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '@/lib/notifications';
import type { AppNotification } from '@/types/database';

function formatWhen(iso: string) {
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

export default function NotificationsScreen() {
  const theme = useTheme();
  const { t } = useLanguage();
  const { profile, isDemoMode } = useAuth();

  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const load = useCallback(async () => {
    if (!profile) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      const rows = await listNotifications(profile, isDemoMode);
      setItems(rows);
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

  const unreadCount = items.filter((i) => !i.is_read).length;

  const handleTap = async (item: AppNotification) => {
    if (!profile || item.is_read) return;
    await markNotificationRead(item.id, profile, isDemoMode);
    setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, is_read: true } : n)));
  };

  const handleMarkAll = async () => {
    if (!profile) return;
    await markAllNotificationsRead(profile, isDemoMode);
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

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
              <Text style={[styles.title, { color: theme.text }]}>{t.notifications.title}</Text>
              <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                {t.notifications.subtitle}
              </Text>
            </View>
          </View>

          {unreadCount > 0 ? (
            <PrimaryButton
              label={`${t.notifications.markAllRead} (${unreadCount})`}
              variant="outline"
              onPress={handleMarkAll}
            />
          ) : null}

          {loading ? <LoadingState /> : null}
          {!loading && errorMsg ? <ErrorState message={errorMsg} onRetry={load} /> : null}
          {!loading && !errorMsg && items.length === 0 ? (
            <EmptyState
              title={t.notifications.emptyTitle}
              message={t.notifications.emptyMessage}
            />
          ) : null}

          {!loading && !errorMsg
            ? items.map((item) => (
                <Pressable
                  key={item.id}
                  onPress={() => handleTap(item)}
                  style={[
                    styles.card,
                    {
                      backgroundColor: item.is_read ? theme.surface : theme.primarySoft,
                      borderColor: item.is_read ? theme.border : theme.primary,
                    },
                  ]}>
                  <View style={styles.topRow}>
                    <Text style={[styles.cardTitle, { color: theme.text }]}>{item.title}</Text>
                    {!item.is_read ? (
                      <View style={[styles.newPill, { backgroundColor: theme.primary }]}>
                        <Text style={styles.newText}>{t.notifications.unreadBadge}</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={[styles.cardBody, { color: theme.textSecondary }]}>
                    {item.body}
                  </Text>
                  <Text style={[styles.whenText, { color: theme.textSecondary }]}>
                    {formatWhen(item.created_at)}
                  </Text>
                </Pressable>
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
    gap: 6,
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  cardTitle: { flex: 1, fontSize: FontSize.bodyLarge, fontWeight: '800', lineHeight: 23 },
  newPill: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: Radius.full },
  newText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  cardBody: { fontSize: FontSize.body, lineHeight: 22 },
  whenText: { fontSize: 12, fontWeight: '600', marginTop: 2 },
});
