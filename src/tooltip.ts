// `title` 属性の代わりのツールチップ。要素（@3pino/design-system の .tooltip）を作り、ウィンドウに対して置き、開く時を決める。
// 開くのは、マウスかペンを載せたときと、キーボードで移ったとき。タッチでは開かない
import { mount, unmount, type Snippet } from 'svelte';
import type { Attachment } from 'svelte/attachments';
import TooltipSnippet from './TooltipSnippet.svelte';

/** 開くたびに作る中身。destroy は閉じたときに呼ぶ */
export type TooltipView = { node: Node; destroy?: () => void };
/** 文字、ノード（開いている間はツールチップの中へ移す）、開くたびに呼ぶ関数 */
export type TooltipContent = string | Node | (() => string | Node | TooltipView);
export type TooltipOptions = {
  /** 先に試す側（既定は上）。入らなければ反対側に出す */
  placement?: 'top' | 'bottom';
  /** 要素かその中の文字が省略されているときだけ開く */
  truncatedOnly?: boolean;
  onopen?: () => void;
  onclose?: () => void;
};

export const TOOLTIP_DELAY_MS = 400;
// 閉じた直後は、次をすぐ開く（並んだボタンを順に読めるようにする）
const WARM_MS = 400;
// 要素との間（矢印の分）と、ウィンドウの端との間（px）
const GAP = 8;
const EDGE = 6;

// プラグインは、このモジュールのコピーを自分の中に持つ。ページの本体のコピーと、登録済みシンボルと DOM のイベントだけで
// やり取りし、描く制御が 1 つになるようにする
const ENTRY = Symbol.for('3pino.tooltip');
const CONTROLLER = Symbol.for('3pino.tooltip.controller');
const CHANGE = '3pino-tooltip-change';
const HIDE = '3pino-tooltip-hide';

type Entry = { content: TooltipContent; options: TooltipOptions; added: readonly string[] };
type Owner = Element & { [ENTRY]?: Entry };

/**
 * 要素にツールチップを付ける（前のものは置き換える。空の値は外すだけ）。返り値は、外す関数。
 * 文字は `title` と同じように読み上げる（名前の無いボタンなどは名前、他は説明）
 */
export function setTooltip(el: Element, content: TooltipContent | null | undefined, options: TooltipOptions = {}): () => void {
  const owner = el as Owner;
  const remove = (): void => {
    for (const name of owner[ENTRY]?.added ?? []) el.removeAttribute(name);
    delete owner[ENTRY];
    el.ownerDocument.dispatchEvent(new CustomEvent(CHANGE, { detail: el }));
  };
  if (owner[ENTRY]) remove();
  if (content === null || content === undefined || content === '') return () => {};

  installTooltips(el.ownerDocument);
  const added: string[] = [];
  const add = (name: string, value: string): void => {
    if (el.hasAttribute(name)) return;
    el.setAttribute(name, value);
    added.push(name);
  };
  if (typeof content === 'string') {
    add('data-tooltip', content);
    const name = el.getAttribute('aria-label') ?? el.textContent?.trim();
    if (!name && !el.hasAttribute('aria-labelledby') && el.matches('button, a[href], input, select, textarea, [role]')) add('aria-label', content);
    else if (name !== content) add('aria-description', content);
  }
  const entry: Entry = { content, options, added };
  owner[ENTRY] = entry;
  el.ownerDocument.dispatchEvent(new CustomEvent(CHANGE, { detail: el }));
  return () => {
    if (owner[ENTRY] === entry) remove();
  };
}

/**
 * `{@attach tooltip(…)}`。文字か、文字以外（キーの表示や一覧）の snippet を渡す。空の値は何も付けない
 */
export function tooltip(content: string | Snippet | null | undefined, options?: TooltipOptions): Attachment<Element> {
  return (el) =>
    setTooltip(
      el,
      typeof content === 'function'
        ? () => {
            const node = el.ownerDocument.createElement('div');
            const app = mount(TooltipSnippet, { target: node, props: { content } });
            return { node, destroy: () => void unmount(app) };
          }
        : content,
      options,
    );
}

