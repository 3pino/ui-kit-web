// ポップアップのメニューの置き場所の決め方（Menu.svelte が使う）。DOM を測るだけで、書き換えない

/** 画面の端から空ける量（px） */
export const MENU_EDGE = 8;

/** The gap between a menu and its anchor (px), unless the CSS of the menu sets --menu-gap */
export const MENU_GAP = 6;

/** A rectangle (viewport coordinates) a menu must stay inside; without it, the whole screen */
export type MenuArea = { top: number; right: number; bottom: number; left: number };

export type MenuPlacement = {
  /** 上側に出すか（下に入りきらず、上のほうが広いときだけ） */
  up: boolean;
  /** 左右にはみ出す分だけ横にずらす量（px） */
  shift: number;
  /** 出す側にも入りきらないときの高さの上限（px。超える分は中でスクロールする）。入るなら null */
  maxHeight: number | null;
};

/**
 * The usable horizontal range: the content of the shell rather than the screen (without the side navigation bar
 * `.nav-bar-side` of wide screens, so a menu never covers it). Outside a `.shell` (the mobile navigation bar is at the
 * bottom and takes no width), the width of the screen. With an area, inside it
 */
function usableX(el: Element, area?: MenuArea): { left: number; right: number } {
  const vw = document.documentElement.clientWidth || window.innerWidth;
  const shell = el.closest('.shell');
  const nav = shell?.querySelector(':scope > .nav-bar-side');
  const left = nav ? Math.max(0, nav.getBoundingClientRect().right) : 0;
  return { left: Math.max(left, area?.left ?? 0), right: Math.min(vw, area?.right ?? vw) };
}

/**
 * Measures a menu that is already in place (default position: top: 100% + 6px of the parent, or + --menu-gap). It opens
 * above only if it runs past the bottom and there is more room above (so a button near the top never pushes its menu off
 * the screen); if the chosen side is still too small, the height is limited and the menu scrolls. Past the left or right
 * edge, it shifts back into the usable range. With `area` (the safe area, for example), that rectangle replaces the
 * screen, and MENU_EDGE is also kept at its bottom
 */
export function menuPlacement(el: HTMLElement, area?: MenuArea): MenuPlacement {
  const r = el.getBoundingClientRect();
  const bottom = area?.bottom ?? window.innerHeight;
  const below = bottom - r.top - MENU_EDGE;
  // 上に出すときの基準は、親（ボタンを包む箱。大きさ 0 の箱もある）の上端
  const anchor = el.parentElement?.getBoundingClientRect().top ?? r.top;
  const gap = parseFloat(getComputedStyle(el).getPropertyValue('--menu-gap'));
  const above = anchor - (area?.top ?? 0) - (Number.isNaN(gap) ? MENU_GAP : gap) - MENU_EDGE;
  const overflows = r.bottom > (area ? bottom - MENU_EDGE : bottom);
  const up = overflows && above > below;
  const room = up ? above : below;
  const maxHeight = overflows && r.height > room ? Math.max(80, Math.floor(room)) : null;
  const { left, right } = usableX(el, area);
  let shift = 0;
  if (r.left < left + MENU_EDGE) shift = left + MENU_EDGE - r.left;
  else if (r.right > right - MENU_EDGE) shift = Math.max(left + MENU_EDGE - r.left, right - MENU_EDGE - r.right);
  return { up, shift, maxHeight };
}
