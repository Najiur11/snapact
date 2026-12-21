import Feather from '@expo/vector-icons/Feather';
import { Pressable, StyleSheet, View } from 'react-native';

import type { FeatherName } from '@/lib/icons';
import { useAppTheme } from '@/theme/ThemeProvider';
import type { Palette } from '@/theme/tokens';
import { AppText } from './AppText';

type Props = {
  label: string;
  onPress: () => void;
  icon?: FeatherName;
  /** Override colours (e.g. the always-dark processing screen). */
  palette?: Palette;
  /** Destructive style: dark red outline + icon, never the coral primary. */
  danger?: boolean;
};

export function OutlineButton({ label, onPress, icon, palette, danger }: Props) {
  const theme = useAppTheme();
  const c = palette ?? theme.colors;
  const fg = danger ? (theme.scheme === 'dark' ? c.dangerText : c.danger) : c.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.btn,
        danger
          ? { borderColor: c.danger, backgroundColor: theme.scheme === 'dark' ? c.danger : 'transparent', borderWidth: 1.5 }
          : { borderColor: c.border, backgroundColor: c.card },
        { opacity: pressed ? 0.75 : 1 },
      ]}>
      <View style={styles.row}>
        {icon ? <Feather name={icon} size={18} color={fg} /> : null}
        <AppText variant="label" weight="bold" color={fg}>
          {label}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { borderWidth: 1, borderRadius: 999, minHeight: 48, justifyContent: 'center', paddingHorizontal: 18 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
});
