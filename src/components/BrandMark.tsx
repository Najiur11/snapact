import { Image } from 'expo-image';

import { useAppTheme } from '@/theme/ThemeProvider';

const lightIcon = require('@/assets/images/logo-icon-light.png');
const darkIcon = require('@/assets/images/logo-icon-dark.png');

/** The SnapAct logo tile. Light mode: no-glow outline version. Dark mode: the original glowing logo. */
export function BrandMark({ size = 40 }: { size?: number }) {
  const { scheme } = useAppTheme();
  return (
    <Image
      source={scheme === 'dark' ? darkIcon : lightIcon}
      style={{ width: size, height: size }}
      contentFit="contain"
      accessibilityLabel="SnapAct logo"
    />
  );
}
