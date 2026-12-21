// Design tokens from the approved SnapAct mockup (snapact-coral.html).
// Keep these in sync with the design; do not invent new colours here.

export type ColorScheme = 'light' | 'dark';

export type Palette = {
  background: string;
  card: string;
  text: string;
  textMuted: string;
  primary: string;
  onPrimary: string;
  border: string;
  softFill: string;
  /** Delete / destructive actions. Must stay clearly different from `primary`. */
  danger: string;
  dangerText: string;
};

export const palettes: Record<ColorScheme, Palette> = {
  light: {
    background: '#FFF8F5',
    card: 'rgba(255,255,255,0.8)',
    text: '#2A1410',
    textMuted: '#7D615A',
    primary: '#D9300F',
    onPrimary: '#FFFFFF',
    border: 'rgba(217,48,15,0.13)',
    softFill: '#FFE8E0',
    danger: '#9F1239',
    dangerText: '#9F1239',
  },
  dark: {
    background: '#1A0D0B',
    card: 'rgba(255,255,255,0.06)',
    text: '#FFF6F3',
    textMuted: '#C3A59D',
    primary: '#FF6A45',
    onPrimary: '#1A0D0B',
    border: 'rgba(255,255,255,0.12)',
    softFill: '#331A15',
    // Dark red fill with white text, so it stays readable on the dark background.
    danger: '#9F1239',
    dangerText: '#FFFFFF',
  },
};

/** Button gradient, the same in both themes. */
export const gradient = ['#C9270A', '#E8590C'] as const;

export const fonts = {
  regular: 'Inter_400Regular',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

export const radius = { sm: 10, md: 14, lg: 20, pill: 999 } as const;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

/** Soft coral shadow used under gradient buttons (Android uses elevation). */
export const coralShadow = {
  shadowColor: '#E8590C',
  shadowOpacity: 0.35,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 8 },
  elevation: 6,
} as const;
