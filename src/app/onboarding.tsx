import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LanguagePicker } from '@/components/ui/language-picker';
import { PrimaryButton } from '@/components/ui/primary-button';
import { ThemeToggleButton } from '@/components/ui/theme-picker';
import { FontSize, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useTheme } from '@/hooks/use-theme';
import { useLanguage } from '@/i18n';

export default function OnboardingScreen() {
  const theme = useTheme();
  const { t } = useLanguage();
  const { completeOnboarding } = useAuth();
  const [step, setStep] = useState(0);

  const slides = [
    {
      title: t.onboarding.slide1Title,
      body: t.onboarding.slide1Body,
      icon: 'forum' as const,
      ios: 'sparkles' as const,
    },
    {
      title: t.onboarding.slide2Title,
      body: t.onboarding.slide2Body,
      icon: 'gavel' as const,
      ios: 'exclamationmark.bubble.fill' as const,
    },
    {
      title: t.onboarding.slide3Title,
      body: t.onboarding.slide3Body,
      icon: 'apartment' as const,
      ios: 'building.2.fill' as const,
    },
  ];

  const finish = async () => {
    await completeOnboarding();
    router.replace('/auth');
  };

  const isLast = step === slides.length - 1;
  const current = slides[step];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.inner}>
          <View style={styles.topRow}>
            <View style={[styles.logoBox, { backgroundColor: theme.navyCard }]}>
              <Text style={styles.logoLetter}>P</Text>
            </View>
            <View style={styles.topActions}>
              <ThemeToggleButton />
              <Pressable onPress={finish} hitSlop={10}>
                <Text style={[styles.skipText, { color: theme.textSecondary }]}>
                  {t.common.skip}
                </Text>
              </Pressable>
            </View>
          </View>

          <View style={[styles.heroCard, { backgroundColor: theme.navyCard }]}>
            <View style={[styles.iconCircle, { backgroundColor: theme.navyCardSurface }]}>
              <SymbolView
                name={{ ios: current.ios, android: current.icon, web: current.icon }}
                tintColor={theme.primary}
                size={34}
              />
            </View>
            <Text style={[styles.slideTitle, { color: theme.navyCardText }]}>{current.title}</Text>
            <Text style={[styles.slideBody, { color: theme.navyCardMuted }]}>{current.body}</Text>

            <View style={styles.dots}>
              {slides.map((_, idx) => (
                <View
                  key={idx}
                  style={[
                    styles.dot,
                    {
                      backgroundColor: idx === step ? theme.primary : theme.navyCardSurface,
                      width: idx === step ? 28 : 10,
                    },
                  ]}
                />
              ))}
            </View>
          </View>

          {/* Language choice right inside onboarding */}
          <LanguagePicker />

          <View style={styles.btnRow}>
            {step > 0 ? (
              <PrimaryButton
                label={t.common.back}
                variant="outline"
                onPress={() => setStep((s) => s - 1)}
                style={styles.flexBtn}
              />
            ) : null}
            <PrimaryButton
              label={isLast ? t.onboarding.getStarted : t.common.next}
              onPress={isLast ? finish : () => setStep((s) => s + 1)}
              style={styles.flexBtn}
            />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  scroll: {
    padding: Spacing.four,
    alignItems: 'center',
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.four,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + 4,
  },
  logoBox: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoLetter: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
  },
  skipText: {
    fontSize: FontSize.body,
    fontWeight: '600',
  },
  heroCard: {
    borderRadius: Radius.xl,
    padding: Spacing.four,
    gap: Spacing.three,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slideTitle: {
    fontSize: FontSize.title,
    fontWeight: '800',
    lineHeight: 34,
  },
  slideBody: {
    fontSize: FontSize.bodyLarge,
    lineHeight: 26,
  },
  dots: {
    flexDirection: 'row',
    gap: 8,
    marginTop: Spacing.one,
  },
  dot: {
    height: 10,
    borderRadius: Radius.full,
  },
  btnRow: {
    flexDirection: 'row',
    gap: Spacing.two + 4,
  },
  flexBtn: {
    flex: 1,
  },
});
