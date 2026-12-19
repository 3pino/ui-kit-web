export type SlideDirection = -1 | 0 | 1;
export type SlideAxis = 'x' | 'y';
export type SlideTargets = HTMLElement | readonly (HTMLElement | null | undefined)[] | null | undefined;

/** Hierarchical path slide direction (+1: into child, -1: up to parent, 0: unrelated or unchanged). */
export function dirSlideDirection(from: string, to: string): SlideDirection {
  if (from === to) return 0;
  if (from === '' || to.startsWith(from + '/')) return 1;
  if (to === '' || from.startsWith(to + '/')) return -1;
  return 0;
}

/** Ordered index or subpage depth slide direction (+1: forward/deeper, -1: backward/shallower, 0: invalid or same). */
export function stepSlideDirection(fromIndex: number, toIndex: number): SlideDirection {
  if (fromIndex < 0 || toIndex < 0 || fromIndex === toIndex) return 0;
  return toIndex > fromIndex ? 1 : -1;
}

export function reducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
}

const SLIDE_MS = 180;
const SLIDE_PX = 24;

export type SlideSnapshotItem = {
  ghost: HTMLElement;
  left: number;
  top: number;
  width: number;
  height: number;
  scrolls: { index: number; top: number; left: number }[];
};

export type SlideSnapshot = {
  ghost: HTMLElement;
  left: number;
  top: number;
  width: number;
  height: number;
  clipTop?: number;
  items?: SlideSnapshotItem[];
};

const activeCleanups = new WeakMap<HTMLElement, () => void>();
const overflowLocks = new WeakMap<HTMLElement, Partial<Record<SlideAxis, { users: number; restore: () => void }>>>();

function lockSlideOverflow(el: HTMLElement, axis: SlideAxis, isHost = false): (() => void) | undefined {
  const prop = axis === 'x' ? 'overflow-x' : 'overflow-y';
  const locks = overflowLocks.get(el) ?? {};
  let lock = locks[axis];
  if (!lock) {
    if (!isHost && getComputedStyle(el).getPropertyValue(prop) !== 'auto') return;
    const overflows = axis === 'x' ? el.scrollWidth > el.clientWidth : el.scrollHeight > el.clientHeight;
    if (overflows) return;
    const value = el.style.getPropertyValue(prop);
    const priority = el.style.getPropertyPriority(prop);
    lock = { users: 0, restore: () => el.style.setProperty(prop, value, priority) };
    locks[axis] = lock;
    overflowLocks.set(el, locks);
    el.style.setProperty(prop, 'hidden', priority);
  }
  const acquired = lock;
  acquired.users += 1;
  return () => {
    acquired.users -= 1;
    if (acquired.users === 0) {
      acquired.restore();
      delete locks[axis];
      if (!locks.x && !locks.y) overflowLocks.delete(el);
    }
  };
}

function normalizeTargets(targets: SlideTargets): HTMLElement[] {
  if (!targets) return [];
  if (!Array.isArray(targets)) return [targets as HTMLElement];
  return targets.filter((el): el is HTMLElement => !!el);
}

/**
 * Default slide targets inside a page host: moves the body content while keeping `.top-bar` (`PanelBar`)
 * and scrollbars stationary.
 */
export function pageSlideTargets(host: HTMLElement | undefined): HTMLElement[] {
  if (!host) return [];
  const page = host.classList.contains('page') ? host : host.querySelector<HTMLElement>('.page');
  if (page) {
    const parts = [...page.children].filter(
      (el): el is HTMLElement =>
        el instanceof HTMLElement && !el.classList.contains('top-bar') && !el.hasAttribute('data-slide-overlay'),
    );
    if (parts.length === 1 && parts[0].classList.contains('page-body') && parts[0].classList.contains('scroll')) {
      const inner = parts[0].querySelector<HTMLElement>(':scope > .page-inner');
      if (inner) return [inner];
    }
    return parts;
  }
  return [...host.children].filter(
    (el): el is HTMLElement =>
      el instanceof HTMLElement && !el.classList.contains('top-bar') && !el.hasAttribute('data-slide-overlay'),
  );
}

