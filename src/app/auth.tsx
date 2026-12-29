import { router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/ui/primary-button';
import { ThemeToggleButton } from '@/components/ui/theme-picker';
import { FontSize, MaxContentWidth, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useTheme } from '@/hooks/use-theme';
import { useLanguage } from '@/i18n';
import { isSupabaseConfigured } from '@/lib/supabase';
import { DEMO_ACCOUNTS } from '@/types/database';

export default function AuthScreen() {
  const theme = useTheme();
  const { t } = useLanguage();
  const { signInWithEmail, signUpWithEmail, signInWithGoogle, signInDemo } = useAuth();

  const [tab, setTab] = useState<'signin' | 'signup'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async () => {
    setErrorMsg('');
    if (tab === 'signup' && !fullName.trim()) {
      setErrorMsg(t.auth.errNameRequired);
      return;
    }
    if (!email.includes('@') || password.length < 6) {
      setErrorMsg(t.auth.errEmailPassword);
      return;
    }

    setSubmitting(true);
    try {
      const result =
        tab === 'signin'
          ? await signInWithEmail(email, password)
          : await signUpWithEmail(fullName, email, password);

      if (result.error) {
        setErrorMsg(
          result.error === 'INVALID_CREDENTIALS' ? t.auth.errInvalidDemo : result.error
        );
        return;
      }

      router.replace('/');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setErrorMsg('');
    setSubmitting(true);
    try {
      const result = await signInWithGoogle();
      if (result.error === 'GOOGLE_NOT_CONFIGURED') {
        setErrorMsg(t.auth.errGoogleNotConfigured);
        return;
      }
      if (result.error) {
        setErrorMsg(result.error);
        return;
      }
      router.replace('/');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoTap = async (demoEmail: string, demoPassword: string) => {
    setErrorMsg('');
    setEmail(demoEmail);
    setPassword(demoPassword);
    setSubmitting(true);
    try {
      const result = await signInDemo(demoEmail, demoPassword);
      if (result.error) {
        setErrorMsg(t.auth.errInvalidDemo);
        return;
      }
      router.replace('/');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.inner}>
            {/* Brand Header matching screenshot */}
            <View style={styles.brandTopRow}>
              <View style={[styles.logoBox, { backgroundColor: theme.navyCard }]}>
                <Text style={styles.logoLetter}>P</Text>
              </View>
              <ThemeToggleButton />
            </View>

            <View style={styles.brandTextWrap}>
              <Text style={[styles.title, { color: theme.text }]}>{t.common.appName}</Text>
              <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                {t.common.tagline}
              </Text>
            </View>

            {/* Sign in / Create account segmented tabs */}
            <View style={[styles.segmentWrap, { backgroundColor: theme.backgroundElement }]}>
              {(
                [
                  { id: 'signin', label: t.auth.signIn },
                  { id: 'signup', label: t.auth.createAccount },
                ] as const
              ).map((item) => {
                const active = tab === item.id;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => {
                      setTab(item.id);
                      setErrorMsg('');
                    }}
                    style={[
                      styles.segmentBtn,
                      active && [styles.segmentActive, { backgroundColor: theme.surface }],
                    ]}>
                    <Text
                      style={[
                        styles.segmentText,
                        { color: active ? theme.text : theme.textSecondary },
                      ]}>
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Inputs */}
            <View style={styles.form}>
              {tab === 'signup' ? (
                <TextInput
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder={t.auth.fullNamePlaceholder}
                  placeholderTextColor="#94A3B8"
                  autoCapitalize="words"
                  style={[
                    styles.input,
                    {
                      backgroundColor: theme.surface,
                      borderColor: theme.border,
                      color: theme.text,
                    },
                  ]}
                />
              ) : null}

              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder={t.auth.emailPlaceholder}
                placeholderTextColor="#94A3B8"
                autoCapitalize="none"
                keyboardType="email-address"
                autoComplete="email"
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                    color: theme.text,
                  },
                ]}
              />

              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder={t.auth.passwordPlaceholder}
                placeholderTextColor="#94A3B8"
                secureTextEntry
                autoCapitalize="none"
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                    color: theme.text,
                  },
                ]}
              />

              {errorMsg ? (
                <Text style={[styles.errorText, { color: theme.danger }]}>{errorMsg}</Text>
              ) : null}

              {submitting ? (
                <View style={styles.loadingWrap}>
                  <ActivityIndicator size="large" color={theme.primary} />
                </View>
              ) : (
                <PrimaryButton
                  label={tab === 'signin' ? t.auth.signIn : t.auth.createAccount}
                  onPress={handleSubmit}
                  style={styles.submitBtn}
                />
              )}
            </View>

            {/* OR Divider */}
            <View style={styles.dividerRow}>
              <View style={[styles.dividerLine, { backgroundColor: theme.border }]} />
              <Text style={[styles.dividerText, { color: theme.textSecondary }]}>
                {t.common.or}
              </Text>
              <View style={[styles.dividerLine, { backgroundColor: theme.border }]} />
            </View>

            {/* Continue with Google */}
            <Pressable
              onPress={handleGoogle}
              disabled={submitting}
              style={({ pressed }) => [
                styles.googleBtn,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}>
              <Text style={[styles.googleG, { color: theme.text }]}>G</Text>
              <Text style={[styles.googleText, { color: theme.text }]}>
                {t.auth.continueGoogle}
              </Text>
            </Pressable>

            {/* Development-only Demo Accounts Card matching screenshot */}
            {__DEV__ ? (
              <View
                style={[
                  styles.demoCard,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}>
                <Text style={[styles.demoHeader, { color: theme.textSecondary }]}>
                  {t.auth.demoHeader}
                </Text>
                {!isSupabaseConfigured ? (
                  <Text style={[styles.demoSub, { color: theme.textSecondary }]}>
                    {t.auth.noSupabaseNote}
                  </Text>
                ) : null}
                <View style={styles.demoList}>
                  {DEMO_ACCOUNTS.map((acct) => {
                    const roleLabel =
                      acct.role === 'admin'
                        ? t.auth.demoAdmin
                        : acct.role === 'security'
                          ? t.auth.demoSecurity
                          : acct.role === 'staff'
                            ? t.auth.demoStaff
                            : t.auth.demoResident;
                    return (
                      <Pressable
                        key={acct.email}
                        onPress={() => handleDemoTap(acct.email, acct.password)}
                        style={({ pressed }) => [
                          styles.demoRow,
                          { opacity: pressed ? 0.65 : 1 },
                        ]}>
                        <Text style={[styles.demoRowText, { color: theme.text }]}>
                          {roleLabel} · {acct.email} / {acct.password}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <Text style={[styles.demoHint, { color: theme.textSecondary }]}>
                  {t.auth.demoHint}
                </Text>
              </View>
            ) : null}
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
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.four,
    alignItems: 'center',
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.three,
  },
  brandTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.two,
  },
  logoBox: {
    width: 60,
    height: 60,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoLetter: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '800',
  },
  brandTextWrap: {
    gap: 4,
  },
  title: {
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  subtitle: {
    fontSize: FontSize.body,
    lineHeight: 23,
    fontWeight: '500',
  },
  segmentWrap: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: Radius.md,
    marginTop: Spacing.one,
  },
  segmentBtn: {
    flex: 1,
    minHeight: TouchTarget - 6,
    borderRadius: Radius.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentActive: {
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  segmentText: {
    fontSize: FontSize.body,
    fontWeight: '700',
  },
  form: {
    gap: Spacing.two + 4,
  },
  input: {
    minHeight: TouchTarget + 2,
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    fontSize: FontSize.body,
  },
  errorText: {
    fontSize: FontSize.small,
    fontWeight: '600',
    lineHeight: 20,
  },
  loadingWrap: {
    minHeight: TouchTarget + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtn: {
    marginTop: Spacing.one,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + 4,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    fontSize: FontSize.small,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  googleBtn: {
    minHeight: TouchTarget + 2,
    borderRadius: Radius.full,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two + 2,
    paddingHorizontal: Spacing.three,
  },
  googleG: {
    fontSize: 20,
    fontWeight: '800',
  },
  googleText: {
    fontSize: FontSize.bodyLarge,
    fontWeight: '700',
  },
  demoCard: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.three,
    gap: Spacing.two,
    marginTop: Spacing.one,
  },
  demoHeader: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  demoSub: {
    fontSize: FontSize.small,
    lineHeight: 20,
  },
  demoList: {
    gap: 6,
  },
  demoRow: {
    paddingVertical: 6,
  },
  demoRowText: {
    fontSize: FontSize.body - 1,
    fontWeight: '600',
    lineHeight: 21,
  },
  demoHint: {
    fontSize: 12,
    lineHeight: 18,
  },
});
