// The menu: the language, installing the app, and what the app is made of — with the credits its sources ask for
// and what is drawn not from data (rule 6).
import { PLANET } from '../config.ts';
import earth from '../data/earth.json';
import { dialogCross } from './dialog-cross.ts';
import { h } from './dom.ts';
import { flagOf } from './flags.ts';
import { install, installWay } from './install.ts';
import { LANGS, langName, type Dict } from './i18n.ts';

const TEXTURES_URL = 'https://www.solarsystemscope.com/textures/';
const BY_URL = 'https://creativecommons.org/licenses/by/4.0/';
const BY_SA_URL = 'https://creativecommons.org/licenses/by-sa/4.0/';
const NASA_RULES = 'https://www.nasa.gov/nasa-brand-center/images-and-media/';

const link = (url: string, text: string) => h('a', { href: url, rel: 'noopener' }, text);

export function createMenuDialog(): { el: HTMLDialogElement; open(d: Dict, lang: string, setLang: (code: string) => void): void } {
  const el = h('dialog', { class: 'dialog', 'aria-labelledby': 'menu-title' });
  return {
    el,
    open(d, lang, setLang) {
      // The languages as buttons, each with its flag and its own name: a list of options cannot show pictures.
      const langs = h('ul', { class: 'langs', 'aria-labelledby': 'lang-label' });
      let current: HTMLButtonElement | null = null;
      for (const code of LANGS) {
        const button = h('button', { class: 'chip lang', type: 'button', lang: code, 'aria-pressed': String(code === lang) }, flagOf(code), langName(code));
        button.addEventListener('click', () => setLang(code));
        if (code === lang) current = button;
        langs.append(h('li', {}, button));
      }
      // Installing: the browser's own window where it has one, a short instruction on iPhone and iPad.
      const way = installWay();
      const installButton = h('button', { class: 'chip chip--wide', type: 'button' }, d.install.button);
      installButton.addEventListener('click', () => {
        installButton.hidden = true;
        void install();
      });
      const installing = way === null ? null : h('section', { class: 'site-section', 'aria-labelledby': 'install-title' }, h('h3', { id: 'install-title' }, d.install.title), h('p', { class: 'fact__source' }, way === 'ios' ? d.install.ios : d.install.text), way === 'prompt' ? installButton : null);
      const close = h('button', { class: 'btn', type: 'button' }, d.actions.close);
      close.addEventListener('click', () => el.close());
      const made = PLANET.links.site ? link(PLANET.links.site, d.about.madeBy) : d.about.madeBy;
      el.replaceChildren(
        dialogCross(el, d.actions.close),
        h(
          'div',
          { class: 'dialog__body' },
          h('h2', { id: 'menu-title' }, d.menu.title),
          h('div', { class: 'field' }, h('p', { id: 'lang-label' }, d.menu.language), langs),
          installing,
          h('h2', {}, d.about.title),
          h('p', {}, d.about.text),
          h('p', {}, d.keys),
          h('h2', {}, d.about.sources),
          h(
            'ul',
            {},
            h('li', {}, d.about.map, ' ', link(TEXTURES_URL, d.about.links.map), ' · ', link(BY_URL, d.about.links.licence)),
            h('li', {}, d.about.places, ' ', link(BY_SA_URL, d.about.links.bySa)),
            h('li', {}, d.about.earth, ' ', link(earth.source.url, d.about.links.earth)),
            h('li', {}, d.about.photos, ' ', link(NASA_RULES, d.about.links.photoRules)),
            h('li', {}, d.about.decor),
          ),
          h('p', {}, d.about.independent),
          h('p', {}, made),
          h('div', { class: 'dialog__actions' }, close),
        ),
      );
      if (!el.open) el.showModal();
      (current ?? close).focus();
    },
  };
}
