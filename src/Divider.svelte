<script lang="ts">
  // 横の区切り線。見た目はグローバルの .divider（@3pino/design-system の components.css）。
  let { class: className = '' }: { class?: string } = $props();
</script>

<hr class="divider {className}" />
