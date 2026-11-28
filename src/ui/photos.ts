// The photo of each place's card (src/data/photos.json): where the built file is, and what is said of it.
import photos from '../data/photos.json';
import type { PlaceId } from '../core/places.ts';

const files = import.meta.glob<string>('../photos/*.jpg', { eager: true, query: '?url', import: 'default' });

export interface PlacePhoto {
  url: string;
  id: string;
  taken: string;
  page: string;
  rules: string;
}

export function photoOf(id: PlaceId): PlacePhoto | null {
  const record = (photos.places as Record<string, (typeof photos.places)['giza'] | undefined>)[id];
  if (!record) return null;
  const url = files[`../photos/${record.file}`];
  if (!url) throw new Error(`No file for the photo of ${id}: ${record.file}`);
  return { url, id: record.id, taken: record.taken, page: record.page, rules: record.rules };
}
