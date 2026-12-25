<script lang="ts" generics="V extends string | number">
  import { onMount, tick, untrack } from 'svelte';
  import Check from '@lucide/svelte/icons/check';
  import Icon from './Icon.svelte';
  import Menu from './Menu.svelte';
  import MenuItem from './MenuItem.svelte';
  import TextInput from './TextInput.svelte';
  import type { MenuArea } from './menuPlacement';
  import { openBackLayer } from './overlay';
  import type { SelectOption } from './Select.svelte';

  // The list of Select (Android): a menu that opens next to the field, with the look of .menu. It is mounted only while
  // open, and the caller closes it. The Menu sits in a box laid over the field (.picker-anchor), so it picks the side,
  // the height and the horizontal shift like any other menu. It lives directly on <body>, so row clicks, <label>,
  // transforms and overflow around the field do not affect it
  let {
    field,
    label,
    options,
    value,
    search,
    onpick,
    onclose,
  }: {
    /** The field (button) that opened the list */
    field: HTMLElement;
    label: string;
    options: readonly SelectOption<V>[];
    value: V | undefined;
    search: boolean;
    onpick: (value: V) => void;
    onclose: () => void;
  } = $props();

  let layer: HTMLDivElement | undefined = $state();
  /** The box laid over the field (viewport coordinates); `end` lines up the right edges (field on the right half) */
  let box = $state<{ top: number; left: number; width: number; height: number; end: boolean } | null>(null);
  let menu: { place(): Promise<void> } | undefined = $state();
  let query = $state('');
  let index = $state(0);
  // The value of the highlighted row, so the highlight follows it when the options change while the list is open
  let cursor: V | undefined;

  const shown = $derived.by(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return options.filter((o) => !o.disabled && words.every((w) => `${o.label} ${o.detail ?? ''}`.toLowerCase().includes(w)));
  });

  const rows = (): HTMLElement[] => [...(layer?.querySelectorAll<HTMLElement>('.menu-item') ?? [])];
  const reveal = (): void => rows()[index]?.scrollIntoView?.({ block: 'nearest' });

  function highlight(at: number): void {
    index = at;
    cursor = shown[at]?.value;
  }

  // The options can change while the list is open: the highlight stays on the same value (or else at the same position),
  // and a focused row that moves or goes away does not take the focus out of the list (nor scroll it)
  $effect.pre(() => {
    const list = shown;
    untrack(() => {
      const at = list.findIndex((o) => o.value === cursor);
      highlight(at >= 0 ? at : index < list.length ? index : 0);
      const active = document.activeElement;
      if (layer?.contains(active) && active?.matches('.menu-item')) void tick().then(() => rows()[index]?.focus({ preventScroll: true }));
    });
  });

  /** What the menu stays inside: the safe area (the layer), above the on-screen keyboard (the visual viewport) */
  function area(): MenuArea {
    const safe = layer!.getBoundingClientRect();
    const view = window.visualViewport;
    const viewTop = view?.offsetTop ?? 0;
    return {
      top: Math.max(safe.top, viewTop),
      right: safe.right,
      bottom: Math.min(safe.bottom, viewTop + (view?.height ?? window.innerHeight)),
      left: safe.left,
    };
  }

  /** Lays the box over the field, kept inside the area (the field can end up behind the keyboard) */
  function anchor(): void {
    const r = field.getBoundingClientRect();
    const a = area();
    const clamp = (y: number): number => Math.min(Math.max(y, a.top), a.bottom);
    box = {
      top: clamp(r.top),
      left: r.left,
      width: r.width,
      height: clamp(r.bottom) - clamp(r.top),
      end: r.left + r.width / 2 > (a.left + a.right) / 2 + 1,
    };
  }

  let frame = 0;
  // Rotating the device or the keyboard coming up moves the field. Measured a frame later, after the app's own resize
  // handling (the height it gives the page for the keyboard)
  function reposition(): void {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(async () => {
      // A field that has been hidden since (display: none around it) closes the list instead of moving it away
      if (field.checkVisibility?.() === false) return onclose();
      anchor();
      await tick();
      await menu?.place();
      await tick();
      reveal();
    });
  }

  // A list that grows or shrinks while open (audio devices that come and go) is placed again
  let count = -1;
  $effect(() => {
    const n = options.filter((o) => !o.disabled).length;
    if (count >= 0 && n !== count) reposition();
    count = n;
  });

  onMount(() => {
    document.body.appendChild(layer!);
    highlight(Math.max(0, shown.findIndex((o) => o.value === value)));
    anchor();
    const removeBack = openBackLayer(() => onclose());
    // After Menu has placed itself, so that a long list scrolls to the current value
    void tick().then(() => {
      if (!search) return rows()[index]?.focus();
      layer?.querySelector('input')?.focus();
      reveal();
    });
    // The keyboard can resize the visual viewport without a window resize, and pan it
    const view = window.visualViewport;
    view?.addEventListener('resize', reposition);
    view?.addEventListener('scroll', reposition);
    return () => {
      removeBack();
      view?.removeEventListener('resize', reposition);
      view?.removeEventListener('scroll', reposition);
      cancelAnimationFrame(frame);
      field.focus({ preventScroll: true });
      layer?.remove();
    };
  });

  function move(at: number): void {
    highlight(at);
    rows()[at]?.focus();
  }

  // Captured on the window so that a surrounding Modal or app shortcut does not also act on these keys
  function onWindowKey(e: KeyboardEvent): void {
    // Menu closes on Escape. While composing, Escape only cancels the input method: keep it from a surrounding Modal
    if (e.key === 'Escape') {
      if (e.isComposing) e.stopPropagation();
      return;
    }
    // The search field handles its own keys
    if (search && e.target instanceof HTMLInputElement) return;
    e.stopPropagation();
    const n = shown.length;
    if (e.key === 'Tab') {
      e.preventDefault();
      onclose();
    } else if (n === 0) {
      return;
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      move((index + (e.key === 'ArrowDown' ? 1 : n - 1)) % n);
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      move(e.key === 'Home' ? 0 : n - 1);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (shown[index]) onpick(shown[index].value);
    }
  }

  function onSearchKey(e: KeyboardEvent): void {
    // Enter while the input method is composing only fixes the text
    if (e.isComposing) return;
    const n = shown.length;
    if (e.key === 'Tab') {
      // Tab closes without picking, with or without the search field
      e.preventDefault();
      onclose();
    } else if (n > 0 && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      highlight((index + (e.key === 'ArrowDown' ? 1 : n - 1)) % n);
      void tick().then(reveal);
    } else if (n > 0 && e.key === 'Enter') {
      e.preventDefault();
      onpick(shown[index].value);
    }
  }

  /** A screen reader can move the focus without the arrow keys: keep the highlight on the focused row */
  function onFocusIn(e: FocusEvent): void {
    const at = rows().indexOf(e.target as HTMLElement);
    if (at >= 0) highlight(at);
  }

  // A long press (or right click) outside the list only closes it, like a tap. Caught before Menu, which would pass a
  // contextmenu on to what is underneath
  function onContextMenu(e: MouseEvent): void {
    if (!(e.target as Element).classList.contains('menu-backdrop')) return;
    e.preventDefault();
    e.stopPropagation();
    onclose();
  }
