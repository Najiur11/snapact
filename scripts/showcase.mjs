// Turns raw phone screenshots into framed README images and one wide showcase picture.
//
//   1. Put your screenshots in docs/screenshots/raw/ with these names (PNG or JPG):
//        home, camera, event, contact, history, dark
//   2. Run:  npm run showcase
//   3. Commit docs/screenshots/*.png
//
// Missing names are skipped, so you can start with a few.
import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(import.meta.dirname, '..');
const RAW = path.join(ROOT, 'docs/screenshots/raw');
const OUT = path.join(ROOT, 'docs/screenshots');
const NAMES = ['home', 'camera', 'event', 'contact', 'history', 'dark'];

const PHONE_W = 360; // width of each screen in the output
const BEZEL = 10;
const RADIUS = 34;

function findRaw(name) {
  for (const ext of ['png', 'jpg', 'jpeg', 'PNG', 'JPG', 'JPEG']) {
    const file = path.join(RAW, `${name}.${ext}`);
    if (existsSync(file)) return file;
  }
  return null;
}

const rounded = (w, h, r, fill) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" rx="${r}" ry="${r}" fill="${fill}"/></svg>`);

/** One screenshot inside a dark phone frame with a soft shadow. */
async function frame(file) {
  const screen = await sharp(file).resize({ width: PHONE_W }).png().toBuffer();
  const { height: sh } = await sharp(screen).metadata();
  const w = PHONE_W + BEZEL * 2;
  const h = sh + BEZEL * 2;
  const clipped = await sharp(screen)
    .composite([{ input: rounded(PHONE_W, sh, RADIUS - BEZEL / 2, '#fff'), blend: 'dest-in' }])
    .png()
    .toBuffer();
  const body = await sharp(rounded(w, h, RADIUS, '#1b1312'))
    .composite([{ input: clipped, left: BEZEL, top: BEZEL }])
    .png()
    .toBuffer();
  const pad = 40;
  const shadow = await sharp(rounded(w, h, RADIUS, 'rgba(0,0,0,0.35)'))
    .extend({ top: pad, bottom: pad, left: pad, right: pad, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .blur(18)
    .png()
    .toBuffer();
  return sharp(shadow)
    .composite([{ input: body, left: pad, top: pad - 8 }])
    .png()
    .toBuffer();
}

mkdirSync(OUT, { recursive: true });
const framed = [];
for (const name of NAMES) {
  const file = findRaw(name);
  if (!file) {
    console.log(`skip  ${name} (no docs/screenshots/raw/${name}.png)`);
    continue;
  }
  const img = await frame(file);
  await sharp(img).toFile(path.join(OUT, `${name}.png`));
  framed.push(img);
  console.log(`ok    docs/screenshots/${name}.png`);
}

if (framed.length) {
  const metas = await Promise.all(framed.map((b) => sharp(b).metadata()));
  const gap = -30; // shadows overlap a little
  const width = metas.reduce((s, m) => s + m.width + gap, -gap) + 80;
  const height = Math.max(...metas.map((m) => m.height)) + 80;
  let left = 40;
  const layers = framed.map((input, i) => {
    const layer = { input, left, top: 40 + Math.round((height - 80 - metas[i].height) / 2) };
    left += metas[i].width + gap;
    return layer;
  });
  const bg = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a100b"/><stop offset="1" stop-color="#120706"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`,
  );
  await sharp(bg).composite(layers).png().toFile(path.join(OUT, 'showcase.png'));
  console.log('ok    docs/screenshots/showcase.png');
} else {
  console.log('No screenshots found. Put them in docs/screenshots/raw/ first.');
}
