<script lang="ts">
  import type { Snippet } from 'svelte';
  import Icon from './Icon.svelte';
  import type { IconRef } from './icons.svelte';

  // メニューの1項目。見た目はグローバルの .menu-item（@3pino/design-system の components.css）
  let {
    icon,
    iconSize = 18,
    danger = false,
    disabled = false,
    reason,
    checked,
    class: className = '',
    onclick,
    children,
  }: {
    /** アイコン（名前か Svelte の部品） */
    icon?: IconRef;
    iconSize?: number;
    danger?: boolean;
    /** 押せない（グレーになる）。reason は項目名の下に小さく常に出す（Android など、ホバーのない画面でも見える） */
    disabled?: boolean;
    /** 押せないときの理由（無効のときだけ出す） */
    reason?: string;
    /** A choice of one value (menuitemradio): true for the current one. The visible mark goes in the children */
    checked?: boolean;
    class?: string;
    onclick?: (e: MouseEvent) => void;
    children?: Snippet;
  } = $props();
</script>

<button
  type="button"
  class="menu-item {className}"
  class:menu-item-danger={danger}
  role={checked === undefined ? 'menuitem' : 'menuitemradio'}
  aria-checked={checked}
  {disabled}
  aria-disabled={disabled || undefined}
  title={disabled ? reason : undefined}
  {onclick}
>
  {#if icon}<Icon {icon} size={iconSize} />{/if}{#if disabled && reason}
    <span class="menu-item-label">
      {@render children?.()}
      <span class="menu-item-reason">{reason}</span>
    </span>
  {:else}
    {@render children?.()}
  {/if}
</button>
