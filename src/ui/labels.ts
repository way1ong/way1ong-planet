// Names over the picture: a place on the globe, a pyramid in a place. Each is a button for the finger and the mouse;
// the keyboard has the same choices as buttons in the bars below, so the layer is hidden from screen readers.
import { h } from './dom.ts';

export interface Labels {
  el: HTMLElement;
  /** The names shown now, each with what a press of it does. */
  set(items: { id: string; text: string; pick(): void }[]): void;
  /** Where a name stands, CSS px from the canvas corner; null — hidden (behind the camera or the globe). */
  move(id: string, at: { x: number; y: number } | null): void;
}

/** Between a place's mark and its name, CSS px. */
const GAP = 10;

/** `resized` — a name has changed its size (the text was made larger): the names should be placed again. */
export function createLabels(kind: 'place' | 'monument', resized: () => void): Labels {
  const el = h('div', { class: 'labels', 'aria-hidden': 'true' });
  const buttons = new Map<string, HTMLButtonElement>();
  const watch = new ResizeObserver(resized);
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
    move(id, at) {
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
    },
  };
}
