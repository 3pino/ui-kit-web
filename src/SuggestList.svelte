<script lang="ts" generics="T">
  import type { Snippet } from 'svelte';
  import { tick } from 'svelte';

  // 入力欄の補完候補の一覧（メンションなど）。見た目はグローバルの .suggest-list（@3pino/design-system の components.css）、位置は class で使う側が決める。
  // キー操作は、入力欄の keydown から keydown() を呼んでもらって処理する
  let {
    items,
    index = $bindable(0),
    label,
    key,
    class: className = '',
    onpick,
    onclose,
    item,
  }: {
    items: T[];
    /** 選択中の候補の位置 */
    index?: number;
    label: string;
    key: (it: T) => string;
    class?: string;
    onpick: (it: T) => void;
    onclose?: () => void;
    /** 候補1つ分の中身 */
    item: Snippet<[T]>;
  } = $props();

  let listEl: HTMLUListElement | undefined = $state();
  /** マウスで選んだ候補のキー。キーで選ぶまで、この候補はスクロールで追わない */
  let hoverKey: string | null = null;
  const selectedKey = (): string | null => (items[index] === undefined ? null : key(items[index]));

  // キー操作や外からの選択変更で、選ばれた候補が見切れないように追従する。
  // マウスで選んだ候補は追わない（ホイールで動かしている最中に、並びが変わっても、引き戻さない）
  $effect(() => {
    void index;
    void items;
    const k = selectedKey();
    if (k !== null && k === hoverKey) return;
    hoverKey = null;
    void tick().then(() => {
      if (hoverKey !== null && hoverKey === selectedKey()) return;
      listEl?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView?.({ block: 'nearest' });
    });
  });

  /** 候補の操作に使ったキーなら処理して true を返す */
  export function keydown(e: KeyboardEvent): boolean {
    const n = items.length;
    if (n === 0) return false;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      hoverKey = null;
      index = (index + (e.key === 'ArrowDown' ? 1 : n - 1)) % n;
      return true;
    }
    if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      onpick(items[index]);
      return true;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      onclose?.();
      return true;
    }
    return false;
  }
</script>

<ul bind:this={listEl} class="suggest-list {className}" role="listbox" aria-label={label}>
  {#each items as it, i (key(it))}
    <li class="suggest-list-option" role="option" aria-selected={i === index}>
      <button
        type="button"
        class="suggest-list-item"
        class:suggest-list-item-selected={i === index}
        onmousedown={(e) => e.preventDefault()}
        onmousemove={() => {
          // マウスが乗った候補を、選択中にする（動かしたときだけ。キーで選んでいる最中に、止まったマウスで取られない）
          if (index !== i) {
            hoverKey = key(it);
            index = i;
          }
        }}
        onclick={() => onpick(it)}
      >
        {@render item(it)}
      </button>
    </li>
  {/each}
</ul>
