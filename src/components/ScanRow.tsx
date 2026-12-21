import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { setFavorite, type Scan } from '@/db/scans';
import { TYPE_LABEL, type ScanType } from '@/features/analyze/types';
import type { FeatherName } from '@/lib/icons';
import { useAppTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';
import { AppText } from './AppText';
import { GradientTile } from './GradientTile';

const ICON: Record<ScanType, FeatherName> = {
  event: 'calendar',
  contact: 'user',
  place: 'map-pin',
  text: 'file-text',
  receipt: 'file-text',
  link: 'link',
  product: 'shopping-bag',
  other: 'image',
};

function when(ts: number): string {
  const d = new Date(ts);
  const mins = Math.round((Date.now() - ts) / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  if (mins < 24 * 60) return `${Math.round(mins / 60)}h ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/** One scan in a list: icon tile, title, date · type (or its queue status) and a favourite star. */
export function ScanRow({ scan }: { scan: Scan }) {
  const { colors } = useAppTheme();
  const status =
    scan.status === 'pending'
      ? 'Waiting to be analysed'
      : scan.status === 'processing'
        ? 'Analysing…'
        : scan.status === 'failed'
          ? 'Could not read · tap to retry'
          : null;
  const title = scan.title ?? 'New scan';
  const subtitle = status ?? `${when(scan.createdAt)} · ${scan.type ? TYPE_LABEL[scan.type] : ''}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${subtitle}`}
      onPress={() => router.push({ pathname: '/result', params: { id: scan.id } })}
      style={[styles.row, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <GradientTile icon={scan.status === 'done' && scan.type ? ICON[scan.type] : scan.status === 'failed' ? 'alert-triangle' : 'clock'} size={44} radius={11} />
      <View style={styles.text}>
        <AppText variant="label" weight="bold" numberOfLines={1}>
          {title}
        </AppText>
        <AppText variant="caption" muted numberOfLines={1}>
          {subtitle}
        </AppText>
      </View>
      {scan.status === 'done' ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={scan.favorite ? 'Remove from favorites' : 'Add to favorites'}
          hitSlop={10}
          onPress={() => setFavorite(scan.id, !scan.favorite)}
          style={styles.star}>
          <MaterialCommunityIcons name={scan.favorite ? 'star' : 'star-outline'} size={22} color={colors.primary} />
        </Pressable>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: radius.md, padding: 10, minHeight: 64 },
  text: { flex: 1 },
  star: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
