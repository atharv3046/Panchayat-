import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/ui/primary-button';
import { FontSize, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useTheme } from '@/hooks/use-theme';
import { useLanguage } from '@/i18n';

export default function PendingApprovalScreen() {
  const theme = useTheme();
  const { t } = useLanguage();
  const { profile, society, refreshProfile, signOut } = useAuth();
  const [checking, setChecking] = useState(false);

  const handleCheck = async () => {
    setChecking(true);
    try {
      await refreshProfile();
      router.replace('/');
    } finally {
      setChecking(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <View style={styles.container}>
        <View style={[styles.card, { backgroundColor: theme.navyCard }]}>
          <View style={[styles.iconCircle, { backgroundColor: theme.navyCardSurface }]}>
            <SymbolView
              name={{ ios: 'clock.fill', android: 'hourglass_empty', web: 'hourglass_empty' }}
              tintColor={theme.primary}
              size={32}
            />
          </View>
          <Text style={[styles.title, { color: theme.navyCardText }]}>
            {t.joinSociety.pendingTitle}
          </Text>
          <Text style={[styles.body, { color: theme.navyCardMuted }]}>
            {t.joinSociety.pendingBody}
          </Text>

          {society || profile?.flat_number ? (
            <View style={[styles.metaBox, { backgroundColor: theme.navyCardSurface }]}>
              <Text style={[styles.metaText, { color: theme.navyCardText }]}>
                {society?.name ?? ''} {profile?.flat_number ? `· ${profile.flat_number}` : ''}
              </Text>
            </View>
          ) : null}
        </View>

        <PrimaryButton
          label={checking ? t.common.loading : t.joinSociety.checkStatus}
          onPress={handleCheck}
          disabled={checking}
        />
        <PrimaryButton
          label={t.joinSociety.logout}
          variant="outline"
          onPress={async () => {
            await signOut();
            router.replace('/auth');
          }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
  },
  container: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.three,
  },
  card: {
    borderRadius: Radius.xl,
    padding: Spacing.four,
    gap: Spacing.three,
    alignItems: 'center',
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: FontSize.title,
    fontWeight: '800',
    textAlign: 'center',
  },
  body: {
    fontSize: FontSize.bodyLarge,
    lineHeight: 26,
    textAlign: 'center',
  },
  metaBox: {
    paddingHorizontal: Spacing.three,
    paddingVertical: 10,
    borderRadius: Radius.full,
  },
  metaText: {
    fontSize: FontSize.body,
    fontWeight: '700',
  },
});
