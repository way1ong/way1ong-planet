// The screen: the globe with the places to fly to, the flight over it, and a place with its free flight; the bars,
// the notes, the card of a place and the menu. Everything is drawn only when something has changed.
import { PLANET } from '../config.ts';
import { above, facing, flightProgress, globeFlightAt, turnGlobe, zoomGlobe, type GlobeFlight, type GlobeView } from '../core/globe.ts';
import { middleOf, PLACES, PLACE_IDS, type PlaceId } from '../core/places.ts';
import { firstView, holdSpeed, moveBy, nearestSolid, sceneFlightAt, stepLength, turnView, visitView, type FreeView, type SceneFlight } from '../core/scene.ts';
import { createCardDialog } from './card-dialog.ts';
import { attachControls } from './controls.ts';
import { h } from './dom.ts';
import { createGlobe } from './globe-view.ts';
import { dict, fmt, pickLang, type Dict } from './i18n.ts';
import { createLabels } from './labels.ts';
import { createMenuDialog } from './menu-dialog.ts';
import { onUpdateReady, type ApplyUpdate } from './offline.ts';
import { loadPlace, lookFrom, type PlaceScene } from './place-view.ts';
import { createStage } from './stage.ts';

/** The choices kept on this device: only the language. */
const STORE = 'way1ong-planet';

function loadSettings(): { lang?: string } {
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORE) ?? '{}') as { lang?: unknown };
    return typeof saved.lang === 'string' ? { lang: saved.lang } : {};
  } catch {
    return {};
  }
}

function saveSettings(settings: { lang: string }): void {
  try {
    window.localStorage.setItem(STORE, JSON.stringify(settings));
  } catch {
    // A browser that keeps nothing: the choice lasts until the page is closed.
  }
}

/** On the globe; flying over it to a place; waiting for the place's scene; in a place. */
type Mode = 'globe' | 'flying' | 'loading' | 'place';

