<script lang="ts">
  import LoaderCircle from '@lucide/svelte/icons/loader-circle';

  // 読み込み中・処理中（Lucide の loader-circle）。画面に文字は出さない。見た目はグローバルの .loader（@3pino/design-system の components.css）:
  // すぐ終わる処理では出ないように、--loader-delay（200ms）の後に出る。動きを減らす設定では回さない。
  // 文字を添えるのは、何をしているか分からないとき（割合、時間のかかる処理）だけで、StatusLine の busy を使う
  let {
    size,
    center = false,
    label = '読み込み中',
    class: className = '',
  }: {
    /** アイコンの大きさ（px）。既定は、行の中が 16、中央が 24 */
    size?: number;
    /** 画面や領域の中央に置く */
    center?: boolean;
    /** 読み上げの名前（画面には出ない）。隣の文字や、ボタンの名前で分かるときは空文字列（飾りになる） */
    label?: string;
    class?: string;
  } = $props();
</script>

<span class="loader {className}" class:loader-center={center} role={label ? 'status' : undefined} aria-hidden={label ? undefined : 'true'}
  ><LoaderCircle size={size ?? (center ? 24 : 16)} class="icon loader-icon spin" aria-hidden="true" />{#if label}<span class="sr-only">{label}</span>{/if}</span
>
