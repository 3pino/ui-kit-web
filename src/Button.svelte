<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';
  import Icon from './Icon.svelte';
  import Loader from './Loader.svelte';
  import type { IconRef } from './icons.svelte';

  // アイコンと文字の間には、空白の文字を入れない（.btn は flex で、間は gap。プラグインが textContent を読んでも、書いた文字そのものになる）
  // 見た目はグローバルの .btn（@3pino/design-system の components.css）。ここは薄い包みにする。プラグイン向けの ui.button は、本体がこの部品を載せて作る。
  // icon を渡すと文字の左にアイコンを出す。中身（children）がなければアイコンだけのボタン（.btn-icon-only）で、label は必須。
  // busy のあいだは押せず、中身の上に Loader を重ねる（「保存中」のように文字を変えない）
  let {
    variant = 'default',
    type = 'button',
    icon,
    label,
    busy = false,
    disabled,
    class: className = '',
    children,
    ...rest
  }: HTMLButtonAttributes & {
    /** ghost は枠も背景もなく、ホバーで背景に色を付ける */
    variant?: 'default' | 'primary' | 'danger' | 'ghost';
    /** アイコン（名前か Svelte の部品） */
    icon?: IconRef;
    /** 読み上げ用の名前（aria-label） */
    label?: string;
    /** 押した処理の実行中 */
    busy?: boolean;
    children?: Snippet;
  } = $props();
</script>

<button
  {type}
  class="btn {className}"
  class:primary={variant === 'primary'}
  class:danger={variant === 'danger'}
  class:ghost={variant === 'ghost'}
  class:btn-icon-only={!!icon && !children}
  class:btn-busy={busy}
  aria-label={label}
  aria-busy={busy || undefined}
  disabled={busy || disabled}
  {...rest}
>
  {#if icon}<Icon {icon} size={children ? 15 : 18} />{/if}{@render children?.()}{#if busy}<Loader size={children ? 15 : 18} label="" />{/if}
</button>
