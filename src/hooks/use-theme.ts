import { Colors } from '@/constants/theme';
import { useThemeMode } from '@/context/theme-context';

export function useTheme() {
  const { colorScheme } = useThemeMode();
  return Colors[colorScheme];
}
