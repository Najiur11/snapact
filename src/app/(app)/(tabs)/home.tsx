import Feather from '@expo/vector-icons/Feather';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { EmptyState } from '@/components/EmptyState';
import { ScanRow } from '@/components/ScanRow';
import { Screen } from '@/components/Screen';
import { useScans } from '@/db/useScans';
import { isApiConfigured } from '@/features/analyze/api';
import type { ScanType } from '@/features/analyze/types';
import type { FeatherName } from '@/lib/icons';
import { useAppTheme } from '@/theme/ThemeProvider';
import { coralShadow, gradient, radius } from '@/theme/tokens';

// Quick actions open History filtered to that kind of scan.
const QUICK_ACTIONS: { label: string; icon: FeatherName; type: ScanType }[] = [
  { label: 'Calendar', icon: 'calendar', type: 'event' },
  { label: 'Contacts', icon: 'user', type: 'contact' },
  { label: 'Maps', icon: 'map-pin', type: 'place' },
  { label: 'Receipts', icon: 'file-text', type: 'receipt' },
];

export default function HomeScreen() {
  const { colors } = useAppTheme();
  const recent = useScans({ limit: 3 });

  return (
    <Screen>
      <View>
        <AppText variant="title">Hello, Explorer!</AppText>
        <AppText muted>Ready to make something happen?</AppText>
      </View>

      {!isApiConfigured() ? (
        <View style={[styles.notice, { backgroundColor: colors.softFill }]}>
          <Feather name="info" size={16} color={colors.primary} />
          <AppText variant="caption" style={styles.flex}>
            AI server not set yet: scans are saved and will be analysed once EXPO_PUBLIC_API_URL is added.
          </AppText>
        </View>
      ) : null}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Scan Now"
        onPress={() => router.push('/camera')}
        style={({ pressed }) => [styles.scanWrap, coralShadow, { opacity: pressed ? 0.88 : 1 }]}>
        <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.scan}>
          <Feather name="camera" size={40} color="#FFFFFF" />
          <AppText variant="heading" color="#FFFFFF">
            Scan Now
          </AppText>
        </LinearGradient>
      </Pressable>

      <SectionLabel title="Quick Actions" onSeeAll={() => router.push('/history')} />
      <View style={styles.quickRow}>
        {QUICK_ACTIONS.map((a) => (
          <Pressable
            key={a.label}
            accessibilityRole="button"
            accessibilityLabel={`${a.label} scans`}
            onPress={() => router.push({ pathname: '/history', params: { type: a.type } })}
            style={styles.quick}>
            <View style={[styles.quickIcon, { backgroundColor: colors.softFill }]}>
              <Feather name={a.icon} size={24} color={colors.primary} />
            </View>
            <AppText variant="caption">{a.label}</AppText>
          </Pressable>
        ))}
      </View>

      <SectionLabel title="Recent Scans" onSeeAll={() => router.push('/history')} />
      {recent.length ? (
        recent.map((s) => <ScanRow key={s.id} scan={s} />)
      ) : (
        <EmptyState icon="image" title="No scans yet" message="Tap Scan Now to turn your first photo into an action." />
      )}
    </Screen>
  );
}

function SectionLabel({ title, onSeeAll }: { title: string; onSeeAll: () => void }) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.label}>
      <AppText variant="label" weight="bold">
        {title}
      </AppText>
      <Pressable accessibilityRole="link" onPress={onSeeAll} hitSlop={10}>
        <AppText variant="caption" weight="semibold" color={colors.primary}>
          See All
        </AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  notice: { flexDirection: 'row', gap: 8, alignItems: 'center', borderRadius: radius.sm, padding: 10 },
  flex: { flex: 1 },
  scanWrap: { alignSelf: 'center', borderRadius: 72, marginVertical: 8 },
  scan: { width: 260, height: 160, borderRadius: 72, alignItems: 'center', justifyContent: 'center', gap: 8 },
  label: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  quickRow: { flexDirection: 'row', justifyContent: 'space-between' },
  quick: { alignItems: 'center', gap: 6, minWidth: 64, minHeight: 44 },
  quickIcon: { width: 60, height: 60, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
});
