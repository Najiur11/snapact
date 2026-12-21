// Camera screen: live preview with the design's scan frame, flash, shutter and gallery.
// Asks for camera access with our own explanation first; if access was blocked, offers Settings.
import Feather from '@expo/vector-icons/Feather';
import { CameraView, useCameraPermissions, type FlashMode } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { PermissionExplainer } from '@/components/PermissionExplainer';
import { IconButton } from '@/components/ScreenHeader';
import type { FeatherName } from '@/lib/icons';
import { openPreview } from '@/features/capture/openPreview';
import { pickFromGallery } from '@/features/capture/pickFromGallery';
import { prepareImage } from '@/features/capture/prepareImage';
import { notify } from '@/lib/notify';
import { gradient } from '@/theme/tokens';

const FLASH_ORDER: FlashMode[] = ['off', 'auto', 'on'];
const FLASH_ICON: Record<string, { icon: FeatherName; label: string }> = {
  off: { icon: 'zap-off', label: 'Flash off' },
  auto: { icon: 'zap', label: 'Flash auto' },
  on: { icon: 'zap', label: 'Flash on' },
};

export default function CameraScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState<FlashMode>('off');

  const close = () => (router.canGoBack() ? router.back() : router.replace('/home'));

  const fromGallery = async () => {
    if (busy) return;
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

  // Still checking the permission.
  if (!permission) {
    return <View style={styles.root} />;
  }

  if (!permission.granted) {
    return (
      <PermissionExplainer
        icon="camera"
        title="Allow camera access"
        reasons={[
          'SnapAct uses the camera only when you tap Scan.',
          'Photos are not saved to your gallery.',
          'You can change this any time in Settings.',
        ]}
        blocked={!permission.canAskAgain}
        onAllow={requestPermission}
        onOpenSettings={() => Linking.openSettings()}
        onClose={close}
        secondary={{ label: 'Choose from Gallery instead', icon: 'image', onPress: fromGallery }}
      />
    );
  }

  const takePhoto = async () => {
    if (!camera.current || !ready || busy) return;
    setBusy(true);
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      const photo = await camera.current.takePictureAsync({ quality: 1, shutterSound: false });
      const image = await prepareImage(photo.uri, photo.width, photo.height);
      openPreview(image, 'camera');
    } catch {
      notify('Could not take the photo', 'Please try again.');
      setBusy(false);
    }
  };

  const nextFlash = () => setFlash(FLASH_ORDER[(FLASH_ORDER.indexOf(flash) + 1) % FLASH_ORDER.length]);
  const flashInfo = FLASH_ICON[flash];

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.top}>
        <IconButton icon="x" label="Close camera" color="#FFFFFF" onPress={close} />
        <View style={styles.flashRow}>
          {flash !== 'off' ? (
            <AppText variant="caption" weight="semibold" color="#FFFFFF">
              {flash === 'auto' ? 'AUTO' : 'ON'}
            </AppText>
          ) : null}
          <IconButton icon={flashInfo.icon} label={flashInfo.label} color="#FFFFFF" onPress={nextFlash} />
        </View>
      </View>

      <View style={styles.view}>
        <CameraView
          ref={camera}
          style={StyleSheet.absoluteFill}
          facing="back"
          flash={flash}
          animateShutter
          onCameraReady={() => setReady(true)}
          onMountError={() => notify('Camera unavailable', 'Another app may be using the camera. Close it and try again.')}
        />
        <View style={[styles.corner, styles.tl]} pointerEvents="none" />
        <View style={[styles.corner, styles.tr]} pointerEvents="none" />
        <View style={[styles.corner, styles.bl]} pointerEvents="none" />
        <View style={[styles.corner, styles.br]} pointerEvents="none" />
        <View style={styles.hintWrap} pointerEvents="none">
          <AppText variant="caption" weight="semibold" color="#FFFFFF" style={styles.hint}>
            Fit the poster, card or receipt inside the frame
          </AppText>
        </View>
        {busy ? (
          <View style={styles.busy}>
            <ActivityIndicator size="large" color="#FFFFFF" />
          </View>
        ) : null}
      </View>

      <View style={styles.bar}>
        <Pressable accessibilityRole="button" accessibilityLabel="Choose from gallery" onPress={fromGallery} style={styles.side}>
          <Feather name="image" size={24} color="#FFFFFF" />
          <AppText variant="caption" color="#FFFFFF">
            Gallery
          </AppText>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Take photo"
          accessibilityState={{ disabled: !ready || busy }}
          disabled={!ready || busy}
          onPress={takePhoto}
          style={({ pressed }) => [styles.shutterRing, { opacity: !ready ? 0.5 : pressed ? 0.8 : 1 }]}>
          <LinearGradient colors={gradient} style={styles.shutter} />
        </Pressable>
        {/* Keeps the shutter centred. */}
        <View style={styles.side} />
      </View>
    </SafeAreaView>
  );
}

const C = 56;
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#1A0D0B' },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20 },
  flashRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  view: { flex: 1, marginTop: 8, backgroundColor: '#000000', overflow: 'hidden' },
  corner: { position: 'absolute', width: C, height: C, borderColor: '#FFFFFF' },
  tl: { left: 24, top: 24, borderLeftWidth: 4, borderTopWidth: 4, borderTopLeftRadius: 6 },
  tr: { right: 24, top: 24, borderRightWidth: 4, borderTopWidth: 4, borderTopRightRadius: 6 },
  bl: { left: 24, bottom: 24, borderLeftWidth: 4, borderBottomWidth: 4, borderBottomLeftRadius: 6 },
  br: { right: 24, bottom: 24, borderRightWidth: 4, borderBottomWidth: 4, borderBottomRightRadius: 6 },
  hintWrap: { position: 'absolute', left: 0, right: 0, bottom: 96, alignItems: 'center' },
  hint: { backgroundColor: 'rgba(0,0,0,0.45)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, overflow: 'hidden' },
  busy: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center' },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 28, paddingVertical: 24 },
  side: { minWidth: 64, minHeight: 56, alignItems: 'center', justifyContent: 'center', gap: 4 },
  shutterRing: { width: 84, height: 84, borderRadius: 42, borderWidth: 5, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  shutter: { width: 66, height: 66, borderRadius: 33 },
});
