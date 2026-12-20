import type { PreparedImage } from './prepareImage';

// The photo being reviewed. Kept in memory instead of being squeezed into the screen's URL,
// because file paths can get mangled when encoded into navigation parameters.
let current: (PreparedImage & { source: 'camera' | 'gallery' }) | null = null;

export function setCapture(image: PreparedImage, source: 'camera' | 'gallery') {
  current = { ...image, source };
}

export function getCapture() {
  return current;
}
