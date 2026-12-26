// The background behind the selected item of NavBar. It slides to the item that is pressed (.nav-bar-indicator of
// @3pino/design-system). The indicator is the first child of the bar, and the items follow it. While it is not placed
// (nothing selected, the bar not shown), it has no -on class and the selected item keeps its own background.

type Box = { x: number; y: number; w: number; h: number };

const SELECTED = ':scope > .nav-bar-item-selected';

/** The place of `item` in the bar's padding box. null when it is not laid out (not selected, or hidden) */
function measure(bar: HTMLElement, item: Element | null): Box | null {
  if (!item) return null;
  const r = item.getBoundingClientRect();
  if (!r.width || !r.height) return null;
  const b = bar.getBoundingClientRect();
  return {
    x: r.left - b.left - bar.clientLeft + bar.scrollLeft,
    y: r.top - b.top - bar.clientTop + bar.scrollTop,
    w: r.width,
    h: r.height,
  };
}

const same = (a: Box, b: Box) => a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;

export function navIndicator(el: HTMLElement) {
  const bar = el.parentElement!;
  let at: Box | null = null;

  /** Puts the indicator behind the selected item. `slide` lets it move there; it jumps when it was not shown before */
  function place(slide: boolean): void {
    const box = measure(bar, bar.querySelector(SELECTED));
    if (!box) {
      el.classList.remove('nav-bar-indicator-on', 'nav-bar-indicator-ready');
      at = null;
      return;
    }
    // Nothing moved: a slide that is running goes on
    if (at && same(at, box)) return;
    const jump = !slide || !at;
    if (jump) el.classList.remove('nav-bar-indicator-ready');
    el.style.setProperty('--nav-indicator-w', `${box.w}px`);
    el.style.setProperty('--nav-indicator-h', `${box.h}px`);
    el.style.setProperty('transform', `translate(${box.x}px, ${box.y}px)`);
    el.classList.add('nav-bar-indicator-on');
    if (jump) {
      // Settle here before the transition is on again, so that only later moves slide
      void el.offsetWidth;
      el.classList.add('nav-bar-indicator-ready');
    }
    at = box;
  }

  // Sizes: the window, the screen's orientation, the text size, and a bar that comes back from display: none.
  // Items are followed too: a taller item moves the ones after it without changing the bar's size
  const resized = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => place(false));

  return {
    /** Another item was selected */
    select(): void {
      place(true);
    },
    /** The items were added, removed or reordered (and the first placement) */
    reset(): void {
      resized?.disconnect();
      for (const target of [bar, ...bar.querySelectorAll(':scope > .nav-bar-item')]) resized?.observe(target, { box: 'border-box' });
      place(false);
    },
    destroy(): void {
      resized?.disconnect();
    },
  };
}