</script>

<svelte:window onkeydowncapture={onWindowKey} onresize={reposition} />

<!-- A modal dialog, so that a screen reader stays in the list (and its backdrop button) until it closes -->
<div
  bind:this={layer}
  class="picker"
  role="dialog"
  aria-modal="true"
  aria-label={label}
  tabindex="-1"
  onfocusin={onFocusIn}
  oncontextmenucapture={onContextMenu}
>
  {#if box}
    <div
      class="picker-anchor"
      class:picker-anchor-end={box.end}
      style:top="{box.top}px"
      style:left="{box.left}px"
      style:width="{box.width}px"
      style:height="{box.height}px"
    >
      <Menu bind:this={menu} class="picker-menu" role={search ? 'group' : 'menu'} {label} {area} {onclose}>
        {#if search}
          <TextInput
            class="picker-search"
            bind:value={query}
            aria-label={label}
            autocomplete="off"
            spellcheck={false}
            oninput={() => {
              // A new search word starts again from the first candidate
              cursor = undefined;
              index = 0;
            }}
            onkeydown={onSearchKey}
          />
        {/if}
        {#if shown.length > 0}
          <div class="picker-list scroll" role={search ? 'menu' : undefined} aria-label={search ? label : undefined}>
            {#each shown as o, i (o.value)}
              <MenuItem class={i === index ? 'picker-active' : ''} checked={o.value === value} onclick={() => onpick(o.value)}>
                <span class="picker-text">
                  <span class="picker-label">{o.label}</span>
                  {#if o.detail}<span class="picker-detail">{o.detail}</span>{/if}
                </span>
                {#if o.value === value}<span class="picker-check" aria-hidden="true"><Icon icon={Check} size={16} /></span>{/if}
              </MenuItem>
            {/each}
          </div>
        {:else}
          <p class="muted picker-empty">見つかりません</p>
        {/if}
      </Menu>
    </div>
  {/if}
</div>
