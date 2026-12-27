// The card of a place: its photo, a short text of our own written from the sources, the numbers of each monument
// with the source of each, what the model shows and what it leaves out (rule 6), and every source with its version.
import { builtHeight, PLACES, SOURCES, type Monument, type PlaceId, type SourceId } from '../core/places.ts';
import { dialogCross } from './dialog-cross.ts';
import { h } from './dom.ts';
import { fmt, num, type Dict } from './i18n.ts';
import { photosOf } from './photos.ts';

const BY_SA_URL = 'https://creativecommons.org/licenses/by-sa/4.0/';
const WIKIDATA_ITEM = 'https://www.wikidata.org/wiki/';

const link = (url: string, text: string) => h('a', { href: url, rel: 'noopener' }, text);

function day(lang: string, iso: string): string {
  return new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`));
}

/** The numbers of one monument as the card shows them: what, how much. */
function facts(d: Dict, lang: string, m: Monument): [string, string][] {
  const out: [string, string][] = [];
  const [a, b] = m.base.value;
  out.push(a === b ? [d.card.base, fmt(d.card.metres, { n: num(lang, a, 2) })] : [d.card.sides, fmt(d.card.twoSides, { a: num(lang, a, 2), b: num(lang, b, 2) })]);
  const built = builtHeight(m);
  out.push([built.workedOut ? d.card.heightWorked : d.card.height, fmt(d.card.metres, { n: num(lang, built.m, built.workedOut ? 1 : 2) })]);
  if (m.heightNow) out.push([d.card.heightNow, fmt(d.card.metres, { n: num(lang, m.heightNow.value, 2) })]);
  if (m.slope) {
    const [deg, min, sec] = m.slope.value;
    out.push([d.card.slope, fmt(d.card.dms, { d: deg, m: min, s: sec })]);
  }
  if (m.built?.value.circa) out.push([d.card.built, fmt(d.card.circaBC, { year: num(lang, m.built.value.yearBC) })]);
  return out;
}

/** The works each article cites for the numbers taken from it. */
function citedBy(monuments: Monument[]): Map<SourceId, Set<string>> {
  const works = new Map<SourceId, Set<string>>();
  for (const m of monuments) {
    for (const n of [m.base, m.height, m.heightNow, m.slope, m.built]) {
      if (!n?.cites) continue;
      const set = works.get(n.from) ?? new Set<string>();
      for (const work of n.cites.split('; ')) set.add(work);
      works.set(n.from, set);
    }
  }
  return works;
}

export function createCardDialog(): { el: HTMLDialogElement; open(d: Dict, lang: string, id: PlaceId): void } {
  const el = h('dialog', { class: 'dialog dialog--card', 'aria-labelledby': 'card-title' });
  return {
    el,
    open(d, lang, id) {
      const place = PLACES[id];
      const texts = d.places[id];
      // The photos, each with its caption and its author: ours (way1ong.eu) or NASA's, with NASA's page and rules.
      const figures = photosOf(id).map((photo) => {
        const caption = texts.photos[photo.id as keyof typeof texts.photos];
        const credit =
          photo.by === 'nasa'
            ? [fmt(d.card.photoCredit, { id: photo.nasaId }), ' ', link(photo.page, d.card.photoPage), ' · ', link(photo.rules, d.card.photoRules)]
            : [d.card.photoOwn];
        return h(
          'figure',
          { class: 'photo' },
          h('img', { src: photo.url, alt: caption, width: photo.width, height: photo.height, loading: 'lazy', decoding: 'async' }),
          h('figcaption', {}, caption, ' ', ...credit, photo.peopleRemoved ? ` ${d.card.peopleRemoved}` : ''),
        );
      });

      const monuments = h('div', { class: 'card__monuments' });
      for (const m of place.monuments) {
        const list = h('dl', { class: 'facts' });
        for (const [what, value] of facts(d, lang, m)) list.append(h('div', { class: 'fact' }, h('dt', {}, what), h('dd', { class: 'fact__value' }, value)));
        monuments.append(h('section', { class: 'card__monument', 'aria-labelledby': `card-${m.id}` }, h('h4', { id: `card-${m.id}` }, d.monuments[m.id as keyof Dict['monuments']]), list));
      }

      // Every article the card was written from, with the version read and the works it cites for our numbers.
      const works = citedBy(place.monuments);
      const articles = [place.about, ...place.monuments.map((m) => m.article)].filter((s, i, all) => all.indexOf(s) === i);
      const sources = h('ul', { class: 'sources' });
      for (const sid of articles) {
        const s = SOURCES[sid];
        const cites = works.get(sid);
        sources.append(h('li', {}, link(s.url, `Wikipedia: ${s.title}`), s.revised ? ` — ${fmt(d.card.version, { date: day(lang, s.revised) })}` : '', cites ? `; ${fmt(d.card.cites, { works: [...cites].join(', ') })}` : ''));
      }
      const items = h('li', {}, `${d.card.wikidata}: `);
      place.monuments.forEach((m, i) => {
        if (i) items.append(' · ');
        items.append(link(`${WIKIDATA_ITEM}${m.wikidata}`, m.wikidata));
      });
      sources.append(items);

      const close = h('button', { class: 'btn', type: 'button' }, d.actions.close);
      close.addEventListener('click', () => el.close());
      el.replaceChildren(
        dialogCross(el, d.actions.close),
        h(
          'div',
          { class: 'dialog__body' },
          h('h2', { id: 'card-title' }, texts.name),
          h('p', { class: 'card__country' }, texts.country),
          figures[0] ?? null,
          h('p', { class: 'card__about' }, texts.about),
          ...figures.slice(1),
          h('h3', {}, d.card.monuments),
          monuments,
          h('h3', {}, d.card.model),
          h('p', {}, texts.model),
          h('h3', {}, d.card.sources),
          sources,
          h('p', { class: 'card__licence' }, d.card.textLicence, ' ', link(BY_SA_URL, 'CC BY-SA 4.0')),
          h('div', { class: 'dialog__actions' }, close),
        ),
      );
      if (!el.open) el.showModal();
      // The card opens at its top: the photo and the text first. The cross there takes the focus.
      el.scrollTop = 0;
      el.querySelector<HTMLButtonElement>('.dialog__cross')?.focus({ preventScroll: true });
    },
  };
}
