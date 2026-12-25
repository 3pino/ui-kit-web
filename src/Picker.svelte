<script lang="ts" generics="T">
  import { onMount, tick, untrack, type Snippet } from 'svelte';
  import Modal from './Modal.svelte';
  import SuggestList from './SuggestList.svelte';
  import TextInput from './TextInput.svelte';
  import { openBackLayer } from './overlay';

  // 一覧から 1 つ選ぶモーダル（検索欄は任意）。見た目は Fixplor のフォルダジャンプと同じ（.modal の中に .suggest-list）。
  // 開いている間だけ置く。閉じるのは呼んだ側（onpick・onclose の中で外す）。
  // body の直下に置くので、呼び出し元の行のクリック・<label>・transform の影響を受けない
  let {
    title,
    items,
    key,
    item,
    onpick,
    onclose,
    index = $bindable(0),
    search = false,
    query = $bindable(''),
    placeholder,
    onkeydown,
    empty = '見つかりません',
    footer,
    width = 480,
    class: className = '',
  }: {
    /** 見出し（読み上げの名前にもなる） */
    title: string;
    items: T[];
    key: (it: T) => string;
    /** 候補 1 つ分の中身 */
    item: Snippet<[T]>;
    onpick: (it: T) => void;
    onclose: () => void;
    /** キーやマウスで選んでいる候補の位置 */
    index?: number;
    /** 検索欄を出す（絞り込みは呼んだ側が query を見て items を変える） */
    search?: boolean;
    query?: string;
    placeholder?: string;
    /** 検索欄のキー操作を先に受け取る。true を返すと、一覧の操作（上下・Enter）と Tab で閉じる操作はしない */
    onkeydown?: (e: KeyboardEvent) => boolean | void;
    /** 候補が無いときの文（null なら出さない。探している途中など） */
    empty?: string | null;
    footer?: Snippet;
    width?: number;
    class?: string;
  } = $props();

  let root: HTMLDivElement | undefined = $state();
  let list: { keydown(e: KeyboardEvent): boolean } | undefined = $state();

  const options = (): HTMLElement[] => [...(root?.querySelectorAll<HTMLElement>('.suggest-list-item') ?? [])];

  function portal(node: HTMLElement): { destroy(): void } {
    document.body.appendChild(node);
    return { destroy: () => node.remove() };
  }

  onMount(() => {
    const removeLayer = openBackLayer(() => onclose());
    // Modal focuses its first control; move to the search field, or to the current candidate
    void tick().then(() => {
      if (search) root?.querySelector('input')?.focus();
      else options()[index]?.focus();
    });
    return removeLayer;
  });

  // A new search word starts again from the first candidate
  let lastQuery = untrack(() => query);
  $effect.pre(() => {
    if (query !== lastQuery) {
      lastQuery = query;
      index = 0;
    }
  });

  // The candidates can shrink: fall back to the first one
  $effect.pre(() => {
    if (items.length > 0 && index >= items.length) index = 0;
  });

  // Changing the candidates can remove or move the focused row, which drops focus to the body: put it back
  $effect.pre(() => {
    void items;
    untrack(() => {
      const active = document.activeElement;
      if (!root?.contains(active) || !active?.classList.contains('suggest-list-item')) return;
      void tick().then(() => options()[index]?.focus());
    });
  });

  function move(to: number): void {
    index = to;
    options()[to]?.focus();
  }

  // Captured on the window so that a surrounding Modal or app shortcut does not also act on these keys
  function onWindowKey(e: KeyboardEvent): void {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (!e.isComposing) onclose();
      return;
    }
    // The search field handles its own keys (the caller's onkeydown first)
    if (search && e.target instanceof HTMLInputElement) return;
    e.stopPropagation();
    const n = items.length;
    if (e.key === 'Tab') {
      e.preventDefault();
      onclose();
    } else if (n === 0) {
      return;
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      move((index + (e.key === 'ArrowDown' ? 1 : n - 1)) % n);
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      move(e.key === 'Home' ? 0 : n - 1);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (items[index] !== undefined) onpick(items[index]);
    }
  }

  function onSearchKey(e: KeyboardEvent): void {
    // Enter while the input method is composing only fixes the text
    if (e.isComposing) return;
    if (onkeydown?.(e)) return;
    // Tab closes without picking, with or without the search field
    if (e.key === 'Tab') {
      e.preventDefault();
      onclose();
      return;
    }
    list?.keydown(e);
  }

  /** A screen reader or Tab can move focus without the arrow keys: keep index on the focused candidate */
  function onFocusIn(e: FocusEvent): void {
    const at = options().indexOf(e.target as HTMLElement);
    if (at >= 0) index = at;
  }
</script>

<svelte:window onkeydowncapture={onWindowKey} />

<div bind:this={root} use:portal class="picker {className}" onfocusin={onFocusIn}>
  <Modal {title} {onclose} {width}>
    {#if search}
      <TextInput bind:value={query} aria-label={title} {placeholder} autocomplete="off" spellcheck={false} onkeydown={onSearchKey} />
    {/if}
    {#if items.length > 0}
      <SuggestList bind:this={list} {items} bind:index label={title} {key} class="picker-list scroll" {onpick} {onclose} {item} />
    {:else if empty !== null}
      <p class="muted picker-empty">{empty}</p>
    {/if}
    {#if footer}
      <div class="picker-footer">{@render footer()}</div>
    {/if}
  </Modal>
</div>
