import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FontSize, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useLanguage } from '@/i18n';
import type { Ticket } from '@/types/database';

import { StatusPill } from './status-pill';

export function TicketCard({
  ticket,
  onPress,
}: {
  ticket: Ticket;
  onPress: () => void;
}) {
  const theme = useTheme();
  const { t } = useLanguage();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
          opacity: pressed ? 0.85 : 1,
        },
      ]}>
      <View style={styles.topRow}>
        <Text style={[styles.title, { color: theme.text }]}>{ticket.title}</Text>
        <StatusPill status={ticket.status} />
      </View>

      <Text style={[styles.desc, { color: theme.textSecondary }]}>
        {ticket.description}
      </Text>

      <View style={styles.metaRow}>
        <Text style={[styles.meta, { color: theme.textSecondary }]}>
          {t.tickets.category[ticket.category]} · {t.tickets.priority[ticket.priority]} · {ticket.flat_number}
        </Text>

        {ticket.is_private ? (
          <View style={styles.inlineTag}>
            <SymbolView
              name={{ ios: 'lock.fill', android: 'lock', web: 'lock' }}
              tintColor={theme.textSecondary}
              size={14}
            />
            <Text style={[styles.meta, { color: theme.textSecondary }]}>
              {t.tickets.privateBadge}
            </Text>
          </View>
        ) : null}

        <View style={styles.inlineTag}>
          <SymbolView
            name={{ ios: 'bubble.left', android: 'chat_bubble_outline', web: 'chat_bubble_outline' }}
            tintColor={theme.textSecondary}
            size={14}
          />
          <Text style={[styles.meta, { color: theme.textSecondary }]}>
            {ticket.comment_count ?? 0}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.three,
    gap: 8,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  title: {
    flex: 1,
    fontSize: FontSize.bodyLarge,
    fontWeight: '800',
    lineHeight: 24,
  },
  desc: {
    fontSize: FontSize.body,
    lineHeight: 22,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 2,
  },
  meta: {
    fontSize: FontSize.small,
    fontWeight: '600',
  },
  inlineTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
});
