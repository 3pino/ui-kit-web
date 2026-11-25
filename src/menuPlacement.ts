// ポップアップのメニューの置き場所の決め方（Menu.svelte が使う）。DOM を測るだけで、書き換えない

/** 画面の端から空ける量（px） */
export const MENU_EDGE = 8;

export type MenuPlacement = {
  /** 上側に出すか（下に入りきらず、上のほうが広いときだけ） */
  up: boolean;
  /** 左右にはみ出す分だけ横にずらす量（px） */
  shift: number;
  /** 出す側にも入りきらないときの高さの上限（px。超える分は中でスクロールする）。入るなら null */
  maxHeight: number | null;
};

/**
 * 使える横の範囲は画面ではなくシェルの中身（広い画面で左に縦に並ぶナビバー `.nav-bar-side` は含めない。ナビバーの上に出ない）。
 * シェル（`.shell`）の外（モバイルのナビバーは下で、横の範囲を取らない）では、従来どおり画面の幅
 */
function usableX(el: Element): { left: number; right: number } {
  const vw = document.documentElement.clientWidth || window.innerWidth;
  const shell = el.closest('.shell');
  const nav = shell?.querySelector(':scope > .nav-bar-side');
  return { left: nav ? Math.max(0, nav.getBoundingClientRect().right) : 0, right: vw };
}

/**
 * 開いたとき（置いたとき）に一度だけ測る。既定の位置（親の top: 100% + 6px を想定）で下端を超えるときだけ、上のほうが広ければ上に出す
 * （ボタンが画面の上のほうにあるのに上へ出して、画面の外へ切れないように）。出す側にも入りきらないなら、高さを抑えて中でスクロールさせる。
 * 左右の端を超えるなら、使える範囲に収まるよう横にずらす
 */
export function menuPlacement(el: HTMLElement): MenuPlacement {
  const r = el.getBoundingClientRect();
  const below = window.innerHeight - r.top - MENU_EDGE;
  // 上に出すときの基準は、親（ボタンを包む箱。大きさ 0 の箱もある）の上端
  const anchor = el.parentElement?.getBoundingClientRect().top ?? r.top;
  const above = anchor - 6 - MENU_EDGE;
  const overflows = r.bottom > window.innerHeight;
  const up = overflows && above > below;
  const room = up ? above : below;
  const maxHeight = overflows && r.height > room ? Math.max(80, Math.floor(room)) : null;
  const { left, right } = usableX(el);
  let shift = 0;
  if (r.left < left + MENU_EDGE) shift = left + MENU_EDGE - r.left;
  else if (r.right > right - MENU_EDGE) shift = Math.max(left + MENU_EDGE - r.left, right - MENU_EDGE - r.right);
  return { up, shift, maxHeight };
}
