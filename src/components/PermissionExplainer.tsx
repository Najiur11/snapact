import Feather from '@expo/vector-icons/Feather';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { FeatherName } from '@/lib/icons';
import { useAppTheme } from '@/theme/ThemeProvider';
import { AppText } from './AppText';
import { GradientButton } from './GradientButton';
import { OutlineButton } from './OutlineButton';
import { IconButton } from './ScreenHeader';

type Props = {
  icon: FeatherName;
  title: string;
  reasons: string[];
  /** true when Android will no longer show the system dialog ("Don't ask again" / denied twice). */
  blocked: boolean;
  onAllow: () => void;
  onOpenSettings: () => void;
  onClose: () => void;
  secondary?: { label: string; icon: FeatherName; onPress: () => void };
};

/**
 * Explains WHY we need a permission before Android's system dialog appears.
 * If the user has blocked it, the main button opens the app's settings instead.
 */
export function PermissionExplainer({ icon, title, reasons, blocked, onAllow, onOpenSettings, onClose, secondary }: Props) {
  const { colors } = useAppTheme();
  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]}>
      <IconButton icon="x" label="Close" color={colors.text} onPress={onClose} />
      <View style={styles.body}>
        <View style={[styles.iconWrap, { backgroundColor: colors.softFill }]}>
          <Feather name={icon} size={44} color={colors.primary} />
        </View>
        <AppText variant="title" style={styles.center}>
          {title}
        </AppText>
        <View style={styles.reasons}>
          {reasons.map((r) => (
            <View key={r} style={styles.reason}>
              <Feather name="check-circle" size={18} color={colors.primary} />
              <AppText style={styles.flex}>{r}</AppText>
            </View>
          ))}
        </View>
        {blocked ? (
          <AppText variant="caption" muted style={styles.center}>
            Access is turned off. Open Settings → Permissions and allow it, then come back.
          </AppText>
        ) : null}
      </View>
      <View style={styles.actions}>
        <GradientButton label={blocked ? 'Open Settings' : 'Allow Access'} onPress={blocked ? onOpenSettings : onAllow} />
        {secondary ? <OutlineButton label={secondary.label} icon={secondary.icon} onPress={secondary.onPress} /> : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 24 },
  body: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 18 },
  iconWrap: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center' },
  center: { textAlign: 'center' },
  reasons: { alignSelf: 'stretch', gap: 12, marginTop: 4 },
  reason: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  flex: { flex: 1 },
  actions: { gap: 12, paddingBottom: 24 },
});
