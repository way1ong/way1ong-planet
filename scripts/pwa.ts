// Install and offline (build only): the web app manifest, the icons and a service worker that keeps this
// build's files, so the app opens without internet. No library: the worker is scripts/sw-template.js with
// this build's version and file list filled in — the same way as in way1ong Sky and the games.
//
// It also keeps the app light (rule 7 of CLAUDE.md): the build stops when what opens at the start, the scene of
// one place or one photo is bigger than src/config.ts allows.
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';
import { PLANET } from '../src/config.ts';

export interface PlanetApp {
  /** Name on the home screen and in the app list; short name under the icon. */
  name: string;
  shortName: string;
  description: string;
  /** Language of the manifest's texts. */
  lang: string;
}

/** What the worker's storage is called: this prefix and the version. Nothing else on the address may begin so. */
export const STORE_PREFIX = 'way1ong-planet-';

/** A colour token from src/styles/tokens.css. */
function token(root: string, name: string): string {
  const css = readFileSync(join(root, 'src', 'styles', 'tokens.css'), 'utf8');
  const start = css.indexOf(':root {');
  const value = css.slice(start, css.indexOf('}', start)).match(new RegExp(`${name}:\\s*([^;]+);`))?.[1]?.trim();
  if (!value) throw new Error(`No ${name} in src/styles/tokens.css`);
  return value;
}

/** The web app manifest; it is served next to the page. No "id": the identity is the start address. */
export function planetManifest(app: PlanetApp, background: string) {
  return {
    start_url: './',
    scope: './',
    name: app.name,
    short_name: app.shortName,
    description: app.description,
    lang: app.lang,
    dir: 'ltr',
    display: 'standalone',
    background_color: background,
    theme_color: background,
    categories: ['education', 'travel'],
    icons: [
      { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}

/** A built file: its name and size, the file names it loads at once and which part of the app it is. */
export interface BuiltFile {
  file: string;
  bytes: number;
  /** For a script: the files it loads together with itself (the bundler's static imports and its styles). */
  loads: string[];
  /** A script that starts the app, the scene of a place (by the place's id), or neither. */
  role: 'start' | { place: string } | null;
}

/** What each file of the build weighs against its limit in src/config.ts; an empty list — all within. */
export function oversized(files: BuiltFile[], page: number, limits: { startKB: number; placeKB: number; photoKB: number } = PLANET.limits): string[] {
  const byName = new Map(files.map((f) => [f.file, f]));
  const kb = (bytes: number) => Math.ceil(bytes / 1024);
  /** A script with everything it loads at once, each file counted once. */
  const closure = (start: string[], skip: Set<string>): Set<string> => {
    const seen = new Set<string>();
    const walk = (name: string) => {
      if (seen.has(name) || skip.has(name)) return;
      seen.add(name);
      for (const next of byName.get(name)?.loads ?? []) walk(next);
    };
    for (const name of start) walk(name);
    return seen;
  };
  const sum = (names: Iterable<string>) => [...names].reduce((total, name) => total + (byName.get(name)?.bytes ?? 0), 0);
  const problems: string[] = [];
  const start = closure(files.filter((f) => f.role === 'start').map((f) => f.file), new Set());
  // The map of the Earth comes with the start, though the picture is fetched by the page rather than imported.
  const earth = files.filter((f) => /^assets\/earth-/.test(f.file)).map((f) => f.file);
  const atStart = page + sum(start) + sum(earth.filter((name) => !start.has(name)));
  if (kb(atStart) > limits.startKB) problems.push(`what opens at the start: ${kb(atStart)} KB, the limit is ${limits.startKB} KB`);
  for (const f of files) {
    if (f.role !== null && f.role !== 'start') {
      const own = sum(closure([f.file], start));
      if (kb(own) > limits.placeKB) problems.push(`the scene of ${f.role.place}: ${kb(own)} KB, the limit is ${limits.placeKB} KB`);
    }
    if (/^assets\/photo-/.test(f.file) && kb(f.bytes) > limits.photoKB) problems.push(`${f.file}: ${kb(f.bytes)} KB, the limit for a photo is ${limits.photoKB} KB`);
  }
  return problems;
}

export function planetAppPlugin(root: string, app: PlanetApp): Plugin {
  return {
    name: 'way1ong-planet-app',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        return {
          html,
          tags: [
            { tag: 'link', attrs: { rel: 'manifest', href: 'manifest.webmanifest' }, injectTo: 'head' },
            { tag: 'link', attrs: { rel: 'icon', href: 'icons/icon.svg', type: 'image/svg+xml' }, injectTo: 'head' },
            { tag: 'link', attrs: { rel: 'apple-touch-icon', href: 'icons/apple-touch-icon.png' }, injectTo: 'head' },
          ],
        };
      },
    },
    writeBundle(options, bundle) {
      const out = options.dir;
      if (!out) throw new Error('No output folder');

      // Light enough? Each file with what it loads at once; a scene of a place is its own script (src/places/<id>/).
      const built: BuiltFile[] = Object.entries(bundle).map(([file, item]) => {
        if (item.type !== 'chunk') return { file, bytes: statSync(join(out, file)).size, loads: [], role: null };
        const place = /\/src\/places\/([a-z0-9-]+)\//.exec(item.facadeModuleId ?? '')?.[1];
        const css = [...((item as { viteMetadata?: { importedCss?: Set<string> } }).viteMetadata?.importedCss ?? [])];
        return { file, bytes: statSync(join(out, file)).size, loads: [...item.imports, ...css], role: item.isEntry ? 'start' : place ? { place } : null };
      });
      const problems = oversized(built.filter((f) => f.file !== 'index.html'), statSync(join(out, 'index.html')).size);
      if (problems.length) throw new Error(`The app is heavier than src/config.ts allows (PLANET.limits):\n- ${problems.join('\n- ')}`);

      mkdirSync(join(out, 'icons'), { recursive: true });
      const icons = readdirSync(join(root, 'src', 'icons'));
      for (const icon of icons) copyFileSync(join(root, 'src', 'icons', icon), join(out, 'icons', icon));
      writeFileSync(join(out, 'manifest.webmanifest'), `${JSON.stringify(planetManifest(app, token(root, '--bg')), null, 2)}\n`);

      // Everything the build made is kept: the page, the code, the map of the Earth, the scenes of the places
      // and the photos of the cards — so every place opens without internet once the app has been opened.
      // (C) While the scenes are this light that costs little; heavy scenes would be kept only once visited.
      const files = ['index.html', 'manifest.webmanifest', ...icons.map((icon) => `icons/${icon}`), ...Object.keys(bundle).filter((file) => file !== 'index.html')];
      const template = readFileSync(join(root, 'scripts', 'sw-template.js'), 'utf8');
      // The version changes with any kept file and with the worker's own code.
      const hash = createHash('sha256').update(template);
      for (const file of files) hash.update(file).update(readFileSync(join(out, file)));
      const version = hash.digest('hex').slice(0, 12);
      const worker = template
        .replace("'__VERSION__'", JSON.stringify(version))
        .replace('__FILES__', JSON.stringify(files.map((file) => (file === 'index.html' ? './' : file))))
        .replace("'__CACHE_PREFIX__'", JSON.stringify(STORE_PREFIX));
      writeFileSync(join(out, 'sw.js'), worker);
      this.info?.(`service worker ${version}, ${files.length} files`);
    },
  };
}
