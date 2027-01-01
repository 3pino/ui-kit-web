<script lang="ts">
  import type { Snippet } from 'svelte';

  // tooltip.ts が、開いている間だけ mount する
  let { content }: { content: Snippet } = $props();
</script>

{@render content()}
