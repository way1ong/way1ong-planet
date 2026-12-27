// Looking around: a drag, two fingers or the wheel, and the keys (arrows, plus, minus). It only reports what the
// person asks for, as shares of the screen's shorter side; the app decides what that means on the globe and in a
// place.
import { PLANET } from '../config.ts';

export interface ControlEvents {
  /** A drag by these shares of the shorter side: right and down are positive. */
  drag(across: number, down: number): void;
  /** Two fingers or the wheel: nearer below one, farther above one. */
  zoom(factor: number): void;
  /** A short touch that did not drag: where it landed, CSS px from the element's corner. */
  tap?(x: number, y: number): void;
  /** A finger or the mouse has begun to drag. */
  grab?(): void;
}

/** One press of an arrow key turns by this share of the screen (C). */
const KEY_SHARE = 0.06;

export function attachControls(el: HTMLElement, events: ControlEvents): () => void {
  const pointers = new Map<number, { x: number; y: number }>();
  const shorter = () => Math.max(1, Math.min(el.clientWidth, el.clientHeight));
  const spread = () => {
    const [a, b] = [...pointers.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };

  // A touch that neither dragged nor lasted is a tap; a second finger makes it a pinch, never a tap.
  let touch: { id: number; x: number; y: number; at: number; moved: boolean } | null = null;
  const down = (e: PointerEvent) => {
    touch = pointers.size === 0 ? { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp, moved: false } : null;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    el.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    const before = pointers.get(e.pointerId);
    if (!before) return;
    const wasApart = spread();
    if (touch && !touch.moved && Math.hypot(e.clientX - touch.x, e.clientY - touch.y) > PLANET.tap.slopPx) {
      touch.moved = true;
      events.grab?.();
    }
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) events.drag((e.clientX - before.x) / shorter(), (e.clientY - before.y) / shorter());
    else if (wasApart > 0 && spread() > 0) events.zoom(wasApart / spread());
  };
  const up = (e: PointerEvent) => {
    pointers.delete(e.pointerId);
    const tapped = touch && touch.id === e.pointerId && e.type === 'pointerup' && !touch.moved && e.timeStamp - touch.at <= PLANET.tap.ms;
    touch = null;
    if (tapped && events.tap) {
      const box = el.getBoundingClientRect();
      events.tap(e.clientX - box.left, e.clientY - box.top);
    }
  };
  const wheel = (e: WheelEvent) => {
    e.preventDefault();
    events.zoom(e.deltaY > 0 ? PLANET.zoomStep : 1 / PLANET.zoomStep);
  };
  const key = (e: KeyboardEvent) => {
    const moves: Record<string, () => void> = {
      ArrowLeft: () => events.drag(KEY_SHARE, 0),
      ArrowRight: () => events.drag(-KEY_SHARE, 0),
      ArrowUp: () => events.drag(0, KEY_SHARE),
      ArrowDown: () => events.drag(0, -KEY_SHARE),
      '+': () => events.zoom(1 / PLANET.zoomStep),
      '=': () => events.zoom(1 / PLANET.zoomStep),
      '-': () => events.zoom(PLANET.zoomStep),
    };
    const action = moves[e.key];
    if (!action) return;
    e.preventDefault();
    action();
  };

  el.addEventListener('pointerdown', down);
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('wheel', wheel, { passive: false });
  el.addEventListener('keydown', key);
  return () => {
    el.removeEventListener('pointerdown', down);
    el.removeEventListener('pointermove', move);
    el.removeEventListener('pointerup', up);
    el.removeEventListener('pointercancel', up);
    el.removeEventListener('wheel', wheel);
    el.removeEventListener('keydown', key);
  };
}
