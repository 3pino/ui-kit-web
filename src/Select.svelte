<script lang="ts" module>
  export type SelectOption<V extends string | number = string> = {
    value: V;
    label: string;
    /** 名前の横に小さく出す説明（Android の一覧のみ） */
    detail?: string;
    /** 選べない（Android の一覧には出さない） */
    disabled?: boolean;
  };
</script>

<script lang="ts" generics="V extends string | number">
  import type { HTMLSelectAttributes } from 'svelte/elements';
  import SelectMenu from './SelectMenu.svelte';

  // A field to choose one value, used in place of <select>. On Android, pressing it opens a menu next to the field
  // (the look of Fixplor's menu button); on other systems it stays the standard <select>.
  // The shown value is always the caller's `value` (not bindable): a change the caller rejects or fails to save
  // never stays on screen
  let {
    value,
    options,
    label,
    onchange,
    disabled = false,
    placeholder = '',
    search = false,
    picker = /android/i.test(navigator.userAgent),
    class: className = '',
    ...rest
  }: {
    value?: V;
    options: readonly SelectOption<V>[];
    /** The accessible name of the field and of its list */
    label: string;
    /** 別の値を選んだとき */
    onchange?: (value: V) => void;
    disabled?: boolean;
    /** value に合う選択肢が無いときに、閉じた欄に出す文（Android のみ） */
    placeholder?: string;
    /** 一覧に検索欄を出す（長い一覧向け。Android のみ） */
    search?: boolean;
    /** Open our own menu instead of the list of <select> (by default only on Android) */
    picker?: boolean;
    class?: string;
  } & Omit<HTMLSelectAttributes, 'value' | 'onchange' | 'class' | 'disabled' | 'multiple' | 'size'> = $props();

  let open = $state(false);
  let trigger: HTMLButtonElement | undefined = $state();

  const current = $derived(options.find((o) => o.value === value));

  $effect(() => {
    if (disabled) open = false;
  });

  function choose(next: V): void {
    if (!disabled && next !== value) onchange?.(next);
  }
</script>

{#if picker}
  <button
    bind:this={trigger}
    {...rest as object}
    type="button"
    class="select picker-trigger {className}"
    aria-haspopup={search ? 'dialog' : 'menu'}
    aria-expanded={open}
    aria-label="{label}: {current?.label ?? placeholder}"
    {disabled}
    onclick={() => (open = true)}
  >
    <span class="picker-trigger-label">{current?.label ?? placeholder}</span>
  </button>
  {#if open && trigger}
    <SelectMenu
      field={trigger}
      {label}
      {options}
      {value}
      {search}
      onclose={() => (open = false)}
      onpick={(next) => {
        open = false;
        choose(next);
      }}
    />
  {/if}
{:else}
  <select
    {...rest}
    class="select {className}"
    aria-label={label}
    {disabled}
    {value}
    onchange={(e) => {
      const select = e.currentTarget;
      const picked = options[select.selectedIndex];
      if (picked) choose(picked.value);
      // The browser already shows the picked option: go back to the caller's value (updated by now if it accepted)
      select.selectedIndex = options.findIndex((o) => o.value === value);
    }}
  >
    {#each options as o (o.value)}
      <option value={o.value} disabled={o.disabled}>{o.label}</option>
    {/each}
  </select>
{/if}
