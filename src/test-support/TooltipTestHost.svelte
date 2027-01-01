<script lang="ts">
  import IconButton from '../IconButton.svelte';
  import { tooltip } from '../tooltip';

  let { page }: { page: { label: string; count: number; rich: boolean } } = $props();
</script>

{#snippet detail()}{page.count} 件 <kbd class="kbd">Ctrl+C</kbd>{/snippet}

<IconButton label={page.label} {@attach tooltip(page.label)} />
<span {@attach tooltip(page.rich ? detail : undefined)}>コピー</span>
