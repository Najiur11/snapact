import Feather from '@expo/vector-icons/Feather';
import { LinearGradient } from 'expo-linear-gradient';

import type { FeatherName } from '@/lib/icons';
import { gradient } from '@/theme/tokens';

type Props = { icon: FeatherName; size?: number; radius?: number; iconSize?: number };

/** Small coral-gradient square with a white icon (used in rows, floats and the result screen). */
export function GradientTile({ icon, size = 44, radius = 12, iconSize }: Props) {
  return (
    <LinearGradient
      colors={gradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ width: size, height: size, borderRadius: radius, alignItems: 'center', justifyContent: 'center' }}>
      <Feather name={icon} size={iconSize ?? Math.round(size * 0.48)} color="#FFFFFF" />
    </LinearGradient>
  );
}
