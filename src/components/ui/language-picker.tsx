import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FontSize, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { LANGUAGE_OPTIONS, useLanguage } from '@/i18n';

export function LanguagePicker() {
  const theme = useTheme();
  const { language, setLanguage, t } = useLanguage();

  return (
    <View style={styles.wrap}>
      <Text style={[styles.title, { color: theme.text }]}>{t.languages.title}</Text>
      <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
        {t.languages.subtitle}
      </Text>

      <View style={styles.list}>
        {LANGUAGE_OPTIONS.map((option) => {
          const selected = language === option.code;
          return (
            <Pressable
              key={option.code}
              onPress={() => setLanguage(option.code)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              style={({ pressed }) => [
                styles.row,
                {
                  backgroundColor: selected ? theme.primarySoft : theme.surface,
                  borderColor: selected ? theme.primary : theme.border,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}>
              <Text style={[styles.label, { color: theme.text }]}>
                {t.languages[option.labelKey]}
              </Text>
              {selected ? (
                <View style={styles.selectedWrap}>
                  <SymbolView
                    name={{
                      ios: 'checkmark.circle.fill',
                      android: 'check_circle',
                      web: 'check_circle',
                    }}
                    tintColor={theme.primary}
                    size={22}
                  />
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: Spacing.two,
  },
  title: {
    fontSize: FontSize.heading,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: FontSize.body,
    lineHeight: 22,
  },
  list: {
    gap: Spacing.two,
    marginTop: Spacing.one,
  },
  row: {
    minHeight: TouchTarget,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    paddingHorizontal: Spacing.three,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  label: {
    fontSize: FontSize.bodyLarge,
    fontWeight: '700',
    flexShrink: 1,
  },
  selectedWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
