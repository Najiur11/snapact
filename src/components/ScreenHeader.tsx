import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { FeatherName } from '@/lib/icons';
import { useAppTheme } from '@/theme/ThemeProvider';
import { AppText } from './AppText';

type Props = { title?: string; back?: boolean; right?: ReactNode };

export function ScreenHeader({ title, back, right }: Props) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.row}>
      {back ? (
        <IconButton icon="arrow-left" label="Back" color={colors.text} onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))} />
      ) : null}
      {title ? (
        <AppText variant="heading" style={styles.title}>
          {title}
        </AppText>
      ) : (
        <View style={styles.title} />
      )}
      {right}
    </View>
  );
}

export function IconButton({ icon, label, color, onPress }: { icon: FeatherName; label: string; color: string; onPress?: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={8} style={styles.icon}>
      <Feather name={icon} size={22} color={color} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 },
  title: { flex: 1 },
  icon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginLeft: -10 },
});
