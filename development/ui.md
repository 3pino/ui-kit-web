# UI 部品

最終更新: v0.8.9

[3pino Works](https://github.com/3pino/works) のアプリと、共通の部品（app-kit-web・viewer-kit-web・explorer-kit）が使う、Svelte 5 の UI 部品です。

```svelte
import Button from '@3pino/ui-kit-web/Button.svelte'
```

**見た目の正は、[@3pino/design-system](https://github.com/3pino/design-system) のグローバルの CSS クラス**（`components.css`。トークンは `tokens.css`）です。
Svelte でない側が DOM の要素を必要とするときは、使う側が Svelte の部品を `mount` して、できた要素を渡します。

## 目次

- [アイコン](#アイコン)
- [部品](#部品): [Icon](#icon) · [Button](#button) · [IconButton](#iconbutton) · [Toggle](#toggle) · [TextInput](#textinput) · [SegmentedButton](#segmentedbutton) · [NavBar](#navbar) · [Divider](#divider) · [SettingRow](#settingrow) · [Section](#section) · [StatusLine](#statusline) · [Loader](#loader) · [Slider](#slider) · [Menu / MenuItem](#menu--menuitem) · [Modal](#modal) · [PanelBar](#panelbar) · [Page](#page) · [SuggestList](#suggestlist) · [Select](#select)
- [ツールチップ](#ツールチップ)
- [SortableList](#sortablelist)
- [スライド遷移](#スライド遷移)
- [部品の外から決めること](#部品の外から決めること)
- [CSS クラスの決まり](#css-クラスの決まり)

---

## アイコン

アイコンを受け取るところには、**名前（文字列）か Svelte のアイコン部品**（`@lucide/svelte/icons/xxx` など）を渡せます。名前は次の順に検索します。

1. アプリが `defineBuiltinIcon` で定義した独自のアイコン（上書き不可）
2. `registerIcon` で登録したもの（同じ名前は後勝ちで、外すと前のものに戻ります）
3. [Lucide](https://lucide.dev/icons) の名前（例: `dice-5`, `message-circle`）。初めて使うときに、別のチャンクで読み込みます

見つからない名前は空のアイコンになり、コンソールに警告が出ます。

**共通の独自アイコン**（`pinohub-logo`・`disnans-logo`・`fixplor-logo`・`kakiume-logo`・`offsave-logo`・`widfull-logo` などのアプリのロゴ（線画は 3pino/works の `apps.json` と同じ。CI の `check-app --brand-icons` で照らし合わせる）や、`brand-git` などの brand icons）は、`@3pino/ui-kit-web` の `BRAND_ICONS` にまとめてあります。別名（`brand-node`→`brand-nodejs` など。`BRAND_ALIASES`・`brandCanonical`）でも引けます。使うアプリは、起動時に `defineBrandIcons()` を 1 回呼ぶと、どれも名前で描けます（上の 1 の独自のアイコンになります）。新しい共通アイコンは `src/brandIcons.ts` に足します。追加する予定のフォルダのアイコンは [folder-icons.md](folder-icons.md) にあります。

描画速度の観点から、可能な限りアイコン部品を直接用いてください。文字列指定は、実行時に決まるものに使います。

```ts
import { defineBuiltinIcon, registerIcon, fillIcon } from '@3pino/ui-kit-web';

defineBuiltinIcon('my-logo', { body: '<path d="M3 3h18v18H3z"/>', attrs: {} });   // アプリの独自のアイコン
const off = registerIcon('dice-cup', '<path d="M5 4h14l-2 16H7z"/>');           // 中身だけ、または <svg> まるごと
off();                                                                            // 外す

fillIcon(existingSvg, 'dice-5');                                                  // 既存の <svg> の中身を入れ替える
```

- 文字列で登録した SVG は `<script>`・`<foreignObject>`・イベント属性・`javascript:` のリンクを取り除いて取り込みます（`IconDef` を直接渡した場合は取り除きません）
- 名前に使える文字は、英数字・ハイフン・コロン・アンダースコア（`ICON_NAME_RE`）
- 名前の検索方法を差し替える（Lucide でなく自前のアイコン集を使う）には `setIconResolver`（[下](#部品の外から決めること)）

---

## 部品

### Icon

| | |
| --- | --- |
| クラス | `.icon`（`<svg>`） |
| Svelte | `<Icon icon="dice-5" size={18} label="サイコロ" class="x" />`。`icon` は名前かアイコン部品。`size` の既定は 24 |
| 状態 | `label` があれば `role="img"` + `aria-label`、なければ飾り（`aria-hidden="true"`） |

### Button

| | |
| --- | --- |
| クラス | `.btn`（`.primary` / `.danger` / `.ghost` / `.btn-icon-only` / `.btn-busy`） |
| Svelte | `<Button variant="primary" icon={Upload} onclick={...}>配布</Button>`。`type` の既定は `button`（送信は `type="submit"`）。他の属性はそのまま `<button>` に渡る |
| 中身 | アイコン（文字つきは 15px、アイコンのみは 18px）→ 文字 |
| 状態 | `variant`: `default` / `primary` / `danger` / `ghost`（枠も背景もなく、ホバーで背景に色が付く）。`disabled`。中身（文字）がなくて `icon` のみなら `.btn-icon-only`（正方形。`label` が必須） |
| 処理中 | `busy` のあいだは押せない（`disabled` と `aria-busy`）。少し待ってから、中身の上に [Loader](#loader) を重ねる（幅と読み上げの名前は変わらない）。「保存中」のように文字は変えない |

### IconButton

| | |
| --- | --- |
| クラス | `.icon-btn`（`.active` / `.icon-btn-busy`） |
| Svelte | `<IconButton label="閉じる" icon={X} onclick={...} />`、または中身にアイコンを書く。枠のないアイコンのみのボタン。`label` は `aria-label`（必須）。`iconSize` の既定は 18 |
| 状態 | `active`（押されている）。`busy`（Button と同じ。アイコンの代わりに [Loader](#loader)） |

### Toggle

| | |
| --- | --- |
| クラス | `.toggle` / `.toggle-thumb`（`.toggle-on`） |
| Svelte | `<Toggle bind:checked label="有効" onchange={...} />`（`disabled` も使えます） |
| 状態 | `<button role="switch" aria-checked>`。オンで `.toggle-on`。`label` は読み上げ用の名前（見える名前は `SettingRow` などで横に出す） |

### TextInput

| | |
| --- | --- |
| クラス | `.input` |
| Svelte | `<TextInput bind:value placeholder="..." />`。他の属性はそのまま `<input>` に渡る |

### SegmentedButton

| | |
| --- | --- |
| クラス | `.segmented` / `.segmented-option`（`-selected`） |
| Svelte | `<SegmentedButton label="テーマ" options={[{ value, label, icon? }]} bind:value onchange={...} />` |
| 状態 | `role="radiogroup"` の中に `role="radio"` のボタン。選択中は `.segmented-option-selected` と `aria-checked="true"`。アイコンは 15px |

### NavBar

| | |
| --- | --- |
| クラス | `.nav-bar` / `-indicator` / `.nav-bar-item`（`-selected`） / `-item-icon` / `-item-badge`（`.badge` も付く） / `-item-alert` / `-item-label` |
| Svelte | `<NavBar items={[{ id, label, icon, badge?, alert? }]} selected={...} label="メニュー" onselect={...} />`。広い画面では `class="nav-bar-side"` を足すと左に縦に並ぶ。選択は親が持つ |
| 状態 | 選択中は `.nav-bar-item-selected` と `aria-current="page"`。`badge` が 0・空文字列・`null`・未指定なら出さない。アイコンは 22px。`alert`（読み上げ用の文言）を渡すと、新しいものがあることを示す点を出す |
| 選択の動き | 選択の背景（`.nav-bar-indicator`）は、`selected` が変わるとその項目まで滑る。最初の表示、選択なしからの選択、非表示から戻ったとき、項目の増減、大きさの変化（画面の回転、文字の大きさ）では、滑らせずに置く。動きを減らす設定と高コントラストでは滑らない。要素はつねにナビの最初の子なので、項目は `.nav-bar-item` で選ぶ（`:first-child` などは使わない） |

### Divider

| | |
| --- | --- |
| クラス | `.divider`（`<hr>`） |
| Svelte | `<Divider />` |

### SettingRow

| | |
| --- | --- |
| クラス | `.setting-row` / `-button` / `-icon` / `-info` / `-name` / `-description` / `-control` / `-control-slot` / `-control-hidden` / `-chevron` / `-delete` |
| Svelte | `<SettingRow name="..." description="..." icon="..."> {#snippet control()}<Toggle ... />{/snippet} </SettingRow>` |
| 処理中 | `busy` で、左のアイコンの位置に [Loader](#loader) を出す（行の名前が「起動中」などの状態を表すとき） |
| 他の使い方 | `onclick`（行全体が ghost ボタン `.setting-row-button` になり、右端に `chevron-right` `.setting-row-chevron` が付く。読み上げの名前は `name`、`control` は状態表示など飾りのみにする）、`deleting` / `ondelete` / `deleteLabel`（編集モードの ×。`deleteLabel` の既定は「削除」） |
| 包み | 右側の操作は `<div class="setting-row-control-slot">` で包みます（編集モードで操作のみを隠すため） |

### Section

| | |
| --- | --- |
| クラス | `.setting-section` / `-divider`（`<hr class="divider setting-section-divider">`） / `-title`（`<h2>`） |
| Svelte | `<Section title="通知">...</Section>` |
| 状態 | 区切り線は、前にもセクションがあるときのみ出る（CSS）。中身の縦の間隔は 10px |

### StatusLine

| | |
| --- | --- |
| クラス | `.status-line`（`-muted` / `-ok` / `-accent` / `-warn` / `-error` / `-busy`） |
| Svelte | `<StatusLine kind="ok" icon={CircleCheck}>最新です</StatusLine>`。`icon` は Svelte のアイコン部品か、アイコンの名前 |
| 状態 | `busy` で [Loader](#loader) のアイコン（`icon` より優先）を出し、行全体を少し待ってから出す。アイコンは 15px |

### Loader

読み込み中・処理中の表示は、すべてこれにそろえます。Lucide の `loader-circle` が回り、画面に文字は出しません。

```svelte
<Loader />                  <!-- 行や要素の中（16px） -->
<Loader center />           <!-- 画面や領域の中央（24px） -->
<Loader label="検索中" />    <!-- 読み上げの名前 -->
```

| | |
| --- | --- |
| クラス | `.loader`（`.loader-center`） / `.loader-icon`（`.spin`） |
| Svelte | `<Loader size center label class />`。`size` の既定は 16（`center` は 24） |
| 読み上げ | `label`（既定は「読み込み中」）を `.sr-only` に置き、`role="status"`。隣の文字やボタンの名前で分かるときは `label=""`（飾り） |
| 待ち時間 | すぐ終わる処理で一瞬だけ出ないように、200ms のあいだは出さない（CSS 変数 `--loader-delay` で変える） |
| 動きを減らす設定 | 回さずに、ゆっくり濃淡を変える |
| 位置 | `center` は、親の縦横の中央。`Page` の中身がこれのみなら画面の中央 |

文字を添えるのは、アイコンのみでは何をしているか分からないとき（ダウンロードの割合、時間のかかる処理）のみです。そのときは `<StatusLine busy>ダウンロード中 40%</StatusLine>` を使います。回るアイコンや「読み込み中…」の文字は、部品の外では作りません。

### Slider

| | |
| --- | --- |
| クラス | `.slider` / `-input`（`<input type="range">`） / `-value` |
| Svelte | `<Slider label="マイクの音量" min={0} max={200} step={5} bind:value format={(v) => `${v}%`} oninput={...} onchange={...} />` |
| 状態 | `oninput` は動かしている間、`onchange` は離したとき。`disabled` |

### Menu / MenuItem

`.menu` / `.menu-backdrop` / `.menu-item`（`.menu-item-danger`） / `.menu-item-label` / `.menu-item-reason`。

```svelte
<Menu class="..." onclose={() => (open = false)}>
  <MenuItem icon={Paperclip} onclick={...}>添付</MenuItem>
  <MenuItem danger onclick={...}>削除</MenuItem>
</Menu>
```

| | |
| --- | --- |
| Svelte | `<Menu label role class onclose area>` と `<MenuItem icon iconSize danger disabled reason checked class onclick>` |
| 状態 | `disabled` のとき、`reason` は項目名の下に小さく常に出る（ホバーのない画面でも読める）。`checked`（`true` / `false`）を渡すと、値を 1 つ選ぶ項目（`role="menuitemradio"` と `aria-checked`）。今の値の印は children に書く |
| 役割 | `role` の既定は `menu`。検索欄なども中に置くときは `group` にして、項目の入れ物を `role="menu"` にする |
| 置き場所 | 位置は使う側が `class` で決める（親の既定の位置は `top: 100% + 6px` を想定）。すき間を変えるときは、CSS で `--menu-gap` を px で指定して `top: calc(100% + var(--menu-gap))` にする。上へ出すときも同じすき間になる。置いたときに一度測り、下にはみ出して上のほうが広ければ上へ出し、左右にはみ出すなら横へずらす。左端がナビゲーションバー（`.nav-bar-side`）に隠れないよう、`.shell` の中にあるときは表示領域の左を基準に収める（測り方は `menuPlacement.ts`）。出す側にも入りきらないときは高さを抑え、`.scroll`（細いスクロールバー）でスクロールする |
| 範囲 | 画面全体ではなく特定の範囲（安全域の内側など）に収めるときは、`area={() => ({ top, right, bottom, left })}`（ビューポートの座標）を渡す。開いたまま基準の位置や画面の大きさが変わったら、`bind:this` した部品の `place()` で測り直す |

`<Menu>` は、幕（`onclose` があるとき）と本体の 2 つの兄弟の要素を作ります。閉じるのは呼んだ側です（`onclose` の中で親が外す）。`onclose` があるときは、Esc でも `onclose` を呼びます（日本語変換中の Esc は除く）。幕を右クリックすると、`onclose` を呼んだあと、その位置にある下の要素へ `contextmenu` を改めて届けます。

### Modal

| | |
| --- | --- |
| クラス | `.modal-scrim`（幕） / `.modal`（`role="dialog" aria-modal="true"`、幅は `--modal-w`） / `-title` / `-actions`（ボタンの並び） |
| Svelte | `<Modal title="..." width={420} onclose={...}>...</Modal>` |
| 状態 | Esc と幕のクリックで `onclose`（閉じるのは呼んだ側）。開いたとき最初の入力欄・ボタンにフォーカスし、閉じたら元のフォーカスに戻す（`focusFirstIn`） |

### PanelBar

| | |
| --- | --- |
| クラス | `.top-bar .panel-bar`（`<header>`） / `-main` |
| Svelte | `<PanelBar>題名{#snippet actions()}...{/snippet}</PanelBar>` |

### Page

| | |
| --- | --- |
| クラス | `.page`（`<section>`） / `-title` / `-body`（`.scroll`） / `-headless` / `-inner` |
| Svelte | `<Page title="..." onback={...} header={true} class="...">{#snippet heading()}...{/snippet}{#snippet actions()}...{/snippet}...</Page>` |
| 状態 | `header` が false のときは `PanelBar` を出さず、`.page-headless` で上の余白のみ取る。`header` が true のとき、`onback` を渡すと左に戻るボタンを置く。`heading` は見出しの表示を差し替える（`title` は領域の読み上げ名のまま） |
| 決まり | `actions`（上端の行）の `IconButton` は、`iconSize` を指定しない（既定の 18。ページどうしで大きさがそろう） |

### SuggestList

| | |
| --- | --- |
| クラス | `.suggest-list`（`<ul role="listbox">`） / `-option`（`<li role="option">`） / `-item`（`<button>`。`-selected`）。中身の `-item-title` / `-item-detail` などは使う側で書く |
| Svelte | `<SuggestList bind:this={list} bind:index items={users} key={(u) => u.id} label="メンション" onpick={pick} onclose={close}>{#snippet item(u)}...{/snippet}</SuggestList>`。入力欄の `keydown` から `list.keydown(e)` |
| 状態 | `keydown` は、上下（端でぐるっと回る）・Enter・Tab（選ぶ）・Esc（`onclose`）を処理したら `true`（既定の動作も止める）。候補が空なら `false`。ボタンは `mousedown` で入力欄からフォーカスを奪わない。マウスが乗って動いた候補は、選択中（`index`）になる |
| スクロール | キーや外から選んだ候補は、見える位置まで一覧をスクロールする（`items` が変わったときも）。マウスで選んだ候補は追わない（ホイールの邪魔をしない）。使う側で `scrollIntoView` を足さない |

### Select

値を 1 つ選ぶ欄。`<select>` の代わりに使います。**Android では**、押すと欄のすぐ近くにメニュー（[Menu](#menu--menuitem) と同じ見た目）を開きます。他の OS では標準の `<select class="select">` のままです。操作のメニューには使わず、`Menu` を使います。

```svelte
<!-- before -->
<select class="select week" aria-label="週の始まり" value={start} onchange={(e) => save(Number(e.currentTarget.value))}>
  {#each options as o (o.value)}<option value={o.value}>{o.label}</option>{/each}
</select>
<!-- after -->
<div class="week-row"><Select class="week" label="週の始まり" value={start} {options} onchange={save} /></div>

<style>
  /* Svelte のスコープ付き CSS は子の部品の要素に当たらないので、:global で書き、親の要素で範囲を絞る */
  .week-row :global(.week) { width: auto; }
</style>
```

**表示する値は、つねに渡した `value` です。** `onchange` で値を受け取り、保存できたら `value` の元を更新します。更新しなければ（保存の失敗など）、前の値のままです。`bind:value` は使えません。画面内の変数に入れるのみなら、`value={word.pos} onchange={(v) => (word.pos = v)}` と書きます。非同期で保存する間は、`disabled` にします。

| | |
| --- | --- |
| Svelte | `<Select value={v} options={[{ value, label, detail?, disabled? }]} label="..." onchange={(v) => ...} />`。値は文字列か数で、`onchange` にはその値がそのまま渡る。`id` など他の属性は `<select>`・ボタンに渡る |
| 引数 | `placeholder`（値に合う選択肢が無いときの文）、`search`（一覧に検索欄。長い一覧向け）、`disabled`、`picker`（Android の判定を変える。画面の確認用）。`placeholder` と `search` は Android のみ |
| クラス | `.select`（Android の閉じた状態は `<button class="select picker-trigger">`）。`class` に当てるスタイルは `:global(...)` で書く（スコープ付きのままだと未使用として消え、どの OS でも当たらない）。要素名の `select` は外す（Android ではボタン）。開いた一覧は `body` の直下の `.picker` の中の `.menu.picker-menu`（`.picker-anchor` / `-list` / `-text` / `-label` / `-detail` / `-check` / `-active` / `-search` / `-empty`） |
| 状態 | 開くと今の値の行を背景と右端の印で示し、その行にフォーカスする。`search` のときは検索欄にフォーカスする。読み上げにはモーダルのダイアログになり、項目は `menuitemradio` の選択状態を持つ。`disabled` の選択肢は Android の一覧に出さない。開いている間に欄が `disabled` になると閉じる。選択肢が変わっても、強調は同じ値を追う |
| 置き場所 | 欄の 2px 下。下に入りきらず上のほうが広ければ、2px 上。画面の右寄りの欄では右端をそろえる。幅は欄以上（最小 12em）。高さは画面の半分までで、超える分は中でスクロールする。安全域と画面のキーボードは避け、画面の回転などで欄が動いたり、選択肢が増減したりすれば置き直す。`Modal` の中から開いても、その上に重なる |
| 閉じる操作 | 外側のタップ・長押し・右クリック（透明な `.menu-backdrop`。下の画面や `Modal` には届かない）、戻る操作（`setBackLayer` を登録したアプリ）、Esc（外側の `Modal` やアプリのキー操作には届けない）、Tab。閉じると欄にフォーカスを戻す。欄が隠れた場合は、次に置き直すときに閉じる |
| キー | 上下・Home・End・Enter・Space・Tab（選ばずに閉じる）。`search` のときは検索欄が受け（上下・Enter・Tab）、検索の語が変わると先頭の候補を強調する。候補が無ければ「見つかりません」。変換中のキーは扱わない |

---

### ツールチップ

`title` 属性の代わりです。`.tooltip` / `-content` / `-text` / `-arrow`。

```svelte
<script lang="ts">
  import { tooltip } from '@3pino/ui-kit-web/tooltip';
</script>

<IconButton icon={Copy} label="コピー" {@attach tooltip('コピー')} />
<span class="name" {@attach tooltip(file.name, { truncatedOnly: true })}>{file.name}</span>

{#snippet keys()}検索 <kbd class="kbd">Ctrl</kbd> <kbd class="kbd">F</kbd>{/snippet}
<IconButton icon={Search} label="検索" {@attach tooltip(keys)} />
```

Svelte でない側は `setTooltip(el, content, options)` を使い、返り値の関数で外します。`data-tooltip` や `title` を使うページは、起動時に `installTooltips()` を呼びます。

| | |
| --- | --- |
| 中身 | 文字（改行はそのまま）、snippet。`setTooltip` では、ノードや、開くたびに呼ぶ関数（`{ node, destroy }` を返せる）も。空の値は出さない。中のボタンやリンクは押せない |
| 引数 | `placement`（既定は `'top'`。入らなければ反対側）、`truncatedOnly`（省略されているときだけ）、`onopen` / `onclose` |
| 開く | マウスやペンを載せて 0.4 秒後（`TOOLTIP_DELAY_MS`）。閉じた直後の次の要素と、キーボードで移ったときはすぐ。タッチでは開かない。`role="grid"` の中を矢印キーで移ったときも開かない |
| 閉じる | 離れる、押す、文字を入力する、Esc、スクロール、ウィンドウの切り替え、`hideTooltip()` |
| 読み上げ | 文字は、名前の無いボタンなどでは `aria-label`、ほかは名前と違うときだけ `aria-description`。文字以外は、開いている間の `aria-describedby` |
| 属性 | `data-tooltip="…"`（`data-tooltip-pos="bottom"`・`data-tooltip-truncated`）でも付けられる。プラグインやライブラリが付けた `title` も、同じ見た目で出る |
| テーマ | `--tooltip-bg`・`--tooltip-text`・`--tooltip-border`・`--tooltip-radius`・`--tooltip-max-width`、または `.tooltip` の上書き |

`title` を足していないことは、各リポジトリの試験で確認します。

```ts
import { nativeTooltips } from '@3pino/ui-kit-web/testing/titleScan';

it('title 属性を使わない', () => {
  expect(nativeTooltips('src')).toEqual([]);
});
```

要素でないオブジェクトへの `.title =` など、そう見えるだけの行は、第 2 引数に返る形のまま書きます。

### SortableList

`.sortable-list`（中の `.sortable-list-item` / `-body` は部品の中で書く）。

```svelte
<SortableList items={...} getId={(i) => i.id} getLabel={(i) => i.name} onmove={(id, to) => ...} onremove={...} removable={...}>
  {#snippet row(item, state)}...{/snippet}
</SortableList>
```

- 行（中のボタン・入力欄などを除く）をドラッグ（行にフォーカスして上下キー・Home・End でも動かせる）。他の行が空きへ滑って、入る位置が見える
- マウス・ペン: 縦に動かすと並べ替え。タッチ: 長押し（`LONG_PRESS_MS`）のあと、押したまま動かす。長押しの前の縦の動きはページのスクロール
- 長押しで「編集モード」（振動で知らせる）。行を持ち上げて選択し、編集モードでは並べ替えも削除もすぐできる。`onremove` があれば Delete キーでも入る。リストの外のタップか Escape で終わる
- 並びの保存は `onmove` で親が行う。行の中身は `row`（snippet）で渡し、第 2 引数で編集モードの状態と削除（`{ deleting, canRemove, remove }`）を受け取る
- 振動は `setHaptics` で差し替えられます（既定は `navigator.vibrate`）。並べ替えの計算は `sortable.ts`（DOM を使わない関数。`moveItem` など）

### スライド遷移

`@3pino/ui-kit-web/slide.svelte` と `@3pino/ui-kit-web/slide`。切り替え前の要素を複製して重ねつつ、新しい中身を反対側から滑り込ませます（動かすとスクロールバーが出る可能性がある場所では、その場でフェードします）。`PanelBar`（`.top-bar`）やスクロールバーは動かさず、実際の DOM も即座に切り替えます。

- `watchTabSlide({ host, tab, order, vertical })`: ナビバーの切り替え。`vertical: () => !ui.isMobile` を渡すと、広い画面の左縦並び（`.nav-bar-side`）では縦、狭い画面の下タブでは横にスライドします
- `watchSubSlide(key, depthOf, opts?)`: 設定の小項目や詳細画面への移動・戻り（横スライド）。`watchTabSlide` の内側では `host` を省略できます
- `watchDirSlide({ dir, host, target, ready })`: フォルダ階層の上下移動（`dirSlideDirection`）
- `captureSlideSnapshot` / `runSlideTransition`: 低水準のスナップショットと Web Animations 実行（`prefers-reduced-motion: reduce` では省略）

---

## 部品の外から決めること

アプリごとに違うことは、部品の中に持たず、拡張点（フック）にしてあります（`import { ... } from '@3pino/ui-kit-web'`）。

| 関数 | 何を決めるか | 既定 |
| --- | --- | --- |
| `defineBuiltinIcon(name, { body, attrs })` | アプリの独自のアイコン（ロゴなど）。上書きできない | なし |
| `registerIcon(name, svg)` | あとから足すアイコン（プラグインなど）。返り値の関数で外す | なし |
| `setIconResolver((name) => IconDef \| 'pending' \| null)` | 名前の検索方法。`'pending'` を返したら、読み込めたときに `rerender()` を呼ぶ。`null` で Lucide に戻す | Lucide |
| `setBackLayer((close) => remove)` | 開いている `Select` の一覧を、戻る操作（Android の戻るボタンなど）で閉じる登録。アプリは起動時に 1 回、自分の重なりの関数（`(close) => ui.pushLayer(close)`）を渡す。`@3pino/app-kit-web` の `startAppShell` を使うアプリは、`startAppShell` が登録するので呼ばない | 登録なし（戻る操作では閉じない） |
| `setHaptics((ms) => void)` | 短い振動の方法（長押しの合図）。`null` で既定に戻し、返り値は差し替える前のもの | `navigator.vibrate` |

トースト・確認ダイアログ・戻る操作など、アプリの機能に結びつくものは、このパッケージには含めません。

## CSS クラスの決まり

- 部品は `.part`、部品の中は `.part-child`、状態は `.part-state`（例: `.toggle-on`）
- 位置や大きさなど、使う場所のみの調整は、`class` を渡して使う側の `<style>` で `:global(.xxx)` を使って書く
- 部品を足したり DOM を変えたりしたら、`@3pino/design-system` の CSS・この文書・`components.test.ts`（部品ごとの DOM と動きの試験）をそろえる
- 見た目の CSS は `@3pino/design-system` のグローバルのクラスが正。部品に `<style>` は書かない（実行時に決まる値は `style:` や CSS カスタムプロパティで渡す。`noStyle.test.ts`）
- スクロールする領域は `.scroll` / `.scroll-x` を使い、部品で `overflow: auto` / `scroll` を指定しない（`noOverflow.test.ts`）

他のグローバルクラス（design-system）: `.field-label`（入力欄の上の小さな見出し）、`.muted`、`.scroll`、`.scroll-x`、`.badge`、`.kbd`、`.spin`、`.sr-only`、`.top-bar`。
