// Dictionaries: the same keys and parameters in every language, a name for every place and every monument.
import { describe, expect, it } from 'vitest';
import { PLACES, PLACE_IDS } from '../core/places.ts';
import en from './en.json';
import hu from './hu.json';
import uk from './uk.json';

type Tree = { [key: string]: string | Tree };
const dictionaries: Record<string, Tree> = { en, hu, uk };

const PLURAL_FORMS = new Set(['zero', 'one', 'two', 'few', 'many', 'other']);
const isPlural = (value: Tree) => Object.keys(value).every((k) => PLURAL_FORMS.has(k));

/** Key path → its texts (all forms of a plural set). */
function texts(tree: Tree, prefix = ''): Map<string, Record<string, string>> {
  const out = new Map<string, Record<string, string>>();
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') out.set(path, { text: value });
    else if (isPlural(value)) out.set(path, value as Record<string, string>);
    else for (const [p, t] of texts(value, path)) out.set(p, t);
  }
  return out;
}
const params = (forms: Record<string, string>) => [...new Set(Object.values(forms).flatMap((text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1])))].sort();
const reference = texts(en);

describe.each(Object.entries(dictionaries))('dictionary %s', (lang, dict) => {
  const own = texts(dict);
  it('has the same keys as English, the same parameters, the plural forms its language uses, and no empty text', () => {
    expect([...own.keys()].sort()).toEqual([...reference.keys()].sort());
    const needed = new Intl.PluralRules(lang).resolvedOptions().pluralCategories.slice().sort();
    for (const [key, forms] of own) {
      expect(params(forms), key).toEqual(params(reference.get(key) ?? {}));
      if (!('text' in forms)) expect(Object.keys(forms).sort(), key).toEqual(needed);
      for (const text of Object.values(forms)) expect(text.trim(), key).not.toBe('');
    }
  });
});

it('Ukrainian texts use the typographic apostrophe', () => {
  for (const [key, forms] of texts(uk)) for (const text of Object.values(forms)) expect(text.includes("'"), key).toBe(false);
});

it('names and describes every place, and names every monument — and nothing else', () => {
  expect(Object.keys(en.places).sort()).toEqual([...PLACE_IDS].sort());
  const monuments = PLACE_IDS.flatMap((id) => PLACES[id].monuments.map((m) => m.id)).sort();
  expect(Object.keys(en.monuments).sort()).toEqual(monuments);
});

it('every language of the app has a flag beside its name', async () => {
  const flags = await import('../ui/flags.ts');
  expect([...flags.FLAG_LANGS].sort()).toEqual(Object.keys(dictionaries).sort());
});
