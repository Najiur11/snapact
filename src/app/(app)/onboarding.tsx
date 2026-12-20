import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { GradientButton } from '@/components/GradientButton';
import { GradientTile } from '@/components/GradientTile';
import type { FeatherName } from '@/lib/icons';
import { markOnboarded } from '@/lib/onboarding';
import { useAppTheme } from '@/theme/ThemeProvider';

type Page = { title: string; text: string; art: [FeatherName, FeatherName, FeatherName] };

const PAGES: Page[] = [
  { title: 'Turn Photos\nInto Actions', text: 'Scan anything: events, cards,\nreceipts and more.', art: ['file-text', 'camera', 'user'] },
  { title: 'AI Understands\nIt for You', text: 'SnapAct reads dates, names,\naddresses and links in seconds.', art: ['calendar', 'zap', 'map-pin'] },
  {
    title: 'You Stay\nin Control',
    text: 'Check every detail before saving.\nYour history stays on your device.',
    art: ['clock', 'shield', 'check'],
  },
];

export default function OnboardingScreen() {
  const { colors } = useAppTheme();
  const [index, setIndex] = useState(0);
  const page = PAGES[index];
  const last = index === PAGES.length - 1;

  const finish = () => {
    markOnboarded();
    router.replace('/home');
  };

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]}>
      <View style={styles.art} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <View style={[styles.a1, { opacity: 0.6 }]}>
          <GradientTile icon={page.art[0]} size={88} radius={22} />
        </View>
        <View style={styles.a2}>
          <GradientTile icon={page.art[1]} size={150} radius={30} iconSize={64} />
        </View>
        <View style={[styles.a3, { opacity: 0.85 }]}>
          <GradientTile icon={page.art[2]} size={84} radius={22} />
        </View>
      </View>

      <View style={styles.copy}>
        <AppText variant="title" style={styles.center}>
          {page.title}
        </AppText>
        <AppText muted style={styles.center}>
          {page.text}
        </AppText>
      </View>

      <View style={styles.dots} accessibilityLabel={`Step ${index + 1} of ${PAGES.length}`}>
        {PAGES.map((p, i) => (
          <View
            key={p.title}
            style={[styles.dot, i === index ? { width: 28, backgroundColor: colors.primary } : { backgroundColor: colors.textMuted }]}
          />
        ))}
      </View>

      <View style={styles.actions}>
        <GradientButton
          label={last ? 'Get Started' : 'Next'}
          icon={<Feather name="arrow-right" size={18} color="#FFFFFF" />}
          iconRight
          onPress={() => (last ? finish() : setIndex(index + 1))}
        />
        <Pressable accessibilityRole="button" onPress={finish} style={styles.skip}>
          <AppText muted>Skip</AppText>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 24 },
  art: { width: 300, height: 300, marginTop: 24, alignSelf: 'center' },
  a1: { position: 'absolute', left: 10, top: 40 },
  a2: { position: 'absolute', left: 90, top: 60, transform: [{ rotate: '8deg' }] },
  a3: { position: 'absolute', right: 10, top: 140 },
  copy: { gap: 12, marginTop: 12 },
  center: { textAlign: 'center' },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 36, marginBottom: 28 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  actions: { gap: 4 },
  skip: { alignSelf: 'center', minHeight: 44, minWidth: 64, alignItems: 'center', justifyContent: 'center' },
});
