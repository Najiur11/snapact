// Perceptual "difference hash" (dHash): shrink the photo to 9×8 grey pixels and record whether each
// pixel is brighter than its right-hand neighbour. Two photos of the same poster give hashes that
// differ in only a few of the 64 bits, even if one is slightly bigger, darker or recompressed.
import sharp from 'sharp';

export async function dHash(imageBase64: string): Promise<string> {
  const pixels = await sharp(Buffer.from(imageBase64, 'base64'))
    .rotate() // respect EXIF orientation
    .greyscale()
    .resize(9, 8, { fit: 'fill' })
    .raw()
    .toBuffer();
  let bits = '';
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      bits += pixels[y * 9 + x] > pixels[y * 9 + x + 1] ? '1' : '0';
    }
  }
  // 64 bits → 16 hex characters
  let hex = '';
  for (let i = 0; i < 64; i += 4) hex += parseInt(bits.slice(i, i + 4), 2).toString(16);
  return hex;
}