/** 開いているツールチップを閉じる */
export function hideTooltip(doc: Document = document): void {
  doc.dispatchEvent(new Event(HIDE));
}

/**
 * ページの制御を始める（何度呼んでもよい）。setTooltip と tooltip は自分で呼ぶので、要るのは
 * `data-tooltip` 属性だけを使うページと、プラグインなどが付ける `title` も自前の見た目にするページ
 */
export function installTooltips(doc: Document = document): void {
  const page = doc as Document & { [CONTROLLER]?: boolean };
  if (page[CONTROLLER]) return;
  page[CONTROLLER] = true;
  control(doc);
}

const clamp = (value: number, low: number, high: number): number => Math.max(low, Math.min(value, high));

/** 省略されている（横は省略記号、縦は行数の制限） */
function isCut(el: Element): boolean {
  return [el, ...el.querySelectorAll('*')].some((node) => {
    const wide = node.scrollWidth > node.clientWidth;
    const tall = node.scrollHeight > node.clientHeight;
    if (!wide && !tall) return false;
    const style = getComputedStyle(node);
    return (wide && style.overflowX !== 'visible') || (tall && !!style.webkitLineClamp && style.webkitLineClamp !== 'none');
  });
}

function control(doc: Document): void {
  // 対象の要素。開くのを待っている・開いている・押して閉じた（ポインターが離れるまで開かない）のどれか
  let anchor: Element | null = null;
  let open: { tip: HTMLElement; body: HTMLElement; entry: Entry; view?: TooltipView; stop: () => void } | null = null;
  let delay: ReturnType<typeof setTimeout> | undefined;
  let warm: ReturnType<typeof setTimeout> | undefined;
  let byFocus = false;
  // スクロールで、動かしていないポインターの下に別の要素が来た。次に動かすまで開かない
  let scrolled = false;
  // 最後に見たポインターの位置。WebKit は、スクロールの後に、動いていないポインターの pointermove を出す
  let at = '';
  const where = (e: PointerEvent): string => `${e.clientX},${e.clientY}`;
  // 直前の操作が、キーボードでの移動。矢印や Home・End なら arrow も
  let keyboard = false;
  let arrow = false;
  let count = 0;
  // ポインターが中にある間だけ外した `title`（付いたままだと、標準のツールチップも出る）
  const held = new Map<Element, string>();

  const entryOf = (el: Element): Entry | null => {
    const set = (el as Owner)[ENTRY];
    if (set) return set;
    const text = el.getAttribute('data-tooltip') ?? held.get(el) ?? el.getAttribute('title');
    if (!text) return null;
    const placement = el.getAttribute('data-tooltip-pos') === 'bottom' ? 'bottom' : 'top';
    return { content: text, options: { placement, truncatedOnly: el.hasAttribute('data-tooltip-truncated') }, added: [] };
  };

  // 空の `title` も対象にする。標準と同じで、親のツールチップを出さない
  const anchorOf = (target: EventTarget | null): Element | null => {
    for (let el = target instanceof Element ? target : null; el; el = el.parentElement) {
      if ((el as Owner)[ENTRY] || held.has(el) || el.hasAttribute('data-tooltip') || el.hasAttribute('title')) return el;
    }
    return null;
  };

  const holdTitles = (target: Element | null): void => {
    for (const [el, title] of held) {
      if (target && el.contains(target)) continue;
      held.delete(el);
      // 外している間に、持ち主が書き直していなければ戻す
      if (!el.hasAttribute('title')) el.setAttribute('title', title);
    }
    for (let el = target; el; el = el.parentElement) {
      const title = el.getAttribute('title');
      if (title === null) continue;
      held.set(el, title);
      el.removeAttribute('title');
    }
  };

  const render = (body: HTMLElement, content: TooltipContent): TooltipView | undefined => {
    const made = typeof content === 'function' ? content() : content;
    body.classList.toggle('tooltip-text', typeof made === 'string');
    if (typeof made === 'string') {
      body.textContent = made;
      return undefined;
    }
    if (made instanceof Node) {
      body.replaceChildren(made);
      return undefined;
    }
    body.replaceChildren(made.node);
    return made;
  };

  const place = (): void => {
    if (!open || !anchor) return;
    const { tip } = open;
    const box = anchor.getBoundingClientRect();
    const { clientWidth: width, clientHeight: height } = doc.documentElement;
    // 端で折り返した幅を測らないように、左上に置いてから測る
    tip.style.left = '0px';
    tip.style.top = '0px';
    const w = tip.offsetWidth;
    const h = tip.offsetHeight;
    const top = { top: box.top - GAP - h, bottom: box.bottom + GAP };
    const fits = { top: top.top >= EDGE, bottom: top.bottom + h <= height - EDGE };
    const first = open.entry.options.placement ?? 'top';
    const other = first === 'top' ? 'bottom' : 'top';
    const side = !fits[first] && fits[other] ? other : first;
    const centre = box.left + box.width / 2;
    const left = clamp(centre - w / 2, EDGE, width - w - EDGE);
    tip.dataset.side = side;
    tip.style.left = `${left}px`;
    tip.style.top = `${clamp(top[side], EDGE, height - h - EDGE)}px`;
    // 矢印は要素の中央を指す。角の丸みには掛けない
    tip.style.setProperty('--tooltip-arrow-x', `${clamp(centre - left, 12, w - 12)}px`);
  };

  const close = (): void => {
    clearTimeout(delay);
    if (!open) return;
    const { tip, view, entry, stop } = open;
    open = null;
    stop();
    tip.remove();
    // 閉じるきっかけが、画面の書き換えの途中の focusout のことがある。そこでは状態を書けないので後にする
    queueMicrotask(() => {
      view?.destroy?.();
      entry.options.onclose?.();
    });
    clearTimeout(warm);
    warm = setTimeout(() => (warm = undefined), WARM_MS);
  };

  /** 閉じて対象も忘れる（同じ要素に戻ると、また開く） */
  const leave = (): void => {
    close();
    anchor = null;
    byFocus = false;
  };

  /** 次は、間を置いて開く */
  const cool = (): void => {
    clearTimeout(warm);
    warm = undefined;
  };

  /** 開いている間に、中身が変わった */
  const refresh = (): void => {
    if (!open || !anchor) return;
    if (!byFocus) holdTitles(anchor);
    const entry = entryOf(anchor);
    if (!entry) return close();
    if (entry.content === open.entry.content) return;
    open.view?.destroy?.();
    open.entry = entry;
    open.view = render(open.body, entry.content);
    place();
  };

  const show = (): void => {
    close();
    const target = anchor;
    if (!target?.isConnected) return;
    const entry = entryOf(target);
    if (!entry || (entry.options.truncatedOnly && !isCut(target))) return;

    const tip = doc.createElement('div');
    tip.className = 'tooltip';
    tip.id = `tooltip-${++count}`;
    tip.setAttribute('role', 'tooltip');
    const body = doc.createElement('div');
    body.className = 'tooltip-content';
    const arrow = doc.createElement('span');
    arrow.className = 'tooltip-arrow';
    tip.append(body, arrow);
    const view = render(body, entry.content);
    // 全画面の要素の外に置くと、隠れる
    (doc.fullscreenElement?.contains(target) ? doc.fullscreenElement : doc.body).append(tip);

    // 名前や説明として読まれる文字は、重ねて指さない
    const said =
      typeof entry.content === 'string' &&
      (target.hasAttribute('aria-description') || entry.content === (target.getAttribute('aria-label') ?? target.textContent?.trim()));
    const described = target.getAttribute('aria-describedby');
    if (!said) target.setAttribute('aria-describedby', described ? `${described} ${tip.id}` : tip.id);

    const changes = new MutationObserver((records) => {
      if (!target.isConnected) leave();
      else if (records.some((r) => r.type === 'attributes')) refresh();
    });
    changes.observe(doc.body, { childList: true, subtree: true });
    changes.observe(target, { attributes: true, attributeFilter: ['data-tooltip', 'title'] });
    // 後から中身の大きさが変わる（画像や、読み込んでから出す中身）と、位置がずれる
    const size = typeof ResizeObserver === 'function' ? new ResizeObserver(place) : null;
    size?.observe(tip);

    open = {
      tip,
      body,
      entry,
      view,
      stop: () => {
        changes.disconnect();
        size?.disconnect();
        if (said) return;
        if (described === null) target.removeAttribute('aria-describedby');
        else target.setAttribute('aria-describedby', described);
      },
    };
    entry.options.onopen?.();
    place();
  };

  const enter = (target: EventTarget | null): void => {
    const el = target instanceof Element ? target : null;
    holdTitles(el);
    const next = anchorOf(el);
    if (next === anchor) return;
    leave();
    if (!next) return;
    anchor = next;
    delay = setTimeout(show, warm === undefined ? TOOLTIP_DELAY_MS : 0);
  };

  // 画面の側で stopPropagation しても受け取れるように、capture で聞く
  const on = <K extends keyof DocumentEventMap>(type: K, listener: (e: DocumentEventMap[K]) => void): void =>
    doc.addEventListener(type, listener, { capture: true, passive: true });

  on('pointerover', (e) => {
    // キーボードで開いている間は、画面の書き換えでポインターの下に来たものに移らない
    if (e.pointerType === 'touch' || scrolled || (byFocus && where(e) === at)) return;
    enter(e.target);
  });
  on('pointermove', (e) => {
    if (e.pointerType === 'touch' || (where(e) === at && scrolled)) return;
    at = where(e);
    // 押した後などに書き直された `title`（開いていないので、監視していない）も外す
    if (!scrolled) return (e.target as Element).closest?.('[title]') ? holdTitles(e.target as Element) : undefined;
    scrolled = false;
    enter(e.target);
  });
  on('pointerout', (e) => {
    // ウィンドウの外へ出た（次の要素の pointerover が来ない）
    if (e.relatedTarget !== null || e.pointerType === 'touch') return;
    holdTitles(null);
    if (!byFocus) leave();
  });
  on('pointerdown', () => {
    keyboard = false;
    close();
    cool();
  });
  on('keydown', (e) => {
    arrow = e.key.startsWith('Arrow') || e.key === 'Home' || e.key === 'End';
    keyboard = arrow || e.key === 'Tab';
    if (e.key !== 'Escape') return;
    close();
    cool();
  });
  on('focusin', (e) => {
    if (!keyboard) return;
    const next = anchorOf(e.target);
    leave();
    // 表の中を矢印で移るたびに開くと、次に移る行が隠れる
    if (!next || (arrow && next.closest('[role="grid"], [role="treegrid"]'))) return;
    anchor = next;
    byFocus = true;
    // focus() を effect の中で呼ぶ画面があるので、中身はその外で作る
    delay = setTimeout(show, 0);
  });
  on('focusout', () => {
    if (byFocus) leave();
  });
  // 文字を入力し始めた欄には、掛けたままにしない。チェックボックスなどの input には inputType が無い
  on('input', (e) => {
    if (!(e as InputEvent).inputType || !anchor?.contains(e.target as Node)) return;
    close();
    cool();
  });
  on('scroll', (e) => {
    scrolled = true;
    const from = e.target;
    if (!anchor || !(from === doc || (from as Node).contains(anchor))) return;
    // キーボードで移ると、その要素が見えるようにスクロールする。見えている間は付いていく
    if (byFocus) {
      const box = anchor.getBoundingClientRect();
      const frame = from instanceof Element ? from.getBoundingClientRect() : { top: 0, bottom: doc.documentElement.clientHeight };
      if (box.bottom > frame.top && box.top < frame.bottom) return place();
    }
    leave();
    holdTitles(null);
  });
  on('contextmenu', close);
  on('dragstart', close);

  const away = (): void => {
    leave();
    holdTitles(null);
    cool();
  };
  doc.defaultView?.addEventListener('blur', away);
  doc.defaultView?.addEventListener('resize', away);
  doc.addEventListener('visibilitychange', () => {
    if (doc.visibilityState === 'hidden') away();
  });
  doc.addEventListener(HIDE, () => {
    close();
    cool();
  });
  doc.addEventListener(CHANGE, (e) => {
    const el = (e as CustomEvent<Element>).detail;
    if (el !== anchor) return;
    // 置き換えは「外す→付ける」の順なので、両方が終わってから見る
    queueMicrotask(() => {
      if (el === anchor) refresh();
    });
  });
}
