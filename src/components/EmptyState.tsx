import Feather from '@expo/vector-icons/Feather';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAppTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';
import { AppText } from './AppText';

type Props = {
  icon: ComponentProps<typeof Feather>['name'];
  title: string;
  message: string;
};

export function EmptyState({ icon, title, message }: Props) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.box, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={[styles.iconWrap, { backgroundColor: colors.softFill }]}>
        <Feather name={icon} size={24} color={colors.primary} />
      </View>
      <AppText variant="label" style={styles.center}>
        {title}
      </AppText>
      <AppText variant="caption" muted style={styles.center}>
        {message}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 1, borderRadius: radius.md, padding: 24, alignItems: 'center', gap: 8 },
  iconWrap: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  center: { textAlign: 'center' },
});
