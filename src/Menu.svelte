<script lang="ts">
  import { tick, type Snippet } from 'svelte';
  import { menuPlacement } from './menuPlacement';

  // ポップアップのメニュー。見た目はグローバルの .menu（@3pino/design-system の components.css）、位置は class で使う側が決める。
  // onclose を渡すと、外側を押したら閉じる透明な幕を出し、右クリックすると閉じたあと、その位置で右クリックしたものとして下の要素へ届け、Esc でも閉じる（Esc は、ここで止めて、下の画面の Esc（選択解除・パネルを閉じるなど）には届けない）。
  // 開いたときに画面の下からはみ出すなら、上のほうが広いときだけ位置の基準（ボタン）の上側に出す（親の既定の位置は top: 100% + 6px を想定）。
  // どちら側にも入りきらないときは、高さを抑えて中でスクロールさせる
  let {
    label,
    class: className = '',
    onclose,
    children,
  }: {
    label?: string;
    class?: string;
    onclose?: () => void;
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
   * （幕が右クリックを飲んでしまわない。関連のメニューを、一度で開き直せる）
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

  // 開いたとき（マウントしたとき）に一度だけ測る（測り方は menuPlacement.ts）。
  // 使える横の範囲は画面ではなくシェルの中身（広い画面で左に縦に並ぶナビバーは含めない）
  $effect(() => {
    if (!el) return;
    const p = menuPlacement(el);
    up = p.up;
    shift = p.shift;
    maxHeight = p.maxHeight;
  });
</script>

<svelte:window onkeydowncapture={onKey} />

{#if onclose}
  <button type="button" class="menu-backdrop" aria-label="閉じる" onclick={onclose} oncontextmenu={backdropContext}></button>
{/if}
<!-- 上に出すときは、親の top の指定より強く（インラインで）上端を外し、ボタンの上に 6px 空けて置く -->
<div
  bind:this={el}
  class="menu {className}"
  role="menu"
  aria-label={label}
  style:top={up ? 'auto' : null}
  style:bottom={up ? '100%' : null}
  style:margin-bottom={up ? '6px' : null}
  style:translate={shift ? `${shift}px 0` : null}
  style:max-height={maxHeight !== null ? `${maxHeight}px` : null}
  style:overflow-y={maxHeight !== null ? 'auto' : null}
>
  {@render children?.()}
</div>
