import { Stack } from 'expo-router';

import { useAppTheme } from '@/theme/ThemeProvider';

export default function AppLayout() {
  const { colors } = useAppTheme();
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
      <Stack.Screen name="camera" options={{ animation: 'slide_from_bottom' }} />
      <Stack.Screen name="preview" options={{ animation: 'fade' }} />
      <Stack.Screen name="processing" options={{ animation: 'fade', gestureEnabled: false }} />
      <Stack.Screen name="result" />
      <Stack.Screen name="privacy" />
    </Stack>
  );
}
