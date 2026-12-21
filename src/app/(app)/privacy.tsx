import Feather from '@expo/vector-icons/Feather';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { OutlineButton } from '@/components/OutlineButton';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { deleteAllScans } from '@/db/scans';
import { confirmAsync, notify } from '@/lib/notify';
import { useAppTheme } from '@/theme/ThemeProvider';

// Honest privacy statements: photos DO go to Google Gemini, so we never claim "100% private".
const POINTS = [
  'Images are not stored on our server',
  'Photos are sent to Google Gemini to be read. On the free tier, Google may use them to improve its products.',
  'History stays on your device',
  'Scans taken offline wait on your device and are sent when you are back online',
];

export default function PrivacyScreen() {
  const { colors } = useAppTheme();

  const deleteAll = async () => {
    const ok = await confirmAsync(
      'Delete all data?',
      'This removes every scan and photo from this device. It cannot be undone.',
      'Delete',
    );
    if (!ok) return;
    deleteAllScans();
    notify('All data deleted', 'Your scans and photos were removed from this device.');
  };

  return (
    <Screen>
      <ScreenHeader back title="Privacy" />
      <View style={styles.hero}>
        <Feather name="shield" size={110} color={colors.primary} />
        <AppText variant="title" style={styles.center}>
          Your Data. Your Control.
        </AppText>
      </View>

      <View>
        {POINTS.map((p) => (
          <View key={p} style={[styles.point, { borderBottomColor: colors.border }]}>
            <Feather name="check-circle" size={20} color={colors.primary} />
            <AppText style={styles.flex}>{p}</AppText>
          </View>
        ))}
      </View>

      <OutlineButton danger icon="trash-2" label="Delete All Data" onPress={deleteAll} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: 16, marginVertical: 12 },
  center: { textAlign: 'center' },
  point: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 16, borderBottomWidth: 1 },
  flex: { flex: 1 },
});
