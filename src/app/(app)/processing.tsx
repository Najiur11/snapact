import Feather from '@expo/vector-icons/Feather';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { GradientButton } from '@/components/GradientButton';
import { OutlineButton } from '@/components/OutlineButton';
import { deleteScan, getScan, requeue } from '@/db/scans';
import { errorMessage, type AnalyzeErrorKind } from '@/features/analyze/api';
import { isOnline, processScan } from '@/features/queue/queue';
import { confirmAsync } from '@/lib/notify';
import { palettes } from '@/theme/tokens';

// Always dark, as in the design.
const c = palettes.dark;

type Phase = { kind: 'working' } | { kind: 'saved' | 'failed'; message: string; detail?: string };

export default function ProcessingScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [spin] = useState(() => new Animated.Value(0));
  const [phase, setPhase] = useState<Phase>({ kind: 'working' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const loop = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 1100, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [spin]);

  useEffect(() => {
    if (!id) return;
    let alive = true;
    (async () => {
      if (!(await isOnline())) {
        if (alive) setPhase({ kind: 'saved', message: errorMessage('network') });
        return;
      }
      const outcome = await processScan(id);
      if (!alive) return;
      const scan = getScan(id);
      if (outcome === 'done') router.replace({ pathname: '/result', params: { id } });
      else if (outcome === 'queued')
        setPhase({ kind: 'saved', message: errorMessage((scan?.error ?? 'failed') as AnalyzeErrorKind), detail: scan?.errorDetail ?? undefined });
      else setPhase({ kind: 'failed', message: errorMessage((scan?.error ?? 'failed') as AnalyzeErrorKind), detail: scan?.errorDetail ?? undefined });
    })();
    return () => {
      alive = false;
    };
  }, [id, attempt]);

  const discard = async () => {
    if (!id) return router.replace('/home');
    const ok = await confirmAsync('Discard this scan?', 'The photo will be deleted.', 'Discard');
    if (ok) {
      deleteScan(id);
      router.replace('/home');
    }
  };

  const retry = () => {
    if (!id) return;
    requeue(id);
    setPhase({ kind: 'working' });
    setAttempt((n) => n + 1);
  };

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  if (phase.kind !== 'working') {
    const saved = phase.kind === 'saved';
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: c.background }]}>
        <View style={[styles.badge, { backgroundColor: c.softFill }]}>
          <Feather name={saved ? 'clock' : 'alert-triangle'} size={44} color={c.primary} />
        </View>
        <AppText variant="title" color={c.text} style={styles.center}>
          {saved ? 'Saved for later' : 'Could not read it'}
        </AppText>
        <AppText color={c.textMuted} style={styles.center}>
          {phase.message}
        </AppText>
        {phase.detail ? (
          <AppText variant="caption" color={c.textMuted} style={styles.center} selectable>
            Details: {phase.detail}
          </AppText>
        ) : null}
        <View style={styles.actions}>
          <GradientButton label="Go to History" onPress={() => router.replace('/history')} />
          <OutlineButton label="Try Again Now" icon="refresh-ccw" palette={c} onPress={retry} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: c.background }]}>
      <View style={styles.ringBox} accessibilityRole="progressbar" accessibilityLabel="Analysing image">
        <View style={[styles.glow, { backgroundColor: c.primary }]} />
        <Animated.View
          style={[styles.ring, { borderColor: c.softFill, borderTopColor: c.primary, borderRightColor: c.primary, transform: [{ rotate }] }]}
        />
        <MaterialCommunityIcons name="creation-outline" size={48} color="#FFFFFF" />
      </View>
      <AppText variant="title" color={c.text} style={styles.center}>
        Understanding{'\n'}your image...
      </AppText>
      <AppText color={c.textMuted} style={styles.center}>
        Extracting useful information{'\n'}with AI.
      </AppText>
      <View style={styles.actions}>
        <OutlineButton label="Continue in Background" icon="minimize-2" palette={c} onPress={() => router.replace('/home')} />
        <OutlineButton label="Cancel" palette={c} onPress={discard} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, gap: 12 },
  ringBox: { width: 200, height: 200, alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  glow: { position: 'absolute', width: 170, height: 170, borderRadius: 85, opacity: 0.12 },
  ring: { position: 'absolute', width: 200, height: 200, borderRadius: 100, borderWidth: 10 },
  badge: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  center: { textAlign: 'center' },
  actions: { alignSelf: 'stretch', marginTop: 40, gap: 12 },
});
