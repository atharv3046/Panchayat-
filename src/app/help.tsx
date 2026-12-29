import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/ui/primary-button';
import { FontSize, MaxContentWidth, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useTheme } from '@/hooks/use-theme';
import { useLanguage } from '@/i18n';

export default function HelpScreen() {
  const theme = useTheme();
  const { t } = useLanguage();
  const { society } = useAuth();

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
              <Text style={[styles.title, { color: theme.text }]}>{t.help.title}</Text>
              <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                {t.help.subtitle}
              </Text>
            </View>
          </View>

          <View style={[styles.navyCard, { backgroundColor: theme.navyCard }]}>
            <Text style={styles.navyTitle}>{t.help.officeCardTitle}</Text>
            <Text style={styles.navyBody}>{society?.name ?? t.common.appName}</Text>
            <Text style={styles.navyMuted}>{t.help.officeHours}</Text>
            <Text style={styles.navyMuted}>{t.help.committeePhone}</Text>
            <Text style={styles.navyMuted}>{t.help.committeeEmail}</Text>

            <View style={styles.btnGap}>
              <PrimaryButton
                label={t.help.callBtn}
                onPress={() =>
                  Linking.openURL(`tel:${t.help.committeePhone.replace(/[^0-9+]/g, '')}`).catch(() => {})
                }
              />
              <PrimaryButton
                label={t.help.emailBtn}
                variant="outline"
                onPress={() =>
                  Linking.openURL(`mailto:${t.help.committeeEmail}`).catch(() => {})
                }
              />
            </View>
          </View>

          <View
            style={[
              styles.tipCard,
              { backgroundColor: theme.warningSoft, borderColor: theme.warning },
            ]}>
            <Text style={[styles.tipTitle, { color: theme.text }]}>{t.help.tipTitle}</Text>
            <Text style={[styles.tipBody, { color: theme.textSecondary }]}>{t.help.tipBody}</Text>
          </View>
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
  navyCard: { borderRadius: Radius.xl, padding: Spacing.four, gap: 8 },
  navyTitle: { color: '#FDBA74', fontSize: 13, fontWeight: '800', letterSpacing: 0.8 },
  navyBody: { color: '#FFFFFF', fontSize: FontSize.heading, fontWeight: '800' },
  navyMuted: { color: '#CBD5E1', fontSize: FontSize.body, lineHeight: 23 },
  btnGap: { gap: Spacing.two, marginTop: Spacing.two },
  tipCard: { borderRadius: Radius.lg, borderWidth: 1, padding: Spacing.three, gap: 6 },
  tipTitle: { fontSize: FontSize.bodyLarge, fontWeight: '800' },
  tipBody: { fontSize: FontSize.body, lineHeight: 23 },
});
