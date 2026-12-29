import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FontSize, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useThemeMode, type ThemeMode } from '@/context/theme-context';
import { useTheme } from '@/hooks/use-theme';
import { useLanguage } from '@/i18n';

export function ThemePicker() {
  const theme = useTheme();
  const { themeMode, setThemeMode } = useThemeMode();
  const { t } = useLanguage();

  const options: {
    id: ThemeMode;
    label: string;
    ios: 'circle.lefthalf.filled' | 'sun.max.fill' | 'moon.fill';
    android: 'settings_brightness' | 'light_mode' | 'dark_mode';
  }[] = [
    {
      id: 'system',
      label: t.appearance.system,
      ios: 'circle.lefthalf.filled',
      android: 'settings_brightness',
    },
    {
      id: 'light',
      label: t.appearance.light,
      ios: 'sun.max.fill',
      android: 'light_mode',
    },
    {
      id: 'dark',
      label: t.appearance.dark,
      ios: 'moon.fill',
      android: 'dark_mode',
    },
  ];

  return (
    <View style={styles.wrap}>
      <Text style={[styles.title, { color: theme.text }]}>{t.appearance.title}</Text>
      <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
        {t.appearance.subtitle}
      </Text>

      <View
        style={[
          styles.segment,
          { backgroundColor: theme.backgroundElement, borderColor: theme.border },
        ]}>
        {options.map((opt) => {
          const active = themeMode === opt.id;
          return (
            <Pressable
              key={opt.id}
              onPress={() => setThemeMode(opt.id)}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              style={({ pressed }) => [
                styles.option,
                active && [styles.activeOption, { backgroundColor: theme.primary }],
                pressed ? { opacity: 0.85 } : null,
              ]}>
              <SymbolView
                name={{ ios: opt.ios, android: opt.android, web: opt.android }}
                tintColor={active ? theme.primaryText : theme.textSecondary}
                size={20}
              />
              <Text
                style={[
                  styles.label,
                  { color: active ? theme.primaryText : theme.text },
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

/** Compact circular sun/moon button for quick one-tap switching. */
export function ThemeToggleButton() {
  const theme = useTheme();
  const { isDark, toggleTheme } = useThemeMode();
  const { t } = useLanguage();

  return (
    <Pressable
      onPress={toggleTheme}
      accessibilityRole="button"
      accessibilityLabel={isDark ? t.appearance.switchToLight : t.appearance.switchToDark}
      style={({ pressed }) => [
        styles.toggleBtn,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
          opacity: pressed ? 0.8 : 1,
        },
      ]}>
      <SymbolView
        name={{
          ios: isDark ? 'sun.max.fill' : 'moon.fill',
          android: isDark ? 'light_mode' : 'dark_mode',
          web: isDark ? 'light_mode' : 'dark_mode',
        }}
        tintColor={isDark ? '#FBBF24' : theme.text}
        size={22}
      />
    </Pressable>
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
  segment: {
    flexDirection: 'row',
    padding: 5,
    borderRadius: Radius.lg,
    borderWidth: 1,
    gap: 6,
    marginTop: Spacing.one,
  },
  option: {
    flex: 1,
    minHeight: TouchTarget,
    borderRadius: Radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 8,
  },
  activeOption: {
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  label: {
    fontSize: FontSize.body - 1,
    fontWeight: '700',
  },
  toggleBtn: {
    width: TouchTarget - 2,
    height: TouchTarget - 2,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
