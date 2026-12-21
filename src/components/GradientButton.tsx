import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { coralShadow, gradient, radius } from '@/theme/tokens';
import { AppText } from './AppText';

type Props = {
  label: string;
  onPress?: () => void;
  icon?: ReactNode;
  style?: ViewStyle;
  disabled?: boolean;
  accessibilityHint?: string;
  /** Put the icon after the label (e.g. "Next →"). */
  iconRight?: boolean;
};

/** The pill-shaped coral gradient button from the mockup (white text in both themes). */
export function GradientButton({ label, onPress, icon, style, disabled, accessibilityHint, iconRight }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.wrap, coralShadow, { opacity: disabled ? 0.5 : pressed ? 0.85 : 1 }, style]}>
      <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.fill}>
        <View style={styles.row}>
          {iconRight ? null : icon}
          <AppText variant="label" weight="bold" color="#FFFFFF">
            {label}
          </AppText>
          {iconRight ? icon : null}
        </View>
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: radius.pill },
  fill: { borderRadius: radius.pill, minHeight: 48, paddingHorizontal: 22, justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
});
