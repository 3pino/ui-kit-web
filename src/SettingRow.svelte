<script lang="ts">
  import type { Snippet } from 'svelte';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import X from '@lucide/svelte/icons/x';
  import Icon from './Icon.svelte';
  import IconButton from './IconButton.svelte';
  import Loader from './Loader.svelte';
  import type { IconRef } from './icons.svelte';

  // One setting row: optional left icon, name and description, and right-hand control.
  // Styled by global `.setting-row` (@3pino/design-system components.css).
  // Passing `onclick` makes the entire row a ghost button and appends a `chevron-right` icon at the right edge
  // (`name` is the accessible label; `control` should only hold non-interactive status indicators).
  // When `deleting` is true (editing mode), controls and chevron stay in the DOM with `visibility: hidden`
  // so row height does not jump, and an `x` button overlays on top when `ondelete` is provided.
  let {
    name,
    description,
    icon,
    busy = false,
    class: className = '',
    control,
    onclick,
    deleting = false,
    ondelete,
    deleteLabel,
  }: {
    name: string;
    description?: string;
    /** Optional icon shown to the left of the label (icon name or Svelte component). */
    icon?: IconRef;
    /** The state the row names is in progress (起動中・接続中): the loader takes the icon's place. */
    busy?: boolean;
    class?: string;
    control?: Snippet;
    /** Makes the whole row a clickable button and renders a trailing chevron-right. */
    onclick?: () => void;
    /** Editing mode (entered on long press in a list). */
    deleting?: boolean;
    /** Called when the editing-mode remove button is pressed; omit for non-removable items. */
    ondelete?: () => void;
    /** Accessible label for the remove button. */
    deleteLabel?: string;
  } = $props();
</script>

{#snippet content()}
  {#if busy}<Loader size={20} label="" class="setting-row-icon" />{:else if icon}<Icon {icon} size={20} class="setting-row-icon" />{/if}
  <div class="setting-row-info">
    <div class="setting-row-name">{name}</div>
    {#if description}<div class="setting-row-description">{description}</div>{/if}
  </div>
  {#if control || onclick || (deleting && ondelete)}
    <div class="setting-row-control">
      {#if control}<div class="setting-row-control-slot" class:setting-row-control-hidden={deleting}>{@render control()}</div>{/if}
      {#if onclick}<ChevronRight size={18} class="icon setting-row-chevron{deleting ? ' setting-row-control-hidden' : ''}" aria-hidden="true" />{/if}
      {#if deleting && ondelete}
        <IconButton label={deleteLabel ?? '削除'} class="setting-row-delete" onclick={ondelete}>
          <X size={16} />
        </IconButton>
      {/if}
    </div>
  {/if}
{/snippet}

<!-- Blur on pointer click so returning from a subpage does not leave the row highlighted; keep focus for keyboard activation (detail 0). -->
{#if onclick}
  <button
    type="button"
    class="setting-row setting-row-button {className}"
    aria-label={name}
    onclick={(e) => {
      if (e.detail > 0) e.currentTarget.blur();
      onclick();
    }}
  >
    {@render content()}
  </button>
{:else}
  <div class="setting-row {className}">
    {@render content()}
  </div>
{/if}
