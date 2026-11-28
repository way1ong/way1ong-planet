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

export function createLabels(kind: string): Labels {
  const el = h('div', { class: 'labels', 'aria-hidden': 'true' });
  const buttons = new Map<string, HTMLButtonElement>();
  return {
    el,
    set(items) {
      buttons.clear();
      el.replaceChildren();
      for (const item of items) {
        const button = h('button', { class: `label label--${kind}`, type: 'button', tabindex: -1, hidden: true }, item.text);
        button.addEventListener('click', item.pick);
        buttons.set(item.id, button);
        el.append(button);
      }
    },
    move(id, at) {
      const button = buttons.get(id);
      if (!button) return;
      const inside = at !== null && at.x >= 0 && at.y >= 0 && at.x <= el.clientWidth && at.y <= el.clientHeight;
      button.hidden = !inside;
      if (inside) button.style.transform = `translate(${Math.round(at.x)}px, ${Math.round(at.y)}px)`;
    },
  };
}