function syncClonedControls(srcRoot: HTMLElement, cloneRoot: HTMLElement): { index: number; top: number; left: number }[] {
  const srcAll = [srcRoot, ...srcRoot.querySelectorAll<HTMLElement>('*')];
  const cloneAll = [cloneRoot, ...cloneRoot.querySelectorAll<HTMLElement>('*')];
  const scrolls: { index: number; top: number; left: number }[] = [];
  const len = Math.min(srcAll.length, cloneAll.length);
  for (let i = 0; i < len; i++) {
    const s = srcAll[i];
    const c = cloneAll[i];
    if (s instanceof HTMLInputElement && c instanceof HTMLInputElement) {
      c.value = s.value;
      c.checked = s.checked;
    } else if (s instanceof HTMLTextAreaElement && c instanceof HTMLTextAreaElement) {
      c.value = s.value;
    } else if (s instanceof HTMLSelectElement && c instanceof HTMLSelectElement) {
      c.selectedIndex = s.selectedIndex;
    }
    if (s.scrollTop > 0 || s.scrollLeft > 0) {
      scrolls.push({ index: i, top: s.scrollTop, left: s.scrollLeft });
    }
  }
  return scrolls;
}

/** Clones the current target element(s) and records their geometry relative to `host`'s visible client box. */
export function captureSlideSnapshot(host: HTMLElement | undefined, targets: SlideTargets): SlideSnapshot | null {
  const list = normalizeTargets(targets);
  if (!host || list.length === 0) return null;
  const hr = host.getBoundingClientRect();
  const originLeft = hr.left + host.clientLeft;
  const originTop = hr.top + host.clientTop;
  let clipTop = 0;
  const items: SlideSnapshotItem[] = list.map((target) => {
    const ghost = target.cloneNode(true) as HTMLElement;
    ghost.removeAttribute('id');
    for (const el of ghost.querySelectorAll('[id]')) el.removeAttribute('id');
    for (const ov of ghost.querySelectorAll('[data-slide-overlay]')) ov.remove();
    const scrolls = syncClonedControls(target, ghost);
    const tr = target.getBoundingClientRect();
    const scroller = target.closest<HTMLElement>('.scroll');
    if (scroller && scroller !== host && host.contains(scroller)) {
      const sr = scroller.getBoundingClientRect();
      clipTop = Math.max(clipTop, sr.top - originTop);
    }
    return {
      ghost,
      left: tr.left - originLeft,
      top: tr.top - originTop,
      width: tr.width,
      height: tr.height,
      scrolls,
    };
  });
  const first = items[0];
  return {
    ghost: first.ghost,
    left: first.left,
    top: first.top,
    width: first.width,
    height: first.height,
    clipTop,
    items,
  };
}

/**
 * Slides the old snapshot ghost out within `host`'s viewport while sliding the new target element(s) in from
 * the opposite side. The host itself (scrollbars, borders, PanelBar) stays stationary and the live DOM switches
 * immediately without delaying focus or pointer interaction.
 */
