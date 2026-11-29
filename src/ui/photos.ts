// The photos of each place's card (src/data/photos.json): where the built files are, and what is said of each.
import photos from '../data/photos.json';
import type { PlaceId } from '../core/places.ts';

const files = import.meta.glob<string>('../photos/*.jpg', { eager: true, query: '?url', import: 'default' });

/** A photo of a card: our own (way1ong.eu) or NASA's, with what its author's rules ask to be said of it. */
export type PlacePhoto = {
  url: string;
  id: string;
  width: number;
  height: number;
  /** People who stood in the photo were removed from it: the card says so. */
  peopleRemoved: boolean;
} & ({ by: 'way1ong' } | { by: 'nasa'; nasaId: string; page: string; rules: string });

type Record = (typeof photos.places.giza)[number] & { nasaId?: string; page?: string; rules?: string };

export function photosOf(id: PlaceId): PlacePhoto[] {
  const records = (photos.places as { [place: string]: Record[] | undefined })[id] ?? [];
  return records.map((r) => {
    const url = files[`../photos/${r.file}`];
    if (!url) throw new Error(`No file for the photo ${r.id} of ${id}: ${r.file}`);
    const common = { url, id: r.id, width: r.width, height: r.height, peopleRemoved: r.peopleRemoved };
    if (r.by === 'nasa') {
      if (!r.nasaId || !r.page || !r.rules) throw new Error(`The NASA photo ${r.id} of ${id} lacks its number, page or rules`);
      return { ...common, by: 'nasa', nasaId: r.nasaId, page: r.page, rules: r.rules };
    }
    return { ...common, by: 'way1ong' };
  });
}
