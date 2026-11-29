// The photos of the cards: each file is there, as large as its record says and within the limit; our own photos
// carry nothing of the phone, the place or the time they were taken (the owner's decision of 29.11: no people and
// no faces, and no hidden data); every photo has a caption in every language.
import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { PLANET } from '../config.ts';
import photos from '../data/photos.json';
import en from '../i18n/en.json';
import hu from '../i18n/hu.json';
import uk from '../i18n/uk.json';

const file = (name: string) => fileURLToPath(new URL(`../photos/${name}`, import.meta.url));

/** The markers of a JPEG's segments before its picture data, and its size from the frame header. */
function jpeg(bytes: Buffer): { markers: number[]; width: number; height: number } {
  const markers: number[] = [];
  let width = 0;
  let height = 0;
  let at = 2;
  while (at < bytes.length) {
    const marker = bytes.readUInt16BE(at);
    markers.push(marker);
    if (marker === 0xffda) break;
    const length = bytes.readUInt16BE(at + 2);
    if (marker === 0xffc0 || marker === 0xffc2) {
      height = bytes.readUInt16BE(at + 5);
      width = bytes.readUInt16BE(at + 7);
    }
    at += 2 + length;
  }
  return { markers, width, height };
}

describe.each(Object.entries(photos.places))('the photos of %s', (place, list) => {
  it.each(list.map((p) => [p.id, p] as const))('%s: the file is as its record says and within the limit', (_id, p) => {
    const bytes = readFileSync(file(p.file));
    const { markers, width, height } = jpeg(bytes);
    expect([width, height]).toEqual([p.width, p.height]);
    expect(statSync(file(p.file)).size / 1024).toBeLessThanOrEqual(PLANET.limits.photoKB);
    expect(p.file.startsWith('photo-')).toBe(true);
    if (p.by === 'way1ong') {
      // APP1 holds EXIF and XMP: the maker, the model, the time and perhaps the place.
      expect(markers.includes(0xffe1), `${p.file} has EXIF or XMP`).toBe(false);
    }
  });
  it('every photo has a caption in every language, and nothing else has one', () => {
    for (const dict of [en, hu, uk]) {
      const captions = (dict.places as Record<string, { photos: Record<string, string> }>)[place]?.photos ?? {};
      expect(Object.keys(captions).sort()).toEqual(list.map((p) => p.id).sort());
    }
  });
});
