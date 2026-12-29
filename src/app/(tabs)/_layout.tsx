import { Redirect } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import AppTabs from '@/components/app-tabs';
import { useAuth } from '@/context/auth-context';
import { useTheme } from '@/hooks/use-theme';

export default function TabsLayout() {
  const theme = useTheme();
  const { isReady, onboardingDone, profile } = useAuth();

  if (!isReady) {
    return (
      <View style={[styles.loader, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  if (!onboardingDone) {
    return <Redirect href="/onboarding" />;
  }

  if (!profile) {
    return <Redirect href="/auth" />;
  }

  if (!profile.society_id) {
    return <Redirect href="/join-society" />;
  }

  if (profile.approval_status !== 'approved') {
    return <Redirect href="/pending-approval" />;
  }

  return <AppTabs />;
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
