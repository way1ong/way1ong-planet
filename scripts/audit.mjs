// The built app in a browser: layout and accessibility on the globe, in a place, in the card and in the menu, on
// six screen sizes (one a phone lying on its side) and in three languages; then the keyboard, very large text,
// "reduce motion", without internet and without 3D. Run after a build:
//   npm run build && npm run audit
//   npm run audit -- --shots <folder>     screenshots of the main states
// Needs Playwright (preinstalled in the cloud session). Serves dist/ itself.
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, 'dist');
if (!existsSync(join(dist, 'index.html'))) {
  console.error('audit: dist/ not found — run npm run build first');
  process.exit(1);
}
const args = process.argv.slice(2);
const shots = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null;
if (shots) mkdirSync(shots, { recursive: true });

const SIZES = [
  [320, 568],
  [360, 640],
  [390, 844],
  [768, 1024],
  [1366, 768],
  // a phone lying on its side
  [740, 360],
];
const LANGS = [
  ['en', 'en-GB'],
  ['hu', 'hu-HU'],
  ['uk', 'uk-UA'],
];
/** The least side of anything made to be pressed, CSS px (CLAUDE.md, rule 10). */
const TARGET = 44;
/** How long a flight to a place may take before the place must be open, ms: the flight, the fade and slack for the slow software 3D of the cloud session (9 s once was not enough). */
const ARRIVE_MS = 15000;

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const server = createServer((request, response) => {
  let path = decodeURIComponent((request.url ?? '/').split('?')[0]);
  if (path.endsWith('/')) path += 'index.html';
  const file = normalize(join(dist, path));
  if (!file.startsWith(dist) || !existsSync(file)) {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-cache' }).end(readFileSync(file));
});
await new Promise((done) => server.listen(0, done));
const ORIGIN = `http://localhost:${server.address().port}`;

const { chromium } = createRequire(import.meta.url)('playwright');
// Software WebGL: the cloud session has no graphics card.
const GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ args: GL });
const problems = [];
let checks = 0;
const note = (where, text) => problems.push(`${where}: ${text}`);

/** What must hold in every state of the screen. */
async function look(page, where, name) {
  checks++;
  const found = await page.evaluate((least) => {
    const out = [];
    const sideways = document.documentElement.scrollWidth - document.documentElement.clientWidth;
    if (sideways > 0) out.push(`the page scrolls sideways by ${sideways}px`);
    const dialog = document.querySelector('dialog[open]');
    if (dialog && dialog.scrollWidth > dialog.clientWidth) out.push(`the window scrolls sideways by ${dialog.scrollWidth - dialog.clientWidth}px`);
    if (dialog) {
      const cross = dialog.querySelector('.dialog__cross')?.getBoundingClientRect();
      const box = dialog.getBoundingClientRect();
      if (!cross) out.push('the window has no cross to close it at the top');
      else if (cross.top < box.top || cross.bottom > box.top + 80 || cross.right > box.right) out.push('the cross of the window is not in its top corner');
    }
    const scope = dialog ?? document;
    for (const el of scope.querySelectorAll('button, a[href], input')) {
      if (!el.offsetParent || el.closest('[hidden]')) continue;
      // A link inside a sentence is as high as its line: it is not a button.
      if (el.tagName === 'A' && getComputedStyle(el).display === 'inline') continue;
      const box = el.getBoundingClientRect();
      if (box.width === 0 || box.height === 0) continue;
      const name = (el.getAttribute('aria-label') ?? el.textContent ?? '').trim();
      if (box.width < least - 0.5 || box.height < least - 0.5) out.push(`"${name.slice(0, 30)}" is ${Math.round(box.width)}×${Math.round(box.height)}px`);
      if (!name) out.push(`a ${el.tagName.toLowerCase()} without a name`);
      // Nothing to press lies past the edge of the screen, except inside a row that scrolls sideways by itself.
      const row = el.closest('.monuments');
      if (!row && (box.left < -1 || box.right > innerWidth + 1)) out.push(`"${name.slice(0, 30)}" lies past the edge of the screen`);
    }
    for (const img of scope.querySelectorAll('img')) if (!img.getAttribute('alt')) out.push('a picture without a description');
    if (!dialog) {
      // A note is wide enough to be read: at least a third of the screen or 15em, whichever is less.
      for (const part of document.querySelectorAll('.note, .update, .no3d')) {
        if (part.hidden || !part.offsetParent) continue;
        const wide = part.getBoundingClientRect().width;
        const em = parseFloat(getComputedStyle(part).fontSize);
        if (wide < Math.min(innerWidth / 3, 15 * em)) out.push(`"${part.className}" is only ${Math.round(wide)}px wide`);
      }
      // The heading and the bars are wholly on the screen, however large the text.
      for (const part of document.querySelectorAll('.top, .bottom')) {
        const box = part.getBoundingClientRect();
        if (box.top < -1 || box.bottom > innerHeight + 1) out.push(`"${part.className}" goes past the top or the bottom of the screen`);
      }
      // The heading, the note and the bars never lie on one another.
      const parts = [...document.querySelectorAll('.top__text, .note, .update, .bar')].filter((el) => el.offsetParent && !el.closest('[hidden]')).map((el) => [el.className, el.getBoundingClientRect()]);
      for (let i = 0; i < parts.length; i++) {
        for (let j = i + 1; j < parts.length; j++) {
          const [a, b] = [parts[i][1], parts[j][1]];
          if (a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1) out.push(`"${parts[i][0]}" lies on "${parts[j][0]}"`);
        }
      }
    }
    return out;
  }, TARGET);
  for (const text of found) note(`${where} ${name}`, text);
  if (shots) await page.screenshot({ path: join(shots, `${where.replace(/[^\w]+/g, '-')}-${name}.png`) });
}

