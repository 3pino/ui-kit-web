<script lang="ts" module>
  import type { IconRef } from './icons.svelte';

  export type NavBarItem = {
    id: string;
    label: string;
    icon: IconRef;
    /** 右上に出す数字など（0・空文字列・null なら出さない） */
    badge?: number | string | null;
    /** 新しいものがあることを示す点（右上に出す）。値は読み上げ用の文言（null・空文字列なら出さない） */
    alert?: string | null;
  };
</script>

<script lang="ts">
  import { untrack } from 'svelte';
  import Icon from './Icon.svelte';
  import { navIndicator } from './navIndicator';

  // タブのバー（アイコン + ラベル、選択中は強調、右上にバッジ）。本体の下のナビゲーションに使う。選択の背景は、押した項目まで滑る（navIndicator.ts）。
  // 見た目はグローバルの .nav-bar（@3pino/design-system の components.css）。プラグイン向けの ui.navbar は、本体がこの部品を載せて作る

  let {
    items,
    selected,
    label,
    id,
    class: className = '',
    onselect,
  }: {
    items: NavBarItem[];
    selected?: string;
    /** 読み上げ用の名前 */
    label?: string;
    id?: string;
    class?: string;
    onselect?: (id: string) => void;
  } = $props();

  let indicatorEl = $state<HTMLElement>();
  let indicator: ReturnType<typeof navIndicator> | undefined;
  // Which items there are, in order. A new list with the same ids (a badge changed) does not move anything
  const ids = $derived(items.map((i) => i.id).join('\n'));

  // The effects run after the DOM shows the selection and the items, in this order
  $effect(() => {
    indicator = navIndicator(indicatorEl!);
    return () => indicator?.destroy();
  });
  $effect(() => {
    void ids;
    untrack(() => indicator?.reset());
  });
  $effect(() => {
    void selected;
    untrack(() => indicator?.select());
  });
</script>

<nav {id} class="nav-bar {className}" aria-label={label}>
  <!-- position: absolute also without the design-system's rules (an older version), so that it takes no room -->
  <span class="nav-bar-indicator" style="position: absolute" aria-hidden="true" bind:this={indicatorEl}></span>
  {#each items as it (it.id)}
    <button
      type="button"
      class="nav-bar-item"
      class:nav-bar-item-selected={it.id === selected}
      aria-current={it.id === selected ? 'page' : undefined}
      onclick={() => onselect?.(it.id)}
    >
      <span class="nav-bar-item-icon"><Icon icon={it.icon} size={22} />{#if it.badge !== undefined && it.badge !== null && it.badge !== 0 && it.badge !== ''}<span class="badge nav-bar-item-badge">{it.badge}</span>{/if}{#if it.alert}<span class="nav-bar-item-alert" role="img" aria-label={it.alert}></span>{/if}</span><span class="nav-bar-item-label">{it.label}</span>
    </button>
  {/each}
</nav>
