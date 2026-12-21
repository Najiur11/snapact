import Feather from '@expo/vector-icons/Feather';
import { Tabs } from 'expo-router';

import { useAppTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';

export default function TabLayout() {
  const { colors } = useAppTheme();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.background,
          borderTopColor: colors.border,
        },
        tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: 11 },
      }}>
      <Tabs.Screen
        name="home"
        options={{ title: 'Home', tabBarIcon: ({ focused, size }) => <Feather name="home" size={size} color={focused ? colors.primary : colors.textMuted} /> }}
      />
      <Tabs.Screen
        name="history"
        options={{ title: 'History', tabBarIcon: ({ focused, size }) => <Feather name="clock" size={size} color={focused ? colors.primary : colors.textMuted} /> }}
      />
      <Tabs.Screen
        name="favorites"
        options={{ title: 'Favorites', tabBarIcon: ({ focused, size }) => <Feather name="heart" size={size} color={focused ? colors.primary : colors.textMuted} /> }}
      />
      <Tabs.Screen
        name="settings"
        options={{ title: 'Settings', tabBarIcon: ({ focused, size }) => <Feather name="settings" size={size} color={focused ? colors.primary : colors.textMuted} /> }}
      />
    </Tabs>
  );
}
