import { Inter_400Regular, Inter_600SemiBold, Inter_700Bold, useFonts } from '@expo-google-fonts/inter';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { ShareIntentProvider } from 'expo-share-intent';
import { useEffect } from 'react';

import { startQueue } from '@/features/queue/queue';
import { ShareHandler } from '@/features/share/ShareHandler';
import { shareDisabled } from '@/features/share/shareInbox';
import { AppThemeProvider, useAppTheme } from '@/theme/ThemeProvider';

// Keep the native splash visible until the Inter font has loaded.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ Inter_400Regular, Inter_600SemiBold, Inter_700Bold });

  useEffect(() => {
    if (fontsLoaded || fontError) SplashScreen.hideAsync();
  }, [fontsLoaded, fontError]);

  // Offline queue: analyses saved scans whenever the app is open and online.
  useEffect(() => startQueue(), []);

  // If the font fails we still start the app (system font), rather than hanging on the splash.
  if (!fontsLoaded && !fontError) return null;

  return (
    <ShareIntentProvider options={{ disabled: shareDisabled, resetOnBackground: true }}>
      <AppThemeProvider>
        <ThemedNavigation />
      </AppThemeProvider>
    </ShareIntentProvider>
  );
}

function ThemedNavigation() {
  const { scheme, colors } = useAppTheme();
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  // Tell React Navigation our colours so screen transitions never flash white.
  const navTheme = {
    ...base,
    colors: {
      ...base.colors,
      background: colors.background,
      card: colors.background,
      text: colors.text,
      border: colors.border,
      primary: colors.primary,
    },
  };

  return (
    <ThemeProvider value={navTheme}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(app)" />
      </Stack>
      <ShareHandler />
    </ThemeProvider>
  );
}
