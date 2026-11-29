// Names over the picture: a place on the globe, a pyramid in a place. Each is a button for the finger and the mouse;
// the keyboard has the same choices as buttons in the bars below, so the layer is hidden from screen readers.
import { h } from './dom.ts';

export interface Labels {
  el: HTMLElement;
  /** The names shown now, each with what a press of it does. */
  set(items: { id: string; text: string; pick(): void }[]): void;
  /**
   * Where a name stands, CSS px from the canvas corner; null — hidden (behind the camera or the globe). `far` — how
   * far its thing is from the camera: where two names would lie on one another, the nearer thing keeps its name.
   */
  move(id: string, at: { x: number; y: number } | null, far?: number): void;
  /** After every name has been moved: of names lying on one another only the nearest is shown. */
  settle(): void;
}

/** Between a place's mark and its name, CSS px. */
const GAP = 10;

/** `resized` — a name has changed its size (the text was made larger): the names should be placed again. */
export function createLabels(kind: 'place' | 'monument', resized: () => void): Labels {
  const el = h('div', { class: 'labels', 'aria-hidden': 'true' });
  const buttons = new Map<string, HTMLButtonElement>();
  const watch = new ResizeObserver(resized);
  /** The names placed since the last settling: their boxes on the screen and how far their things are. */
  let placed: { button: HTMLButtonElement; left: number; top: number; w: number; h: number; far: number }[] = [];
  return {
    el,
    set(items) {
      buttons.clear();
      watch.disconnect();
      el.replaceChildren();
      for (const item of items) {
        const button = h('button', { class: `label label--${kind}`, type: 'button', tabindex: -1, hidden: true }, item.text);
        button.addEventListener('click', item.pick);
        buttons.set(item.id, button);
        el.append(button);
        watch.observe(button);
      }
    },
    move(id, at, far = 0) {
      const button = buttons.get(id);
      if (!button) return;
      const width = el.clientWidth;
      const inside = at !== null && at.x >= 0 && at.y >= 0 && at.x <= width && at.y <= el.clientHeight;
      button.hidden = !inside;
      if (!inside) return;
      // The whole name stays on the screen: a pyramid's name over its top slides in from the edge; a place's name
      // stands right of its mark, or left of it near the right edge, or as far in as the screen allows.
      const w = button.offsetWidth;
      let left: number;
      if (kind === 'monument') left = Math.min(width - w, Math.max(0, at.x - w / 2));
      else {
        left = at.x + GAP;
        if (left + w > width) left = at.x - GAP - w;
        left = Math.min(width - w, Math.max(0, left));
      }
      button.style.transform = `translate(${Math.round(left)}px, ${Math.round(at.y)}px)`;
      const h = button.offsetHeight;
      // A pyramid's name stands over its point, a place's name beside its mark (app.css).
      placed.push({ button, left, top: kind === 'monument' ? at.y - h : at.y - h / 2, w, h, far });
    },
    settle() {
      const kept: typeof placed = [];
      for (const label of placed.sort((a, b) => a.far - b.far)) {
        const onAnother = kept.some((k) => label.left < k.left + k.w && k.left < label.left + label.w && label.top < k.top + k.h && k.top < label.top + label.h);
        if (onAnother) label.button.hidden = true;
        else kept.push(label);
      }
      placed = [];
    },
  };
}
