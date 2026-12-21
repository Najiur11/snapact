import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

/** Longest side sent to the AI. Big enough to read small print, small enough to upload fast. */
export const MAX_SIDE = 1280;
const JPEG_QUALITY = 0.7;

export type PreparedImage = { uri: string; width: number; height: number };

/**
 * Shrinks a photo (if needed) and re-saves it as JPEG.
 * A typical 4000×3000 phone photo of 3–8 MB becomes about 1280×960 and 200–400 KB.
 */
export async function prepareImage(uri: string, width?: number | null, height?: number | null): Promise<PreparedImage> {
  if (!width || !height) {
    // Size unknown (e.g. a photo shared from another app): read it first.
    const probe = await ImageManipulator.manipulate(uri).renderAsync();
    width = probe.width;
    height = probe.height;
  }
  const ctx = ImageManipulator.manipulate(uri);
  const longest = Math.max(width, height);
  if (longest > MAX_SIDE) {
    ctx.resize(width >= height ? { width: MAX_SIDE } : { height: MAX_SIDE });
  }
  const image = await ctx.renderAsync();
  const saved = await image.saveAsync({ compress: JPEG_QUALITY, format: SaveFormat.JPEG });
  return { uri: saved.uri, width: saved.width, height: saved.height };
}
