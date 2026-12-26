<script lang="ts">
  import type { Component, Snippet } from 'svelte';
  import Icon from './Icon.svelte';
  import Loader from './Loader.svelte';

  // アイコン付きの1行の状態表示。見た目はグローバルの .status-line（@3pino/design-system の components.css）
  let {
    kind = 'default',
    icon,
    busy = false,
    class: className = '',
    children,
  }: {
    kind?: 'default' | 'muted' | 'ok' | 'accent' | 'warn' | 'error';
    /** アイコン（Svelte の部品か、アイコンの名前） */
    icon?: Component<{ size?: number }> | string;
    /** 処理中の行。回るアイコン（Loader。icon より優先）を出し、行全体を少し待ってから出す */
    busy?: boolean;
    class?: string;
    children?: Snippet;
  } = $props();
</script>

<p class="status-line {kind === 'default' ? '' : `status-line-${kind}`} {className}" class:status-line-busy={busy}>
  {#if busy}
    <Loader size={15} label="" />
  {:else if typeof icon === 'string'}
    <Icon {icon} size={15} />
  {:else if icon}
    {@const C = icon}
    <C size={15} />
  {/if}{@render children?.()}
</p>
