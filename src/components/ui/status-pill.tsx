import { StyleSheet, Text, View } from 'react-native';

import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useLanguage } from '@/i18n';
import type { TicketStatus } from '@/types/database';

export function StatusPill({ status }: { status: TicketStatus }) {
  const theme = useTheme();
  const { t } = useLanguage();

  const palette: Record<TicketStatus, { bg: string; fg: string }> = {
    open: { bg: theme.warningSoft, fg: theme.warning },
    assigned: { bg: theme.infoSoft, fg: theme.info },
    in_progress: { bg: theme.primarySoft, fg: theme.primary },
    resolved: { bg: theme.successSoft, fg: theme.success },
  };

  return (
    <View style={[styles.pill, { backgroundColor: palette[status].bg }]}>
      <Text style={[styles.label, { color: palette[status].fg }]}>
        {t.tickets.status[status].toUpperCase()}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: Radius.full,
    alignSelf: 'flex-start',
  },
  label: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
});
