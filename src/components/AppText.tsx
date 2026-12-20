import { Text, type TextProps, type TextStyle } from 'react-native';

import { useAppTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';

type Variant = 'title' | 'heading' | 'body' | 'label' | 'caption';
type Weight = keyof typeof fonts;

const variants: Record<Variant, TextStyle & { weight: Weight }> = {
  title: { fontSize: 26, lineHeight: 32, weight: 'bold' },
  heading: { fontSize: 18, lineHeight: 24, weight: 'bold' },
  body: { fontSize: 15, lineHeight: 22, weight: 'regular' },
  label: { fontSize: 14, lineHeight: 20, weight: 'semibold' },
  caption: { fontSize: 12, lineHeight: 16, weight: 'regular' },
};

type Props = TextProps & {
  variant?: Variant;
  weight?: Weight;
  muted?: boolean;
  color?: string;
};

export function AppText({ variant = 'body', weight, muted, color, style, ...rest }: Props) {
  const { colors } = useAppTheme();
  const { weight: defaultWeight, ...base } = variants[variant];
  return (
    <Text
      {...rest}
      style={[
        base,
        { fontFamily: fonts[weight ?? defaultWeight], color: color ?? (muted ? colors.textMuted : colors.text) },
        style,
      ]}
    />
  );
}
