// Shows the prepared photo so the user can check it before it is analysed.
import Feather from '@expo/vector-icons/Feather';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Image as RNImage, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { GradientButton } from '@/components/GradientButton';
import { OutlineButton } from '@/components/OutlineButton';
import { IconButton } from '@/components/ScreenHeader';
import { createScan } from '@/db/scans';
import { getCapture } from '@/features/capture/captureStore';
import { openPreview } from '@/features/capture/openPreview';
import { pickFromGallery } from '@/features/capture/pickFromGallery';
import { notify } from '@/lib/notify';
import { palettes } from '@/theme/tokens';

// Always dark so the photo stands out, like the camera.
const c = palettes.dark;

export default function PreviewScreen() {
  const [capture] = useState(getCapture);
  const [busy, setBusy] = useState(false);
  // If expo-image cannot show the file, fall back to React Native's own Image, then to a message.
  const [viewer, setViewer] = useState<'expo' | 'rn' | 'failed'>('expo');
  const [error, setError] = useState('');
  const uri = capture?.uri;
  const source = capture?.source;

  if (!capture || !uri) {
    return (
      <SafeAreaView style={[styles.root, styles.center]}>
        <AppText color={c.text}>No photo to show.</AppText>
        <OutlineButton label="Back to Home" palette={c} onPress={() => router.replace('/home')} />
      </SafeAreaView>
    );
  }

  const retake = async () => {
    if (source !== 'gallery') {
      router.replace('/camera');
      return;
    }
    setBusy(true);
    try {
      const image = await pickFromGallery();
      if (image) openPreview(image, 'gallery');
    } catch {
      notify('Could not open the photo', 'Please try another picture.');
    } finally {
      setBusy(false);
    }
  };

  // Save the scan first (so nothing is lost if the network drops), then analyse it.
  const confirmPhoto = () => {
    try {
      const scan = createScan(uri);
      router.replace({ pathname: '/processing', params: { id: scan.id } });
    } catch {
      notify('Could not save the photo', 'Please try again.');
    }
  };

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.top}>
        <IconButton icon="x" label="Cancel" color={c.text} onPress={() => router.replace('/home')} />
        <AppText variant="label" color={c.text}>
          Check your photo
        </AppText>
        <View style={styles.spacer} />
      </View>

      <View style={styles.photoBox}>
        {viewer === 'expo' ? (
          <Image
            source={{ uri }}
            style={styles.photo}
            contentFit="contain"
            accessibilityLabel="Your photo"
            onError={(e) => {
              setError(e.error);
              setViewer('rn');
            }}
          />
        ) : viewer === 'rn' ? (
          <RNImage
            source={{ uri }}
            style={styles.photo}
            resizeMode="contain"
            accessibilityLabel="Your photo"
            onError={(e) => {
              setError(`${error} / ${e.nativeEvent.error}`);
              setViewer('failed');
            }}
          />
        ) : (
          <View style={styles.failed}>
            <AppText color={c.text} style={styles.metaCenter}>
              The photo was taken but could not be shown.
            </AppText>
            <AppText variant="caption" color={c.textMuted} style={styles.metaCenter} selectable>
              {error || 'Unknown error'}
              {'\n'}
              {uri}
            </AppText>
          </View>
        )}
      </View>

      <AppText variant="caption" color={c.textMuted} style={styles.meta}>
        {capture.width} × {capture.height} · optimised for fast upload
      </AppText>

      <View style={styles.actions}>
        <View style={styles.flex}>
          <OutlineButton
            label={source === 'gallery' ? 'Choose Another' : 'Retake'}
            icon={source === 'gallery' ? 'image' : 'refresh-ccw'}
            palette={c}
            onPress={retake}
          />
        </View>
        <View style={styles.flex}>
          <GradientButton
            label="Use Photo"
            icon={<Feather name="check" size={18} color="#FFFFFF" />}
            disabled={busy}
            onPress={confirmPhoto}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: c.background },
  center: { alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 },
  spacer: { width: 44 },
  photoBox: { flex: 1, margin: 16, borderRadius: 20, overflow: 'hidden', backgroundColor: '#000000' },
  photo: { flex: 1 },
  meta: { textAlign: 'center' },
  metaCenter: { textAlign: 'center' },
  failed: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 20 },
  actions: { flexDirection: 'row', gap: 12, padding: 20 },
  flex: { flex: 1 },
});
