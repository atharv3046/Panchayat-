import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { LanguagePicker } from '@/components/ui/language-picker';
import { ScreenShell } from '@/components/ui/screen-shell';
import { ThemePicker } from '@/components/ui/theme-picker';
import { FontSize, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useTheme } from '@/hooks/use-theme';
import { useLanguage } from '@/i18n';

export default function ProfileScreen() {
  const theme = useTheme();
  const { t } = useLanguage();
  const { profile, society, signOut } = useAuth();

  const initial = (profile?.full_name?.[0] ?? profile?.email?.[0] ?? 'P').toUpperCase();
  const roleLabel = t.roles[profile?.role ?? 'resident'].toUpperCase();

  const menuItems = [
    ...(profile?.role === 'admin'
      ? [
          {
            title: t.admin.dashboardTitle,
            sub: t.admin.dashboardSub,
            icon: 'dashboard' as const,
            ios: 'square.grid.2x2' as const,
            onPress: () => router.push('/admin'),
          },
        ]
      : []),
    ...(profile?.role === 'security' || profile?.role === 'admin'
      ? [
          {
            title: t.gate.title,
            sub: t.gate.subtitle,
            icon: 'verified_user' as const,
            ios: 'qrcode.viewfinder' as const,
            onPress: () => router.push('/gate'),
          },
        ]
      : []),
    ...(profile?.role === 'staff'
      ? [
          {
            title: t.staff.title,
            sub: t.staff.subtitle,
            icon: 'work' as const,
            ios: 'briefcase' as const,
            onPress: () => router.push('/staff'),
          },
        ]
      : []),
    {
      title: t.profile.menuTickets,
      sub: t.profile.menuTicketsSub,
      icon: 'forum' as const,
      ios: 'doc.text' as const,
      onPress: () => router.push('/tickets'),
    },
    {
      title: t.profile.menuByeLaws,
      sub: t.profile.menuByeLawsSub,
      icon: 'gavel' as const,
      ios: 'book' as const,
      onPress: () => router.push('/bye-laws'),
    },
    {
      title: t.profile.menuNotifications,
      sub: t.profile.menuNotificationsSub,
      icon: 'notifications' as const,
      ios: 'bell' as const,
      onPress: () => router.push('/notifications'),
    },
    {
      title: t.profile.menuHelp,
      sub: t.profile.menuHelpSub,
      icon: 'help_outline' as const,
      ios: 'questionmark.circle' as const,
      onPress: () => router.push('/help'),
    },
  ];

  const handleLogout = async () => {
    await signOut();
    router.replace('/auth');
  };

  return (
    <ScreenShell>
      {/* Centered avatar header matching screenshot */}
      <View style={styles.hero}>
        <View style={[styles.avatar, { backgroundColor: theme.navyCard }]}>
          <Text style={styles.avatarLetter}>{initial}</Text>
        </View>
        <Text style={[styles.name, { color: theme.text }]}>
          {profile?.full_name || t.common.appName}
        </Text>
        <Text style={[styles.email, { color: theme.textSecondary }]}>
          {profile?.email ?? ''}
        </Text>
        <View style={[styles.rolePill, { backgroundColor: theme.primarySoft }]}>
          <View style={[styles.roleDot, { backgroundColor: theme.primary }]} />
          <Text style={[styles.roleText, { color: theme.primary }]}>{roleLabel}</Text>
        </View>
        {society ? (
          <Text style={[styles.societyMeta, { color: theme.textSecondary }]}>
            {t.profile.societyLabel}: {society.name}
            {profile?.flat_number ? ` · ${t.profile.flatLabel} ${profile.flat_number}` : ''}
          </Text>
        ) : null}
      </View>

      {/* Grouped white list card matching screenshot */}
      <View
        style={[
          styles.menuCard,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}>
        {menuItems.map((item, idx) => (
          <Pressable
            key={item.title}
            onPress={item.onPress}
            style={({ pressed }) => [
              styles.menuRow,
              idx < menuItems.length - 1 && {
                borderBottomWidth: StyleSheet.hairlineWidth,
                borderBottomColor: theme.border,
              },
              pressed ? { opacity: 0.7 } : null,
            ]}>
            <View style={[styles.iconBox, { backgroundColor: theme.backgroundElement }]}>
              <SymbolView
                name={{ ios: item.ios, android: item.icon, web: item.icon }}
                tintColor={theme.text}
                size={20}
              />
            </View>
            <View style={styles.menuCopy}>
              <Text style={[styles.menuTitle, { color: theme.text }]}>{item.title}</Text>
              <Text style={[styles.menuSub, { color: theme.textSecondary }]}>{item.sub}</Text>
            </View>
            <SymbolView
              name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
              tintColor={theme.textSecondary}
              size={20}
            />
          </Pressable>
        ))}
      </View>

      {/* Log out button matching screenshot */}
      <Pressable
        onPress={handleLogout}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.logoutBtn,
          {
            backgroundColor: theme.surface,
            borderColor: theme.border,
            opacity: pressed ? 0.8 : 1,
          },
        ]}>
        <SymbolView
          name={{ ios: 'rectangle.portrait.and.arrow.right', android: 'logout', web: 'logout' }}
          tintColor={theme.danger}
          size={20}
        />
        <Text style={[styles.logoutText, { color: theme.danger }]}>{t.profile.logout}</Text>
      </Pressable>

      {/* Light / Dark / System theme picker */}
      <ThemePicker />

      {/* Language switcher */}
      <LanguagePicker />

      <Text style={[styles.versionText, { color: theme.textSecondary }]}>
        {t.profile.versionLabel}
      </Text>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  hero: {
    alignItems: 'center',
    gap: 6,
    paddingTop: Spacing.two,
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  avatarLetter: {
    color: '#FFFFFF',
    fontSize: 36,
    fontWeight: '800',
  },
  name: {
    fontSize: 26,
    fontWeight: '800',
    textAlign: 'center',
  },
  email: {
    fontSize: FontSize.body,
    fontWeight: '500',
    textAlign: 'center',
  },
  rolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: Radius.full,
    marginTop: 4,
  },
  roleDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  roleText: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  societyMeta: {
    fontSize: FontSize.small,
    marginTop: 4,
    textAlign: 'center',
  },
  menuCard: {
    borderRadius: Radius.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  menuRow: {
    minHeight: TouchTarget + 16,
    paddingHorizontal: Spacing.three,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuCopy: {
    flex: 1,
    gap: 2,
  },
  menuTitle: {
    fontSize: FontSize.bodyLarge,
    fontWeight: '700',
  },
  menuSub: {
    fontSize: FontSize.small,
  },
  logoutBtn: {
    minHeight: TouchTarget + 4,
    borderRadius: Radius.lg,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  logoutText: {
    fontSize: FontSize.bodyLarge,
    fontWeight: '700',
  },
  versionText: {
    fontSize: FontSize.small,
    textAlign: 'center',
  },
});
