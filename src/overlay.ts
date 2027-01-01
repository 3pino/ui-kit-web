// The app's "back" action (Android back button, Alt+Left) for overlays this package opens (the list of Select).
// How back works is decided outside this package: setBackLayer hands over the way to register an overlay.

/** Registers `close` as the next thing back should do. Returns the remover. */
export type BackLayer = (close: () => void) => () => void;

let backLayer: BackLayer | null = null;

/** Sets how overlays hook into back (e.g. `setBackLayer((close) => ui.pushLayer(close))`). Returns the previous one */
export function setBackLayer(fn: BackLayer | null): BackLayer | null {
  const previous = backLayer;
  backLayer = fn;
  return previous;
}

/** Used by the components while they are open. Without a registered layer, back does not close them */
export function openBackLayer(close: () => void): () => void {
  return backLayer?.(close) ?? (() => {});
}
