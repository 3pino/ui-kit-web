<script lang="ts">
  import type { Snippet } from 'svelte';
  import ChevronLeft from '@lucide/svelte/icons/chevron-left';
  import IconButton from './IconButton.svelte';
  import PanelBar from './PanelBar.svelte';

  // Page frame: an optional top bar (title, back button, right actions) and a scrollable body.
  let {
    title,
    onback,
    actions: pageActions,
    header = true,
    heading,
    class: className = '',
    children,
  }: {
    title: string;
    /** Renders a back icon button on the left of the header when provided. */
    onback?: () => void;
    actions?: Snippet;
    /** Set false for top-level tab pages without a header bar (keeps top safe-area inset). */
    header?: boolean;
    /** Replaces the title text in the header while keeping `title` as the region's accessible name. */
    heading?: Snippet;
    class?: string;
    children: Snippet;
  } = $props();
</script>

<section class="page {className}" aria-label={title}>
  {#if header}
    <PanelBar>
      {#if onback}<IconButton label="戻る" icon={ChevronLeft} onclick={onback} />{/if}
      {#if heading}{@render heading()}{:else}<h1 class="page-title">{title}</h1>{/if}
      {#snippet actions()}{@render pageActions?.()}{/snippet}
    </PanelBar>
  {/if}
  <div class="scroll page-body" class:page-headless={!header}>
    <div class="page-inner">{@render children()}</div>
  </div>
</section>
