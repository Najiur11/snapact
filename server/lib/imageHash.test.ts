import assert from 'node:assert/strict';
import { test } from 'node:test';
import sharp from 'sharp';

import { dHash } from './imageHash.js';

const distance = (a: string, b: string) =>
  [...a].reduce((n, c, i) => n + (parseInt(c, 16) ^ parseInt(b[i], 16)).toString(2).replace(/0/g, '').length, 0);

async function poster(width: number, quality: number, brighten = 1) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600"><rect width="900" height="600" fill="#f2a98a"/><rect x="120" y="80" width="660" height="440" fill="#c9270a"/><circle cx="300" cy="300" r="90" fill="#fff"/><rect x="480" y="200" width="200" height="40" fill="#222"/></svg>`;
  const buf = await sharp(Buffer.from(svg)).resize(width).modulate({ brightness: brighten }).jpeg({ quality }).toBuffer();
  return buf.toString('base64');
}

test('the same poster at another size and quality gives a near-identical hash', async () => {
  const a = await dHash(await poster(900, 90));
  const b = await dHash(await poster(500, 40, 1.1));
  assert.equal(a.length, 16);
  assert.ok(distance(a, b) <= 6, `distance ${distance(a, b)}`);
});

test('a different picture gives a distant hash', async () => {
  const a = await dHash(await poster(900, 90));
  const other = await sharp({ create: { width: 600, height: 400, channels: 3, background: '#203040' } })
    .composite([{ input: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400"><rect x="0" y="0" width="200" height="400" fill="#ffffff"/></svg>') }])
    .jpeg()
    .toBuffer();
  const b = await dHash(other.toString('base64'));
  assert.ok(distance(a, b) > 12, `distance ${distance(a, b)}`);
});
