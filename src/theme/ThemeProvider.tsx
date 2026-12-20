import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { getSetting, setSetting } from '@/lib/settingsStorage';

import { palettes, type ColorScheme, type Palette } from './tokens';

export type ThemePreference = 'light' | 'dark' | 'system';

const STORAGE_KEY = 'settings.themePreference';

type ThemeContextValue = {
  /** What the user picked in Settings. */
  preference: ThemePreference;
  /** The scheme actually shown after resolving "system". */
  scheme: ColorScheme;
  colors: Palette;
  setPreference: (next: ThemePreference) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

function readSavedPreference(): ThemePreference {
  const saved = getSetting(STORAGE_KEY);
  if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
  return 'system';
}

export function AppThemeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  // Read synchronously so the first frame already has the right colours (no flash).
  const [preference, setPreferenceState] = useState<ThemePreference>(readSavedPreference);

  const setPreference = useCallback((next: ThemePreference) => {
    setPreferenceState(next);
    setSetting(STORAGE_KEY, next);
  }, []);

  const scheme: ColorScheme =
    preference === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : preference;

  const value = useMemo(
    () => ({ preference, scheme, colors: palettes[scheme], setPreference }),
    [preference, scheme, setPreference],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useAppTheme must be used inside <AppThemeProvider>');
  return ctx;
}
