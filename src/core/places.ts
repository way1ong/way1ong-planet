// The places of the globe and their monuments, as src/data/places.json gives them: every number with its source.
// What the model needs and the sources do not give in one number — the height of a pyramid whose source gives only
// its base and its slope — is worked out here from what they do give.
import data from '../data/places.json';

export type PlaceId = keyof typeof data.places;
export const PLACE_IDS = Object.keys(data.places) as PlaceId[];

export type SourceId = keyof typeof data.sources;
export interface Source {
  title: string;
  url: string;
  read: string;
  /** The day the version read was made (an article's revision). */
  revised?: string;
  licence?: string;
}
export const SOURCES = data.sources as Record<SourceId, Source>;

/** A number as the source gives it: the value, the source, and the work that source cites for it (or none). */
export interface Sourced<T> {
  value: T;
  from: SourceId;
  cites: string | null;
}

export interface Monument {
  id: string;
  kind: 'pyramid';
  wikidata: string;
  article: SourceId;
  at: { lat: number; lon: number; from: SourceId };
  /** The sides of the base, metres: along the east–west line, then along the north–south line. */
  base: Sourced<readonly [number, number]>;
  /** The height when it was built, metres, if the source gives it. */
  height: Sourced<number> | null;
  /** The height now, metres, if the source gives it. */
  heightNow: Sourced<number> | null;
  /** The slope of the faces, degrees, minutes and seconds. */
  slope: Sourced<readonly [number, number, number]> | null;
  /** About when it was built: a year before Christ. */
  built: Sourced<{ yearBC: number; circa: boolean }> | null;
  /** The smooth casing still at its top, as the source says (how far down it reaches, the source does not say). */
  casingAtTop: { says: string; from: SourceId } | null;
}

export interface Place {
  id: PlaceId;
  wikidata: string;
  about: SourceId;
  /** The monument whose place is the middle of the scene. */
  middle: string;
  monuments: Monument[];
}

type RawNumber<K extends string, T> = ({ [key in K]: T } & { from: string; cites: string | null }) | null;

function sourced<K extends string, T>(raw: RawNumber<K, T>, key: K): Sourced<T> | null {
  return raw ? { value: raw[key], from: raw.from as SourceId, cites: raw.cites } : null;
}

function place(id: PlaceId): Place {
  const raw = data.places[id];
  const monuments = Object.entries(raw.monuments).map(([mid, m]): Monument => {
    const base = sourced(m.base as RawNumber<'m', [number, number]>, 'm');
    if (!base || base.value.length !== 2) throw new Error(`${id}/${mid}: no base`);
    const built = m.built as ({ yearBC: number; circa: boolean; from: string; cites: string | null } | null);
    return {
      id: mid,
      kind: m.kind as 'pyramid',
      wikidata: m.wikidata.id,
      article: m.article as SourceId,
      at: { lat: m.at.lat, lon: m.at.lon, from: m.at.from as SourceId },
      base: base as Sourced<readonly [number, number]>,
      height: sourced(m.height as RawNumber<'m', number>, 'm'),
      heightNow: sourced(m.heightNow as RawNumber<'m', number>, 'm'),
      slope: sourced(m.slope as RawNumber<'dms', [number, number, number]>, 'dms'),
      built: built ? { value: { yearBC: built.yearBC, circa: built.circa }, from: built.from as SourceId, cites: built.cites } : null,
      casingAtTop: m.casingAtTop ? { says: m.casingAtTop.says, from: m.casingAtTop.from as SourceId } : null,
    };
  });
  return { id, wikidata: raw.wikidata, about: raw.about as SourceId, middle: raw.middle, monuments };
}

export const PLACES = Object.fromEntries(PLACE_IDS.map((id) => [id, place(id)])) as Record<PlaceId, Place>;

/** Degrees, minutes and seconds as degrees. */
export function degrees([d, m, s]: readonly [number, number, number]): number {
  return d + m / 60 + s / 3600;
}

/** The slope of a face, degrees, rising over half a side of the base to the apex. */
export function slopeDeg(height: number, side: number): number {
  return (Math.atan2(height, side / 2) * 180) / Math.PI;
}

/**
 * The height of a pyramid when it was built, metres: as the source gives it, or else from its base and its slope —
 * and whether it was worked out.
 */
export function builtHeight(m: Monument): { m: number; workedOut: boolean } {
  if (m.height) return { m: m.height.value, workedOut: false };
  if (!m.slope) throw new Error(`${m.id}: neither a height nor a slope`);
  return { m: (m.base.value[0] / 2) * Math.tan((degrees(m.slope.value) * Math.PI) / 180), workedOut: true };
}

/** The place's middle: where its middle monument stands. */
export function middleOf(p: Place): { lat: number; lon: number } {
  const m = p.monuments.find((x) => x.id === p.middle);
  if (!m) throw new Error(`${p.id}: no middle monument ${p.middle}`);
  return { lat: m.at.lat, lon: m.at.lon };
}

/** What the source says of the way the pyramids are set, and how the model follows it. */
export const ORIENTATION = data.orientation;
