import {
  Tabs,
  TabList,
  TabTrigger,
  TabSlot,
  TabTriggerSlotProps,
  TabListProps,
} from 'expo-router/ui';
import type { ComponentPropsWithRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FontSize, MaxContentWidth, Radius, Spacing, TouchTarget } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useLanguage } from '@/i18n';

export default function AppTabs() {
  const { t } = useLanguage();

  return (
    <Tabs>
      <TabSlot style={{ height: '100%' }} />
      <TabList asChild>
        <CustomTabList>
          <TabTrigger name="home" href="/" asChild>
            <TabButton>{t.tabs.home}</TabButton>
          </TabTrigger>
          <TabTrigger name="ai-chat" href="/ai-chat" asChild>
            <TabButton>{t.tabs.aiChat}</TabButton>
          </TabTrigger>
          <TabTrigger name="services" href="/services" asChild>
            <TabButton>{t.tabs.services}</TabButton>
          </TabTrigger>
          <TabTrigger name="society" href="/society" asChild>
            <TabButton>{t.tabs.society}</TabButton>
          </TabTrigger>
          <TabTrigger name="profile" href="/profile" asChild>
            <TabButton>{t.tabs.profile}</TabButton>
          </TabTrigger>
        </CustomTabList>
      </TabList>
    </Tabs>
  );
}

export function TabButton({ children, isFocused, ref, ...props }: TabTriggerSlotProps) {
  const colors = useTheme();

  return (
    <Pressable
      {...props}
      ref={ref as ComponentPropsWithRef<typeof Pressable>['ref']}
      style={({ pressed }) => pressed && styles.pressed}>
      <View
        style={[
          styles.tabButtonView,
          { backgroundColor: isFocused ? colors.primary : 'transparent' },
        ]}>
        <Text
          style={[
            styles.tabButtonText,
            { color: isFocused ? colors.primaryText : colors.textSecondary },
          ]}>
          {children}
        </Text>
      </View>
    </Pressable>
  );
}

export function CustomTabList(props: TabListProps) {
  const colors = useTheme();

  return (
    <View style={styles.tabListContainer}>
      <View
        {...props}
        style={[
          styles.innerContainer,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}>
        {props.children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tabListContainer: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    padding: Spacing.two,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
  },
  innerContainer: {
    padding: 6,
    borderRadius: Radius.xl,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexGrow: 1,
    gap: 4,
    maxWidth: MaxContentWidth,
  },
  pressed: {
    opacity: 0.8,
  },
  tabButtonView: {
    minHeight: TouchTarget - 6,
    paddingHorizontal: 12,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabButtonText: {
    fontSize: FontSize.small,
    fontWeight: '700',
  },
});
