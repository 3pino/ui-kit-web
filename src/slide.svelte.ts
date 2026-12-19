import { getContext, hasContext, setContext, untrack } from 'svelte';
import {
  captureSlideSnapshot,
  dirSlideDirection,
  pageSlideTargets,
  runSlideTransition,
  stepSlideDirection,
  type SlideAxis,
  type SlideDirection,
  type SlideSnapshot,
  type SlideTargets,
} from './slide';

const SLIDE_WINDOW_MS = 250;
const SLIDE_HOST_CTX = Symbol('3pino.slideHost');

type SlideHostContext = {
  host: () => HTMLElement | undefined;
  tab: () => string;
};

export type WatchSlideOptions<K> = {
  key: () => K;
  transition: (from: K, to: K) => { dir: SlideDirection; axis?: SlideAxis } | SlideDirection;
  host: () => HTMLElement | undefined;
  targets?: () => SlideTargets;
  ready?: () => boolean;
  keepPending?: () => boolean;
  beforePlay?: () => void;
};

/**
 * Watches reactive navigation state `key()`: captures a DOM snapshot in `$effect.pre` before Svelte
 * updates the view, then runs the slide transition once the destination target is mounted and ready.
 */
export function watchSlide<K>(opts: WatchSlideOptions<K>): void {
  let lastKey = untrack(opts.key);
  let pending: { dir: SlideDirection; axis: SlideAxis; snap: SlideSnapshot | null; at: number } = {
    dir: 0,
    axis: 'x',
    snap: null,
    at: 0,
  };
  const resolveTargets = (): SlideTargets => (opts.targets ? opts.targets() : pageSlideTargets(opts.host()));

  $effect.pre(() => {
    const cur = opts.key();
    if (cur !== lastKey) {
      const prev = lastKey;
      lastKey = cur;
      const res = untrack(() => opts.transition(prev, cur));
      const dir = typeof res === 'number' ? res : res.dir;
      const axis: SlideAxis = typeof res === 'number' ? 'x' : (res.axis ?? 'x');
      pending =
        dir === 0
          ? { dir: 0, axis: 'x', snap: null, at: 0 }
          : {
              dir,
              axis,
              snap: untrack(() => captureSlideSnapshot(opts.host(), resolveTargets())),
              at: Date.now(),
            };
    }
  });

  $effect(() => {
    void opts.key();
    const keep = opts.keepPending ? opts.keepPending() : true;
    const ready = opts.ready ? opts.ready() : true;
    const targets = resolveTargets();
    const hasTarget = Array.isArray(targets) ? targets.some(Boolean) : !!targets;
    if (pending.dir === 0) return;
    if (!keep) {
      pending = { dir: 0, axis: 'x', snap: null, at: 0 };
      return;
    }
    if (!ready || !hasTarget) return;
    const s = pending;
    pending = { dir: 0, axis: 'x', snap: null, at: 0 };
    if (Date.now() - s.at > SLIDE_WINDOW_MS) return;
    untrack(() => {
      opts.beforePlay?.();
      runSlideTransition(opts.host(), targets, s.snap, s.dir, s.axis);
    });
  });
}

/** Watches hierarchical folder paths (`dirSlideDirection`), supporting delayed readiness when loading directories. */
export function watchDirSlide(opts: {
  dir: () => string;
  host: () => HTMLElement | undefined;
  target: () => HTMLElement | null | undefined;
  ready?: () => boolean;
  keepPending?: () => boolean;
  beforePlay?: () => void;
}): void {
  watchSlide({
    key: opts.dir,
    transition: dirSlideDirection,
    host: opts.host,
    targets: opts.target,
    ready: opts.ready,
    keepPending: opts.keepPending,
    beforePlay: opts.beforePlay,
  });
}

/**
 * Slides between top-level NavBar tabs (vertical when `vertical()` is true on wide `.nav-bar-side` layouts,
 * horizontal on bottom mobile nav bars) and registers `host` in Svelte context for nested `watchSubSlide` calls.
 */
export function watchTabSlide(opts: {
  host: () => HTMLElement | undefined;
  tab: () => string;
  order: () => readonly string[];
  vertical?: () => boolean;
  targets?: () => SlideTargets;
}): void {
  setContext<SlideHostContext>(SLIDE_HOST_CTX, { host: opts.host, tab: opts.tab });
  watchSlide({
    key: opts.tab,
    transition: (from, to) => {
      const list = opts.order();
      return {
        dir: stepSlideDirection(list.indexOf(from), list.indexOf(to)),
        axis: opts.vertical?.() ? 'y' : 'x',
      };
    },
    host: opts.host,
    targets: opts.targets,
  });
}

/**
 * Slides horizontally when entering (`depth` increases) or leaving (`depth` decreases) a subpage.
 * Automatically uses the enclosing `watchTabSlide` host when `opts.host` is omitted, and skips if the
 * top-level tab changed in the same flush.
 */
export function watchSubSlide<K>(
  key: () => K,
  depthOf: (k: K) => number,
  opts?: {
    host?: () => HTMLElement | undefined;
    targets?: () => SlideTargets;
  },
): void {
  const ctx = !opts?.host && hasContext(SLIDE_HOST_CTX) ? getContext<SlideHostContext>(SLIDE_HOST_CTX) : undefined;
  const getHost = opts?.host ?? ctx?.host ?? (() => undefined);
  let lastTab = ctx ? untrack(ctx.tab) : undefined;
  let lastKey = untrack(key);
  let pending: { dir: SlideDirection; snap: SlideSnapshot | null; at: number } = { dir: 0, snap: null, at: 0 };
  const resolveTargets = (): SlideTargets => (opts?.targets ? opts.targets() : pageSlideTargets(getHost()));

  $effect.pre(() => {
    const curTab = ctx ? ctx.tab() : undefined;
    const tabChanged = curTab !== lastTab;
    lastTab = curTab;
    const cur = key();
    if (cur !== lastKey) {
      const prev = lastKey;
      lastKey = cur;
      if (tabChanged) {
        pending = { dir: 0, snap: null, at: 0 };
        return;
      }
      const dir = untrack(() => stepSlideDirection(depthOf(prev), depthOf(cur)));
      pending =
        dir === 0
          ? { dir: 0, snap: null, at: 0 }
          : {
              dir,
              snap: untrack(() => captureSlideSnapshot(getHost(), resolveTargets())),
              at: Date.now(),
            };
    }
  });

  $effect(() => {
    void key();
    if (pending.dir === 0) return;
    const targets = resolveTargets();
    const hasTarget = Array.isArray(targets) ? targets.some(Boolean) : !!targets;
    if (!hasTarget) return;
    const s = pending;
    pending = { dir: 0, snap: null, at: 0 };
    if (Date.now() - s.at > SLIDE_WINDOW_MS) return;
    untrack(() => runSlideTransition(getHost(), targets, s.snap, s.dir, 'x'));
  });
}
