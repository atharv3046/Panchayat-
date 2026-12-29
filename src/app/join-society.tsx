import { router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/ui/primary-button';
import { FontSize, MaxContentWidth, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useTheme } from '@/hooks/use-theme';
import { useLanguage } from '@/i18n';

export default function JoinSocietyScreen() {
  const theme = useTheme();
  const { t } = useLanguage();
  const { joinSociety, signOut } = useAuth();

  const [inviteCode, setInviteCode] = useState('');
  const [flatNumber, setFlatNumber] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleJoin = async () => {
    setErrorMsg('');
    if (!inviteCode.trim() || !flatNumber.trim()) {
      setErrorMsg(t.joinSociety.errRequired);
      return;
    }

    setSubmitting(true);
    try {
      const result = await joinSociety(inviteCode, flatNumber);
      if (result.error) {
        setErrorMsg(result.error);
        return;
      }
      router.replace('/pending-approval');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.inner}>
            <View style={[styles.logoBox, { backgroundColor: theme.navyCard }]}>
              <Text style={styles.logoLetter}>P</Text>
            </View>

            <View style={styles.header}>
              <Text style={[styles.title, { color: theme.text }]}>{t.joinSociety.title}</Text>
              <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                {t.joinSociety.subtitle}
              </Text>
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: theme.text }]}>
                {t.joinSociety.inviteCodeLabel}
              </Text>
              <TextInput
                value={inviteCode}
                onChangeText={setInviteCode}
                placeholder={t.joinSociety.inviteCodePlaceholder}
                placeholderTextColor="#94A3B8"
                autoCapitalize="characters"
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                    color: theme.text,
                  },
                ]}
              />
            </View>

            <View style={styles.field}>
              <Text style={[styles.label, { color: theme.text }]}>{t.joinSociety.flatLabel}</Text>
              <TextInput
                value={flatNumber}
                onChangeText={setFlatNumber}
                placeholder={t.joinSociety.flatPlaceholder}
                placeholderTextColor="#94A3B8"
                autoCapitalize="characters"
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                    color: theme.text,
                  },
                ]}
              />
            </View>

            <Text style={[styles.helper, { color: theme.textSecondary }]}>
              {t.joinSociety.helper}
            </Text>

            {errorMsg ? (
              <Text style={[styles.errorText, { color: theme.danger }]}>{errorMsg}</Text>
            ) : null}

            {submitting ? (
              <ActivityIndicator size="large" color={theme.primary} />
            ) : (
              <PrimaryButton label={t.joinSociety.submit} onPress={handleJoin} />
            )}

            <PrimaryButton
              label={t.joinSociety.logout}
              variant="outline"
              onPress={async () => {
                await signOut();
                router.replace('/auth');
              }}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    padding: Spacing.four,
    alignItems: 'center',
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.three,
  },
  logoBox: {
    width: 54,
    height: 54,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoLetter: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: '800',
  },
  header: {
    gap: 6,
  },
  title: {
    fontSize: FontSize.title,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: FontSize.body,
    lineHeight: 24,
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: FontSize.body,
    fontWeight: '700',
  },
  input: {
    minHeight: TouchTarget + 2,
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    fontSize: FontSize.body,
  },
  helper: {
    fontSize: FontSize.small,
    lineHeight: 20,
  },
  errorText: {
    fontSize: FontSize.small,
    fontWeight: '600',
  },
});
