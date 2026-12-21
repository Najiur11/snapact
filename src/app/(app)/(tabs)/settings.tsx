import Feather from '@expo/vector-icons/Feather';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { BrandMark } from '@/components/BrandMark';
import { Screen } from '@/components/Screen';
import { SegmentedControl } from '@/components/SegmentedControl';
import type { FeatherName } from '@/lib/icons';
import { isIntroEnabled, setIntroEnabled } from '@/lib/intro';
import { deleteAllScans } from '@/db/scans';
import { confirmAsync, notify } from '@/lib/notify';
import { useAppTheme, type ThemePreference } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';

const THEME_OPTIONS = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
] as const satisfies readonly { value: ThemePreference; label: string }[];

export default function SettingsScreen() {
  const { colors, preference, setPreference } = useAppTheme();
  const version = Constants.expoConfig?.version ?? '1.0.0';
  const [intro, setIntro] = useState(isIntroEnabled);
  const toggleIntro = (on: boolean) => {
    setIntro(on);
    setIntroEnabled(on);
  };

  return (
    <Screen>
      <AppText variant="title">Settings</AppText>

      <View style={[styles.card, styles.appRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <BrandMark size={48} />
        <View>
          <AppText variant="label" weight="bold">
            SnapAct
          </AppText>
          <AppText variant="caption" muted>
            v{version}
          </AppText>
        </View>
      </View>

      {/* The design had a "Dark Mode" switch and a separate "Theme" row; one Light/Dark/System control replaces both. */}
      <View style={styles.group}>
        <View style={styles.groupTitle}>
          <Feather name="moon" size={18} color={colors.primary} />
          <AppText variant="label">Theme</AppText>
        </View>
        <SegmentedControl accessibilityLabel="Theme" options={THEME_OPTIONS} value={preference} onChange={setPreference} />
        <AppText variant="caption" muted>
          System follows your device&apos;s setting. Your choice is saved on this device.
        </AppText>
      </View>

      <View style={[styles.switchRow, { borderBottomColor: colors.border }]}>
        <Feather name="film" size={20} color={colors.primary} />
        <View style={styles.rowLabel}>
          <AppText>Intro animation</AppText>
          <AppText variant="caption" muted>
            Plays when you open the app
          </AppText>
        </View>
        <Switch
          accessibilityLabel="Intro animation"
          value={intro}
          onValueChange={toggleIntro}
          trackColor={{ true: colors.primary, false: colors.softFill }}
          thumbColor="#FFFFFF"
        />
      </View>

      <View>
        <SettingsRow icon="shield" label="Privacy" onPress={() => router.push('/privacy')} />
        <SettingsRow icon="clock" label="Clear History" onPress={clearHistory} />
        <SettingsRow
          icon="zap"
          label="About SnapAct"
          onPress={() =>
            notify(
              `SnapAct v${version}`,
              'Snap a photo, make it happen. Photos are read by Google Gemini through the SnapAct server; your history stays on this device.',
            )
          }
        />
      </View>
    </Screen>
  );
}

async function clearHistory() {
  const ok = await confirmAsync('Clear history?', 'All scans and their photos will be deleted from this device. This cannot be undone.', 'Clear');
  if (ok) {
    deleteAllScans();
    notify('History cleared', 'All scans were deleted.');
  }
}

function SettingsRow({ icon, label, onPress }: { icon: FeatherName; label: string; onPress: () => void }) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={[styles.row, { borderBottomColor: colors.border }]}>
      <Feather name={icon} size={20} color={colors.primary} />
      <AppText style={styles.rowLabel}>{label}</AppText>
      <Feather name="chevron-right" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: radius.md },
  appRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  group: { gap: 10 },
  groupTitle: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 56, borderBottomWidth: 1 },
  rowLabel: { flex: 1 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 64, borderBottomWidth: 1 },
});