/** Opens the app and waits until the globe is drawn and its chips are there. */
async function open(page) {
  await page.goto(`${ORIGIN}/`);
  await page.locator('.places .chip').first().waitFor({ state: 'visible', timeout: 15000 });
  await page.waitForTimeout(600);
}

/** Flies to the first place and waits until its free flight is there. */
async function enterPlace(page) {
  await page.locator('.places .chip').first().click();
  await page.locator('.fly').waitFor({ state: 'visible', timeout: ARRIVE_MS });
  await page.waitForTimeout(400);
}

// ---------- every size and every language ----------
for (const [width, height] of SIZES) {
  for (const [lang, locale] of LANGS) {
    const where = `${width}×${height} ${lang}`;
    const context = await browser.newContext({ viewport: { width, height }, locale, deviceScaleFactor: 1, hasTouch: width < 800 });
    const page = await context.newPage();
    page.on('pageerror', (error) => note(where, `error on the page: ${error.message}`));
    try {
      await open(page);
      if ((await page.locator('html').getAttribute('lang')) !== lang) note(where, `the page says it is in ${await page.locator('html').getAttribute('lang')}`);
      await look(page, where, 'globe');
      await enterPlace(page);
      await look(page, where, 'place');
      // The names of the pyramids stay whole on the screen.
      const cut = await page.evaluate(() => [...document.querySelectorAll('.label--monument')].filter((el) => !el.hidden).filter((el) => { const b = el.getBoundingClientRect(); return b.left < -1 || b.right > innerWidth + 1; }).map((el) => el.textContent));
      for (const name of cut) note(where, `the name "${name}" is cut by the edge of the screen`);
      await page.locator('.top .icon-btn').first().click();
      await page.locator('dialog[open]').waitFor();
      // The card opens at its top, with the name of the place in sight.
      if (await page.locator('dialog[open]').evaluate((d) => d.scrollTop > 0)) note(where, 'the card opens scrolled down');
      await look(page, where, 'card');
      await page.keyboard.press('Escape');
      await page.locator('.top .icon-btn').nth(1).click();
      await page.locator('dialog[open]').waitFor();
      await look(page, where, 'menu');
      await page.keyboard.press('Escape');
      // Back to the globe.
      await page.locator('.chip--globe').click();
      await page.locator('.places').waitFor({ state: 'visible', timeout: 5000 });
      await page.waitForTimeout(600);
      await look(page, where, 'back');
    } catch (error) {
      note(where, `the check stopped: ${String(error.message).split('\n')[0]}`);
    }
    await context.close();
  }
}

// ---------- the keyboard: to a place, through it, to the card and back ----------
{
  const where = 'keyboard';
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, locale: 'en-GB' });
  const page = await context.newPage();
  try {
    await open(page);
    let reached = false;
    for (let i = 0; i < 12 && !reached; i++) {
      await page.keyboard.press('Tab');
      reached = await page.evaluate(() => document.activeElement?.closest('.places') !== null);
    }
    if (!reached) note(where, 'Tab does not reach the places');
    else {
      await page.keyboard.press('Enter');
      await page.locator('.fly').waitFor({ state: 'visible', timeout: ARRIVE_MS });
      // "Forward" by the keyboard takes a step.
      const before = await page.locator('.top__line').textContent();
      await page.locator('.chip--fly').nth(1).focus();
      for (let i = 0; i < 25; i++) await page.keyboard.press('Enter');
      await page.waitForTimeout(300);
      const after = await page.locator('.top__line').textContent();
      if (!before || !after) note(where, 'the line under the heading says nothing in a place');
      await page.locator('.monuments .chips .chip').first().focus();
      await page.keyboard.press('Enter');
      await page.waitForTimeout(2500);
      await page.locator('.top .icon-btn').first().focus();
      await page.keyboard.press('Enter');
      await page.locator('dialog[open]').waitFor();
      await page.keyboard.press('Escape');
      if (await page.locator('dialog[open]').count()) note(where, 'Escape does not close the card');
    }
  } catch (error) {
    note(where, `the check stopped: ${String(error.message).split('\n')[0]}`);
  }
  await context.close();
}