export function runSlideTransition(
  host: HTMLElement | undefined,
  targets: SlideTargets,
  snapshot: SlideSnapshot | null,
  dir: SlideDirection,
  axis: SlideAxis = 'x',
): void {
  const list = normalizeTargets(targets);
  if (!host || list.length === 0 || dir === 0 || reducedMotion()) return;
  if (typeof list[0].animate !== 'function') return;

  activeCleanups.get(host)?.();

  const prevPos = host.style.position;
  const changedPos = getComputedStyle(host).position === 'static';
  if (changedPos) host.style.position = 'relative';

  // A transform can extend the scrollable area even though the layout width did not change.
  const unlockScrollbars = [lockSlideOverflow(host, 'x', true), lockSlideOverflow(host, 'y', true)];
  const innerAncestors = new Set<HTMLElement>();
  for (const target of list) {
    for (let el = target.parentElement; el && el !== host && host.contains(el); el = el.parentElement) {
      innerAncestors.add(el);
    }
  }
  for (const el of innerAncestors) unlockScrollbars.push(lockSlideOverflow(el, axis));

  const topBar = host.querySelector<HTMLElement>(':scope > .top-bar, :scope > .page > .top-bar');
  const prevBarStyles = topBar
    ? { position: topBar.style.position, zIndex: topBar.style.zIndex, background: topBar.style.background }
    : null;
  let barBottom = 0;
  if (topBar) {
    const hr = host.getBoundingClientRect();
    const br = topBar.getBoundingClientRect();
    barBottom = Math.max(0, br.bottom - (hr.top + host.clientTop));
    if (getComputedStyle(topBar).position === 'static') topBar.style.position = 'relative';
    topBar.style.zIndex = '3';
    if (!topBar.style.background) topBar.style.background = 'var(--bg)';
  }

  let overlay: HTMLDivElement | null = null;
  const anims: Animation[] = [];
  let remaining = 0;
  let cleaned = false;

  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    if (activeCleanups.get(host) === cleanup) activeCleanups.delete(host);
    for (const a of anims) {
      a.onfinish = null;
      a.oncancel = null;
      a.cancel?.();
    }
    overlay?.remove();
    overlay = null;
    if (changedPos) host.style.position = prevPos;
    for (const unlock of unlockScrollbars) unlock?.();
    if (topBar && prevBarStyles) {
      topBar.style.position = prevBarStyles.position;
      topBar.style.zIndex = prevBarStyles.zIndex;
      topBar.style.background = prevBarStyles.background;
    }
  };
  const finishAnim = () => {
    remaining -= 1;
    if (remaining <= 0) cleanup();
  };
  activeCleanups.set(host, cleanup);

  const fn = axis === 'y' ? 'translateY' : 'translateX';

  if (snapshot) {
    const items = snapshot.items ?? [
      {
        ghost: snapshot.ghost,
        left: snapshot.left,
        top: snapshot.top,
        width: snapshot.width,
        height: snapshot.height,
        scrolls: [],
      },
    ];
    const clipInsetTop = Math.max(0, snapshot.clipTop ?? 0, barBottom);
    overlay = document.createElement('div');
    overlay.setAttribute('aria-hidden', 'true');
    overlay.setAttribute('data-slide-overlay', '');
    const leftCss =
      host.scrollLeft === 0
        ? 'left:0;width:100%;'
        : `left:${host.scrollLeft}px;width:${Math.min(host.clientWidth, Math.max(0, host.scrollWidth - host.scrollLeft))}px;`;
    const topOffset = host.scrollTop + clipInsetTop;
    const topCss =
      topOffset === 0
        ? 'top:0;height:100%;'
        : `top:${topOffset}px;height:${Math.max(0, Math.min(host.clientHeight - clipInsetTop, host.scrollHeight - topOffset))}px;`;
    overlay.style.cssText = `position:absolute;${topCss}${leftCss}pointer-events:none;overflow:hidden;z-index:2;`;
    host.appendChild(overlay);

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const g = i === 0 ? snapshot.ghost : item.ghost;
      g.style.position = 'absolute';
      g.style.left = `${item.left}px`;
      g.style.top = `${item.top - clipInsetTop}px`;
      g.style.margin = '0';
      g.style.pointerEvents = 'none';
      if (item.width > 0) g.style.width = `${item.width}px`;
      if (item.height > 0) g.style.height = `${item.height}px`;
      overlay.appendChild(g);
      if (item.scrolls.length > 0) {
        const cloneNodes = [g, ...g.querySelectorAll<HTMLElement>('*')];
        for (const sc of item.scrolls) {
          const node = cloneNodes[sc.index];
          if (node) {
            node.scrollTop = sc.top;
            node.scrollLeft = sc.left;
          }
        }
      }
      if (typeof g.animate === 'function') {
        const ga = g.animate(
          [
            { transform: `${fn}(0)`, opacity: 1 },
            { transform: `${fn}(${-dir * SLIDE_PX}px)`, opacity: 0 },
          ],
          { duration: SLIDE_MS, easing: 'ease-out', fill: 'forwards' },
        );
        anims.push(ga);
        remaining += 1;
        ga.onfinish = finishAnim;
        ga.oncancel = finishAnim;
      }
    }
  }

  for (const target of list) {
    if (typeof target.animate !== 'function') continue;
    const ta = target.animate(
      [
        { transform: `${fn}(${dir * SLIDE_PX}px)`, opacity: 0.45 },
        { transform: `${fn}(0)`, opacity: 1 },
      ],
      { duration: SLIDE_MS, easing: 'ease-out' },
    );
    anims.push(ta);
    remaining += 1;
    ta.onfinish = finishAnim;
    ta.oncancel = finishAnim;
  }

  if (remaining === 0) cleanup();
}
