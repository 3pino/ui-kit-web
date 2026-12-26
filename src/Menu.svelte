<script lang="ts">
  import { tick, untrack, type Snippet } from 'svelte';
  import { MENU_GAP, menuPlacement, type MenuArea } from './menuPlacement';

  // A popup menu. The look is the global .menu (components.css of @3pino/design-system); the caller places it with
  // `class`. With `onclose`, a transparent backdrop closes it on a click outside (a right click closes it and is then
  // sent on to the element under that point), and so does Escape, which stops here so that the screen underneath does
  // not also act on it (clearing a selection, closing a panel). If it would run past the bottom of the screen and there
  // is more room above, it opens above its anchor (the parent, with the default position top: 100% + 6px); if neither
  // side has room, its height is limited and it scrolls. A menu that sets --menu-gap in its CSS keeps that gap instead
  // of 6px (below through its own `top`, above here). `area` keeps it inside that rectangle instead of the whole screen;
  // call place() after the anchor or the area has changed
  let {
    label,
    role = 'menu',
    class: className = '',
    onclose,
    area,
    children,
  }: {
    label?: string;
    /** 'group' when the menu also holds a search field (give the box of the items role="menu") */
    role?: 'menu' | 'group';
    class?: string;
    onclose?: () => void;
    /** The rectangle to stay inside (the safe area, for example). Called at every measurement */
    area?: () => MenuArea;
    children?: Snippet;
  } = $props();

  let el: HTMLDivElement | undefined = $state();
  /** 上側に出しているか */
  let up = $state(false);
  /** 左右にはみ出す分だけ横にずらす量（px。画面の端から 8px 空ける） */
  let shift = $state(0);
  /** 入りきらないときの高さの上限（px） */
  let maxHeight = $state<number | null>(null);

  function onKey(ev: KeyboardEvent): void {
    // 変換中の Esc（入力をやめる操作）は、ここでは扱わない
    if (!onclose || ev.key !== 'Escape' || ev.isComposing) return;
    ev.preventDefault();
    ev.stopPropagation();
    onclose();
  }

  /**
   * 幕を右クリックした: メニューを閉じたあと、その位置で右クリックしたものとして、下の要素に改めて届ける
   * （幕が右クリックを飲んでしまわない。別の対象のメニューを、右クリック 1 回で開ける）
   */
  async function backdropContext(ev: MouseEvent): Promise<void> {
    ev.preventDefault();
    const { clientX, clientY } = ev;
    onclose?.();
    await tick();
    const under = document.elementFromPoint(clientX, clientY);
    if (!under || under.closest('.menu-backdrop')) return;
    under.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, composed: true, button: 2, buttons: 0, clientX, clientY, screenX: ev.screenX, screenY: ev.screenY }));
  }

  function measure(): void {
    if (!el) return;
    const p = menuPlacement(el, area?.());
    up = p.up;
    shift = p.shift;
    maxHeight = p.maxHeight;
  }

  // Measured once, when the menu appears (see menuPlacement.ts). Horizontally the usable range is the content of the
  // shell, not the screen (without the side navigation bar of wide screens)
  $effect(() => {
    if (el) untrack(measure);
  });

  /** Measures again, after the screen size or the position of the anchor has changed */
  export async function place(): Promise<void> {
    up = false;
    shift = 0;
    maxHeight = null;
    await tick();
    measure();
  }
</script>

<svelte:window onkeydowncapture={onKey} />

{#if onclose}
  <button type="button" class="menu-backdrop" aria-label="閉じる" onclick={onclose} oncontextmenu={backdropContext}></button>
{/if}
<!-- Above the anchor: inline styles override the caller's `top`, and the same gap is kept above it -->
<div
  bind:this={el}
  class="menu {className}"
  class:scroll={maxHeight !== null}
  {role}
  aria-label={label}
  style:top={up ? 'auto' : null}
  style:bottom={up ? '100%' : null}
  style:margin-bottom={up ? `var(--menu-gap, ${MENU_GAP}px)` : null}
  style:translate={shift ? `${shift}px 0` : null}
  style:max-height={maxHeight !== null ? `${maxHeight}px` : null}
>
  {@render children?.()}
</div>
