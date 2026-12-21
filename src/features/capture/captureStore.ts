import type { PreparedImage } from './prepareImage';

// The photo being reviewed. Kept in memory instead of being squeezed into the screen's URL,
// because file paths can get mangled when encoded into navigation parameters.
export type CaptureSource = 'camera' | 'gallery' | 'share';

let current: (PreparedImage & { source: CaptureSource }) | null = null;

export function setCapture(image: PreparedImage, source: CaptureSource) {
  current = { ...image, source };
}

export function getCapture() {
  return current;
}
