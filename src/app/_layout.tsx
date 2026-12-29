import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { AuthProvider } from '@/context/auth-context';
import { ThemeModeProvider, useThemeMode } from '@/context/theme-context';
import { LanguageProvider } from '@/i18n';

function RootNavigator() {
  const { isDark } = useThemeMode();

  return (
    <ThemeProvider value={isDark ? DarkTheme : DefaultTheme}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="auth" />
        <Stack.Screen name="join-society" />
        <Stack.Screen name="pending-approval" />
        <Stack.Screen name="tickets/index" />
        <Stack.Screen name="tickets/[id]" />
        <Stack.Screen name="admin/index" />
        <Stack.Screen name="admin/tickets" />
        <Stack.Screen name="admin/members" />
        <Stack.Screen name="admin/content" />
        <Stack.Screen name="staff/index" />
        <Stack.Screen name="bye-laws" />
        <Stack.Screen name="gate/index" />
        <Stack.Screen name="notifications" />
        <Stack.Screen name="help" />
      </Stack>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <LanguageProvider>
      <ThemeModeProvider>
        <AuthProvider>
          <RootNavigator />
        </AuthProvider>
      </ThemeModeProvider>
    </LanguageProvider>
  );
}