// ---------- very large text: the bars keep to their part of the screen, nothing scrolls sideways ----------
for (const [width, height] of [[360, 640], [1366, 768]]) {
  const where = `large text ${width}×${height}`;
  const context = await browser.newContext({ viewport: { width, height }, locale: 'hu-HU' });
  const page = await context.newPage();
  try {
    await open(page);
    await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
    await page.waitForTimeout(300);
    await look(page, where, 'globe');
    await enterPlace(page);
    await look(page, where, 'place');
    const share = await page.evaluate(() => document.querySelector('.bottom').getBoundingClientRect().height / innerHeight);
    if (share > 0.46) note(where, `the bars take ${Math.round(share * 100)}% of the screen`);
  } catch (error) {
    note(where, `the check stopped: ${String(error.message).split('\n')[0]}`);
  }
  await context.close();
}

// ---------- "reduce motion": no flight, no fade — the place opens at once ----------
{
  const where = 'reduce motion';
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'en-GB', reducedMotion: 'reduce' });
  const page = await context.newPage();
  try {
    await open(page);
    const started = Date.now();
    await page.locator('.places .chip').first().click();
    await page.locator('.fly').waitFor({ state: 'visible', timeout: ARRIVE_MS });
    if (Date.now() - started > 1500) note(where, `the place took ${Date.now() - started} ms to open`);
  } catch (error) {
    note(where, `the check stopped: ${String(error.message).split('\n')[0]}`);
  }
  await context.close();
}

// ---------- without internet: after the first visit the app and the place open offline ----------
{
  const where = 'offline';
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'en-GB' });
  const page = await context.newPage();
  try {
    await page.goto(`${ORIGIN}/`);
    await page.waitForFunction(() => navigator.serviceWorker?.controller !== null, null, { timeout: 30000 });
    await context.setOffline(true);
    await page.reload();
    await page.locator('.places .chip').first().waitFor({ state: 'visible', timeout: 15000 });
    await enterPlace(page);
    await page.locator('.top .icon-btn').first().click();
    // Every photo of the card, though they load only when scrolled to: each is asked for at once.
    const loaded = await page.locator('dialog[open] img').evaluateAll((imgs) =>
      Promise.all(imgs.map((img) => { img.loading = 'eager'; return img.complete && img.naturalWidth > 0 ? true : new Promise((done) => { img.addEventListener('load', () => done(true), { once: true }); img.addEventListener('error', () => done(false), { once: true }); }); })),
    );
    if (!loaded.length || loaded.includes(false)) note(where, `${loaded.filter((ok) => !ok).length} of ${loaded.length} photos of the card do not open without internet`);
  } catch (error) {
    note(where, `the check stopped: ${String(error.message).split('\n')[0]}`);
  }
  await context.close();
}

await browser.close();

// ---------- without 3D: the cards of the places stay ----------
{
  const where = 'no 3D';
  const flat = await chromium.launch({ args: ['--disable-webgl', '--disable-3d-apis'] });
  const context = await flat.newContext({ viewport: { width: 390, height: 844 }, locale: 'uk-UA' });
  const page = await context.newPage();
  try {
    await page.goto(`${ORIGIN}/`);
    await page.locator('.no3d').waitFor({ state: 'visible', timeout: 10000 });
    await look(page, where, 'message');
    await page.locator('.places .chip').first().click();
    await page.locator('dialog[open]').waitFor({ timeout: 5000 });
    await look(page, where, 'card');
  } catch (error) {
    note(where, `the check stopped: ${String(error.message).split('\n')[0]}`);
  }
  await flat.close();
}

server.close();
if (problems.length) {
  console.error(`audit: ${problems.length} problem(s) in ${checks} looks`);
  for (const text of problems) console.error(`- ${text}`);
  process.exit(1);
}
console.log(`audit: ${checks} looks at ${SIZES.length} sizes in ${LANGS.length} languages, the keyboard, large text, reduce motion, offline and without 3D — no problems`);
