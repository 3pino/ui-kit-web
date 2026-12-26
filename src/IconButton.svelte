<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';
  import Icon from './Icon.svelte';
  import Loader from './Loader.svelte';
  import type { IconRef } from './icons.svelte';

  // 見た目はグローバルの .icon-btn（@3pino/design-system の components.css）。枠のない、アイコンだけのボタンなので label（aria-label）は必須。
  // アイコンは icon（名前か Svelte の部品）で渡すか、中身（children）に書く
  let {
    label,
    icon,
    iconSize = 18,
    active = false,
    busy = false,
    disabled,
    class: className = '',
    children,
    ...rest
  }: HTMLButtonAttributes & {
    label: string;
    icon?: IconRef;
    iconSize?: number;
    /** 押されている状態（メニューを開いているなど） */
    active?: boolean;
    /** 押した処理の実行中。押せず、アイコンの代わりに Loader を出す */
    busy?: boolean;
    children?: Snippet;
  } = $props();
</script>

<button
  type="button"
  class="icon-btn {className}"
  class:active
  class:icon-btn-busy={busy}
  aria-label={label}
  aria-busy={busy || undefined}
  disabled={busy || disabled}
  {...rest}
>
  {#if icon}<Icon {icon} size={iconSize} />{/if}{@render children?.()}{#if busy}<Loader size={iconSize} label="" />{/if}
</button>
