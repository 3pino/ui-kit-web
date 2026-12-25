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
  import { untrack } from 'svelte';
  import type { HTMLSelectAttributes } from 'svelte/elements';
  import Check from '@lucide/svelte/icons/check';
  import Icon from './Icon.svelte';
  import Picker from './Picker.svelte';

  // 値を 1 つ選ぶ欄。<select> の代わりに使う。
  // Android では、押すと Picker（Fixplor のフォルダジャンプと同じ見た目の一覧）を開く。他の OS では標準の <select> のまま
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
    /** 読み上げの名前と、一覧の見出し */
    label: string;
    /** 別の値を選んだとき */
    onchange?: (value: V) => void;
    disabled?: boolean;
    /** value に合う選択肢が無いときに、閉じた欄に出す文（Android のみ） */
    placeholder?: string;
    /** 一覧に検索欄を出す（長い一覧向け。Android のみ） */
    search?: boolean;
    /** Picker を使うか（既定は Android のみ） */
    picker?: boolean;
    class?: string;
  } & Omit<HTMLSelectAttributes, 'value' | 'onchange' | 'class' | 'disabled' | 'multiple' | 'size'> = $props();

  let open = $state(false);
  let index = $state(0);
  let query = $state('');

  const current = $derived(options.find((o) => o.value === value));
  const shown = $derived.by(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return options.filter((o) => !o.disabled && words.every((w) => `${o.label} ${o.detail ?? ''}`.toLowerCase().includes(w)));
  });

  // The value of the highlighted row, so the highlight follows it when the options change while the list is open
  let cursor: V | undefined;
  let lastQuery = '';

  $effect.pre(() => {
    const at = index;
    untrack(() => (cursor = shown[at]?.value));
  });

  $effect.pre(() => {
    const list = shown;
    untrack(() => {
      if (query !== lastQuery) {
        lastQuery = query;
        index = 0;
      } else {
        const at = list.findIndex((o) => o.value === cursor);
        if (at >= 0) index = at;
      }
      cursor = list[index]?.value;
    });
  });

  $effect(() => {
    if (disabled) open = false;
  });

  function show(): void {
    query = '';
    lastQuery = '';
    index = Math.max(0, options.filter((o) => !o.disabled).findIndex((o) => o.value === value));
    cursor = value;
    open = true;
  }

  function choose(next: V): void {
    if (!disabled && next !== value) onchange?.(next);
  }
</script>

{#if picker}
  <button
    {...rest as object}
    type="button"
    class="select picker-trigger {className}"
    aria-haspopup="dialog"
    aria-expanded={open}
    aria-label="{label}: {current?.label ?? placeholder}"
    {disabled}
    onclick={show}
  >
    <span class="picker-trigger-label">{current?.label ?? placeholder}</span>
  </button>
  {#if open}
    <Picker
      title={label}
      items={shown}
      key={(o) => String(o.value)}
      bind:index
      {search}
      bind:query
      onclose={() => (open = false)}
      onpick={(o) => {
        open = false;
        choose(o.value);
      }}
    >
      {#snippet item(o)}
        <span class="picker-text">
          <span class="picker-label">{o.label}</span>
          {#if o.detail}<span class="picker-detail">{o.detail}</span>{/if}
        </span>
        {#if o.value === value}<span class="picker-check" role="img" aria-label="選択中"><Icon icon={Check} size={18} /></span>{/if}
      {/snippet}
    </Picker>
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
