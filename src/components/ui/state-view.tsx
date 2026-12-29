import { SymbolView } from 'expo-symbols';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { FontSize, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useLanguage } from '@/i18n';

import { PrimaryButton } from './primary-button';

export type ScreenMode = 'normal' | 'loading' | 'empty' | 'error';

export function LoadingState({ message }: { message?: string }) {
  const theme = useTheme();
  const { t } = useLanguage();

  return (
    <View
      style={[
        styles.box,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}>
      <ActivityIndicator size="large" color={theme.primary} />
      <Text style={[styles.title, { color: theme.text }]}>
        {message ?? t.common.loading}
      </Text>
    </View>
  );
}

export function EmptyState({
  title,
  message,
  actionLabel,
  onAction,
}: {
  title?: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const theme = useTheme();
  const { t } = useLanguage();

  return (
    <View
      style={[
        styles.box,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}>
      <View style={[styles.iconCircle, { backgroundColor: theme.backgroundElement }]}>
        <SymbolView
          name={{ ios: 'tray', android: 'inbox', web: 'inbox' }}
          tintColor={theme.textSecondary}
          size={28}
        />
      </View>
      <Text style={[styles.title, { color: theme.text }]}>
        {title ?? t.common.emptyTitle}
      </Text>
      <Text style={[styles.message, { color: theme.textSecondary }]}>
        {message ?? t.common.emptyMessage}
      </Text>
      {actionLabel && onAction ? (
        <PrimaryButton label={actionLabel} onPress={onAction} style={styles.actionBtn} />
      ) : null}
    </View>
  );
}

export function ErrorState({
  title,
  message,
  onRetry,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
}) {
  const theme = useTheme();
  const { t } = useLanguage();

  return (
    <View
      style={[
        styles.box,
        { backgroundColor: theme.dangerSoft, borderColor: theme.danger },
      ]}>
      <View style={[styles.iconCircle, { backgroundColor: theme.surface }]}>
        <SymbolView
          name={{ ios: 'exclamationmark.circle', android: 'error_outline', web: 'error_outline' }}
          tintColor={theme.danger}
          size={28}
        />
      </View>
      <Text style={[styles.title, { color: theme.text }]}>
        {title ?? t.common.errorTitle}
      </Text>
      <Text style={[styles.message, { color: theme.textSecondary }]}>
        {message ?? t.common.errorMessage}
      </Text>
      {onRetry ? (
        <PrimaryButton label={t.common.retry} onPress={onRetry} style={styles.actionBtn} />
      ) : null}
    </View>
  );
}

/** Small bar used in Phase 1 so you can test loading/empty/error states on every screen. */
export function StatePreviewBar({
  mode,
  onChange,
}: {
  mode: ScreenMode;
  onChange: (next: ScreenMode) => void;
}) {
  const theme = useTheme();
  const { t } = useLanguage();

  const options: { id: ScreenMode; label: string }[] = [
    { id: 'normal', label: t.common.stateNormal },
    { id: 'loading', label: t.common.stateLoading },
    { id: 'empty', label: t.common.stateEmpty },
    { id: 'error', label: t.common.stateError },
  ];

  return (
    <View style={styles.previewWrap}>
      <Text style={[styles.previewLabel, { color: theme.textSecondary }]}>
        {t.common.previewStates}
      </Text>
      <View style={styles.previewRow}>
        {options.map((opt) => {
          const active = mode === opt.id;
          return (
            <Pressable
              key={opt.id}
              onPress={() => onChange(opt.id)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? theme.navyCard : theme.surface,
                  borderColor: active ? theme.navyCard : theme.border,
                },
              ]}>
              <Text
                style={[
                  styles.chipText,
                  { color: active ? theme.navyCardText : theme.text },
                ]}>
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.four,
    alignItems: 'center',
    gap: Spacing.two + 2,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: FontSize.bodyLarge,
    fontWeight: '700',
    textAlign: 'center',
  },
  message: {
    fontSize: FontSize.body,
    lineHeight: 24,
    textAlign: 'center',
  },
  actionBtn: {
    alignSelf: 'stretch',
    marginTop: Spacing.one,
  },
  previewWrap: {
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
  previewLabel: {
    fontSize: FontSize.small,
    fontWeight: '600',
  },
  previewRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  chip: {
    minHeight: TouchTarget - 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: {
    fontSize: FontSize.small,
    fontWeight: '700',
  },
});