export function startApp(root: HTMLElement): void {
  let lang = pickLang(loadSettings().lang ?? null, navigator.languages ?? [navigator.language]);
  let d: Dict = dict(lang);
  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- the page ----------
  const canvas = h('canvas', { tabindex: 0, role: 'img' });
  const relabel = () => {
    dirty = true;
  };
  const globeLabels = createLabels('place', relabel);
  const placeLabels = createLabels('monument', relabel);
  const stageEl = h('div', { class: 'stage' }, canvas, globeLabels.el, placeLabels.el);
  const fade = h('div', { class: 'fade', 'aria-hidden': 'true' });
  const title = h('h1', { class: 'top__name' });
  const line = h('p', { class: 'top__line', 'aria-live': 'polite' });
  const cardBtn = h('button', { class: 'icon-btn', type: 'button', hidden: true }, h('span', { class: 'icon-info', 'aria-hidden': 'true' }, 'i'));
  const menuBtn = h('button', { class: 'icon-btn', type: 'button' }, h('span', { class: 'icon-menu', 'aria-hidden': 'true' }));
  const top = h('header', { class: 'top' }, h('div', { class: 'top__text' }, title, line), cardBtn, menuBtn);

  const noteText = h('p', { class: 'note__text' });
  const noteClose = h('button', { class: 'icon-btn', type: 'button' }, h('span', { class: 'icon-close', 'aria-hidden': 'true' }));
  const note = h('div', { class: 'note', hidden: true }, noteText, noteClose);

  const updateText = h('p', { class: 'update__words', role: 'status' });
  const updateBtn = h('button', { class: 'btn', type: 'button' });
  const updateClose = h('button', { class: 'icon-btn', type: 'button' }, h('span', { class: 'icon-close', 'aria-hidden': 'true' }));
  const updateBox = h('div', { class: 'update', hidden: true }, h('div', { class: 'update__text' }, updateText, updateBtn), updateClose);

  // The places to fly to: buttons, so the keyboard and a screen reader reach them as the finger reaches the marks.
  const placeChips = new Map<PlaceId, HTMLButtonElement>();
  const placesList = h('ul', { class: 'chips' });
  for (const id of PLACE_IDS) {
    const button = h('button', { class: 'chip', type: 'button' });
    button.addEventListener('click', () => flyTo(id));
    placeChips.set(id, button);
    placesList.append(h('li', {}, button));
  }
  const placesBar = h('nav', { class: 'bar places' }, placesList);

  // In a place: "Back" and "Forward" for the thumb; the way back to the globe and the monuments to fly to.
  const backBtn = h('button', { class: 'chip chip--fly', type: 'button' });
  const forwardBtn = h('button', { class: 'chip chip--fly', type: 'button' });
  const flyBar = h('div', { class: 'bar fly', role: 'group', hidden: true }, backBtn, forwardBtn);
  const toGlobeBtn = h('button', { class: 'chip chip--globe', type: 'button' });
  const monumentsList = h('ul', { class: 'chips' });
  const monumentsBar = h('nav', { class: 'bar monuments', hidden: true }, toGlobeBtn, monumentsList);
  const noGraphics = h('div', { class: 'no3d', hidden: true }, h('p', { class: 'no3d__text' }));

  const bottom = h('div', { class: 'bottom' }, flyBar, monumentsBar, placesBar);
  const main = h('main', { class: 'app' }, stageEl, fade, top, note, updateBox, noGraphics, bottom);
  main.style.setProperty('--fade-ms', `${PLANET.globe.fadeMs / 2}ms`);
  const card = createCardDialog();
  const menu = createMenuDialog();
  root.replaceChildren(main, card.el, menu.el);

  const stage = createStage(canvas);

  // ---------- state ----------
  let mode: Mode = 'globe';
  let globeView: GlobeView = { ...PLANET.globe.start };
  let globeFlight: GlobeFlight | null = null;
  let flyingTo: PlaceId | null = null;
  /** A place whose scene could not be fetched: said in the heading until the next flight. */
  let failed: PlaceId | null = null;
  let placeId: PlaceId | null = null;
  let placeScene: PlaceScene | null = null;
  /** Scenes fetched or being fetched: the flight starts the fetching, so the scene is mostly ready on arrival. */
  const scenes = new Map<PlaceId, Promise<PlaceScene>>();
  let view: FreeView = { at: [0, PLANET.scene.eyeM, 0], yaw: 0, pitch: 0 };
  let sceneFlight: SceneFlight | null = null;
  /** "Forward" (1) or "Back" (-1) is held down. */
  let thrust = 0;
  let nearNow: string | null = null;
  let cardFor: PlaceId | null = null;
  let dirty = true;

  const placeName = (id: PlaceId) => d.places[id].name;
  const monumentName = (id: string) => d.monuments[id as keyof Dict['monuments']] ?? id;

  // ---------- words ----------
  /** The heading and the line under it say where one is and what is happening. */
  function describe(): void {
    title.textContent = mode === 'place' && placeId ? placeName(placeId) : d.app.title;
    if (mode === 'flying' && flyingTo) line.textContent = fmt(d.status.flying, { name: placeName(flyingTo) });
    else if (mode === 'loading' && flyingTo) line.textContent = fmt(d.status.loading, { name: placeName(flyingTo) });
    else if (mode === 'place') line.textContent = nearNow ? fmt(d.place.near, { name: monumentName(nearNow) }) : '';
    else line.textContent = failed ? fmt(d.status.failed, { name: placeName(failed) }) : '';
    canvas.setAttribute('aria-label', mode === 'place' && placeId ? fmt(d.place.canvas, { name: placeName(placeId) }) : d.globe.canvas);
  }

  /** The hint of the globe or of a place; once closed, it stays closed while the app is open. */
  const closedHints = new Set<'globe' | 'place'>();
  let hintKind: 'globe' | 'place' = 'globe';
  function hint(kind: 'globe' | 'place'): void {
    hintKind = kind;
    noteText.textContent = kind === 'globe' ? d.globe.hint : d.place.hint;
    note.hidden = closedHints.has(kind) || !stage;
  }
  noteClose.addEventListener('click', () => {
    closedHints.add(hintKind);
    note.hidden = true;
  });

  function setMonuments(): void {
    monumentsList.replaceChildren();
    if (!placeScene) return;
    for (const s of placeScene.solids) {
      const button = h('button', { class: 'chip', type: 'button' }, monumentName(s.id));
      button.addEventListener('click', () => visit(s.id));
      monumentsList.append(h('li', {}, button));
    }
    placeLabels.set(placeScene.labels.map((l) => ({ id: l.id, text: monumentName(l.id), pick: () => visit(l.id) })));
  }

  function setTexts(): void {
    document.documentElement.lang = lang;
    document.querySelector('meta[name="description"]')?.setAttribute('content', d.meta.description);
    cardBtn.setAttribute('aria-label', d.place.card);
    menuBtn.setAttribute('aria-label', d.menu.open);
    noteClose.setAttribute('aria-label', d.actions.close);
    updateClose.setAttribute('aria-label', d.actions.close);
    updateBtn.textContent = d.update.apply;
    if (applyUpdate) updateText.textContent = d.update.ready;
    placesBar.setAttribute('aria-label', d.globe.places);
    for (const [id, button] of placeChips) button.textContent = placeName(id);
    flyBar.setAttribute('aria-label', d.place.fly);
    backBtn.textContent = d.place.back;
    forwardBtn.textContent = d.place.forward;
    toGlobeBtn.textContent = d.place.toGlobe;
    monumentsBar.setAttribute('aria-label', d.place.monuments);
    globeLabels.set(PLACE_IDS.map((id) => ({ id, text: placeName(id), pick: () => flyTo(id) })));
    setMonuments();
    const message = noGraphics.querySelector('p');
    if (message) message.textContent = d.no3d;
    hint(hintKind);
    describe();
    dirty = true;
  }

  function setLang(code: string): void {
    lang = code;
    d = dict(code);
    saveSettings({ lang: code });
    setTexts();
    if (menu.el.open) menu.open(d, lang, setLang);
    if (card.el.open && cardFor) card.open(d, lang, cardFor);
  }

  /** Which bars and names are shown: the places on the globe, the free flight in a place. */
  function showBars(): void {
    const inPlace = mode === 'place';
    placesBar.hidden = inPlace;
    flyBar.hidden = !inPlace;
    monumentsBar.hidden = !inPlace;
    cardBtn.hidden = !inPlace;
    globeLabels.el.hidden = inPlace;
    placeLabels.el.hidden = !inPlace;
  }

  // ---------- going to a place and back ----------
  function openCard(id: PlaceId): void {
    cardFor = id;
    card.open(d, lang, id);
  }

  function fadeOut(): Promise<void> {
    if (reducedMotion()) return Promise.resolve();
    fade.classList.add('fade--on');
    return new Promise((done) => window.setTimeout(done, PLANET.globe.fadeMs / 2));
  }

  function fadeIn(): void {
    fade.classList.remove('fade--on');
  }

  function flyTo(id: PlaceId): void {
    if (!stage) {
      openCard(id);
      return;
    }
    if (mode !== 'globe') return;
    failed = null;
    flyingTo = id;
    // Whoever has flown has understood the globe: its hint is not needed any more.
    closedHints.add('globe');
    note.hidden = true;
    if (!scenes.has(id)) scenes.set(id, loadPlace(id, stage));
    globeFlight = { from: globeView, to: above(middleOf(PLACES[id]), PLANET.globe.arrive), startedAt: performance.now(), durationMs: reducedMotion() ? 0 : PLANET.globe.flightMs };
    mode = 'flying';
    describe();
    dirty = true;
  }

  async function arrive(id: PlaceId): Promise<void> {
    mode = 'loading';
    describe();
    let scene: PlaceScene;
    try {
      scene = await (scenes.get(id) as Promise<PlaceScene>);
    } catch {
      // No connection on the first visit: the camera stays over the place; the next press tries again.
      scenes.delete(id);
      failed = id;
      flyingTo = null;
      mode = 'globe';
      describe();
      return;
    }
    await fadeOut();
    placeId = id;
    placeScene = scene;
    flyingTo = null;
    view = firstView(PLANET.places[id]);
    sceneFlight = null;
    thrust = 0;
    nearNow = null;
    mode = 'place';
    setMonuments();
    showBars();
    hint('place');
    describe();
    dirty = true;
    fadeIn();
  }

  async function backToGlobe(): Promise<void> {
    if (mode !== 'place' || !placeId) return;
    const id = placeId;
    thrust = 0;
    await fadeOut();
    globeView = above(middleOf(PLACES[id]), PLANET.globe.leave);
    placeId = null;
    placeScene = null;
    sceneFlight = null;
    mode = 'globe';
    showBars();
    hint('globe');
    describe();
    dirty = true;
    fadeIn();
  }

  /** To a monument of the place: off to one side of it, looking at it. */
  function visit(id: string): void {
    if (mode !== 'place' || !placeScene) return;
    const solid = placeScene.solids.find((s) => s.id === id);
    if (!solid) return;
    sceneFlight = { from: view, to: visitView(solid), startedAt: performance.now(), durationMs: reducedMotion() ? 0 : PLANET.scene.visitMs };
    dirty = true;
  }

  function step(way: number): void {
    if (mode !== 'place' || !placeScene) return;
    sceneFlight = null;
    view = moveBy(view, way * stepLength(view.at, placeScene.solids), placeScene.solids, placeScene.ground);
    dirty = true;
  }

  // "Forward" and "Back": a press is one step, a hold flies on until it is let go.
  for (const [button, way] of [[forwardBtn, 1], [backBtn, -1]] as const) {
    let held = false;
    button.addEventListener('pointerdown', (event) => {
      held = true;
      thrust = way;
      sceneFlight = null;
      button.setPointerCapture(event.pointerId);
    });
    const release = () => {
      thrust = 0;
    };
    button.addEventListener('pointerup', release);
    button.addEventListener('pointercancel', release);
    button.addEventListener('lostpointercapture', release);
    button.addEventListener('click', () => {
      // A finger or the mouse has already flown while it was down; the keyboard takes one step.
      if (!held) step(way);
      held = false;
    });
  }

  toGlobeBtn.addEventListener('click', () => void backToGlobe());
  cardBtn.addEventListener('click', () => {
    if (placeId) openCard(placeId);
  });
  menuBtn.addEventListener('click', () => menu.open(d, lang, setLang));

  // ---------- a new version ----------
  let applyUpdate: ApplyUpdate | null = null;
  /** The hint stands under the note of the update: how much room that one takes. */
  const roomForUpdate = () => main.style.setProperty('--update-room', updateBox.hidden ? '0px' : `${updateBox.offsetHeight + 8}px`);
  new ResizeObserver(roomForUpdate).observe(updateBox);
  onUpdateReady((apply) => {
    applyUpdate = apply;
    updateText.textContent = d.update.ready;
    updateBox.hidden = false;
    roomForUpdate();
  });
  updateBtn.addEventListener('click', () => {
    updateBtn.disabled = true;
    applyUpdate?.();
  });
  updateClose.addEventListener('click', () => {
    updateBox.hidden = true;
    roomForUpdate();
  });

  // ---------- without 3D: the cards of the places stay ----------
  if (!stage) {
    canvas.hidden = true;
    noGraphics.hidden = false;
    main.classList.add('app--no3d');
    setTexts();
    return;
  }

  const globe = createGlobe(stage);
  globe.onLoad = () => {
    dirty = true;
  };
  stage.onRestore = () => {
    dirty = true;
  };

  attachControls(canvas, {
    drag(across, down) {
      if (mode === 'globe') globeView = turnGlobe(globeView, across, down);
      else if (mode === 'place') {
        sceneFlight = null;
        view = turnView(view, across, down);
      } else return;
      dirty = true;
    },
    zoom(factor) {
      if (mode === 'globe') globeView = zoomGlobe(globeView, factor);
      else if (mode === 'place' && placeScene) {
        // Nearer on the wheel, the keys or two fingers is forward; farther is back — a step for each notch.
        sceneFlight = null;
        const steps = -Math.log(factor) / Math.log(PLANET.zoomStep);
        view = moveBy(view, steps * stepLength(view.at, placeScene.solids), placeScene.solids, placeScene.ground);
      } else return;
      dirty = true;
    },
    tap(x, y) {
      if (mode !== 'globe') return;
      for (const id of PLACE_IDS) {
        if (facing(globeView, middleOf(PLACES[id])) < PLANET.globe.markerFacing) continue;
        const at = stage.onScreen(globe.marks[id]);
        if (at && Math.hypot(at.x - x, at.y - y) <= PLANET.tap.reachPx) {
          flyTo(id);
          return;
        }
      }
    },
  });

  function draw(): void {
    if (!stage) return;
    if (mode === 'place' && placeScene) {
      lookFrom(stage, view);
      stage.renderer.render(placeScene.scene, stage.camera);
      for (const l of placeScene.labels) {
        const far = Math.hypot(l.at[0] - view.at[0], l.at[1] - view.at[1], l.at[2] - view.at[2]);
        placeLabels.move(l.id, stage.onScreen(l.at), far);
      }
      placeLabels.settle();
      const near = nearestSolid(view.at, placeScene.solids)?.solid.id ?? null;
      if (near !== nearNow) {
        nearNow = near;
        describe();
      }
      return;
    }
    globe.look(globeView);
    stage.renderer.render(globe.scene, stage.camera);
    for (const id of PLACE_IDS) {
      const seen = mode === 'globe' && facing(globeView, middleOf(PLACES[id])) >= PLANET.globe.markerFacing;
      globeLabels.move(id, seen ? stage.onScreen(globe.marks[id]) : null);
    }
    globeLabels.settle();
  }

  let last = performance.now();
  function frame(now: number): void {
    const elapsed = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    if (stage?.resize()) dirty = true;
    if (mode === 'flying' && globeFlight) {
      globeView = globeFlightAt(globeFlight, now);
      dirty = true;
      if (flightProgress(globeFlight, now) >= 1) {
        globeFlight = null;
        if (flyingTo) void arrive(flyingTo);
      }
    }
    if (mode === 'place' && placeScene) {
      if (sceneFlight) {
        const at = sceneFlightAt(sceneFlight, now);
        view = at.view;
        if (at.done) sceneFlight = null;
        dirty = true;
      }
      if (thrust !== 0) {
        view = moveBy(view, thrust * holdSpeed(view.at, placeScene.solids) * elapsed, placeScene.solids, placeScene.ground);
        dirty = true;
      }
    }
    if (dirty) {
      dirty = false;
      draw();
    }
    window.requestAnimationFrame(frame);
  }

  showBars();
  setTexts();
  hint('globe');
  window.requestAnimationFrame(frame);
}
