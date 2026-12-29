import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { Appearance, useColorScheme as useSystemColorScheme } from 'react-native';

export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedScheme = 'light' | 'dark';

const STORAGE_KEY = 'panchayat.themeMode';

interface ThemeContextValue {
  themeMode: ThemeMode;
  colorScheme: ResolvedScheme;
  isDark: boolean;
  setThemeMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
}

const ThemeModeContext = createContext<ThemeContextValue | null>(null);

export function ThemeModeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useSystemColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>('system');

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((saved) => {
        if (!active) return;
        if (saved === 'light' || saved === 'dark' || saved === 'system') {
          setThemeModeState(saved);
          try {
            Appearance.setColorScheme(saved === 'system' ? 'auto' : saved);
          } catch {
            // Safe fallback on platforms that ignore setColorScheme
          }
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const setThemeMode = useCallback((mode: ThemeMode) => {
    setThemeModeState(mode);
    AsyncStorage.setItem(STORAGE_KEY, mode).catch(() => {});
    try {
      Appearance.setColorScheme(mode === 'system' ? 'auto' : mode);
    } catch {
      // Safe fallback on web or unsupported environments
    }
  }, []);

  const colorScheme: ResolvedScheme =
    themeMode === 'system'
      ? systemScheme === 'dark'
        ? 'dark'
        : 'light'
      : themeMode;

  const toggleTheme = useCallback(() => {
    setThemeMode(colorScheme === 'dark' ? 'light' : 'dark');
  }, [colorScheme, setThemeMode]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      themeMode,
      colorScheme,
      isDark: colorScheme === 'dark',
      setThemeMode,
      toggleTheme,
    }),
    [themeMode, colorScheme, setThemeMode, toggleTheme]
  );

  return <ThemeModeContext.Provider value={value}>{children}</ThemeModeContext.Provider>;
}

export function useThemeMode() {
  const ctx = useContext(ThemeModeContext);
  if (!ctx) {
    throw new Error('useThemeMode must be used inside ThemeModeProvider');
  }
  return ctx;
}
