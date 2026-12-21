import { router } from 'expo-router';

import { setCapture, type CaptureSource } from './captureStore';
import type { PreparedImage } from './prepareImage';

/** Shows the prepared photo on the preview screen. */
export function openPreview(image: PreparedImage, source: CaptureSource) {
  setCapture(image, source);
  router.replace('/preview');
}
