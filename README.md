# @3pino/ui-kit-web

最終更新: v0.8.9

**[3pino Works](https://github.com/3pino/works)** のアプリ共通の UI 部品（Svelte 5）。
各アプリの他、共通の部品の [@3pino/app-kit-web](https://github.com/3pino/app-kit-web)・[@3pino/viewer-kit-web](https://github.com/3pino/viewer-kit-web)・[@3pino/explorer-kit](https://github.com/3pino/fixplor/tree/main/packages/explorer-kit) も使います。

- **Svelte の部品**: `Button` `IconButton` `Icon` `Toggle` `TextInput` `SegmentedButton` `NavBar` `Divider` `SettingRow` `Section` `StatusLine` `Loader` `Slider` `Menu` `MenuItem` `Modal` `PanelBar` `Page` `SuggestList` `SortableList` `Select`
- **DOM の作り手は出しません**。Svelte でない側が DOM の要素を必要とするとき（Disnans のプラグイン向けの `disnans.ui` など）は、使う側がこの部品を `mount` して、できた要素を渡します
- **ツールチップ**: `@3pino/ui-kit-web/tooltip`。`title` 属性の代わりに使い、`@3pino/ui-kit-web/testing/titleScan` の試験で確認します
- **並べ替えの計算・ジェスチャー・振動・スライド遷移**: `@3pino/ui-kit-web/sortable` `@3pino/ui-kit-web/gesture` `@3pino/ui-kit-web/haptics` `@3pino/ui-kit-web/slide` `@3pino/ui-kit-web/slide.svelte`
- **アイコン**（`@3pino/ui-kit-web/icons`）: 名前から引く登録簿（Lucide Icons など）。アプリのロゴや brand icons は `@3pino/ui-kit-web/brandIcons`

どのパッケージが何を持ち、何に頼るかは [3pino/works の docs/packages.md](https://github.com/3pino/works/blob/main/docs/packages.md)（kit と design-system の早見表）。

CSS は [@3pino/design-system](https://github.com/3pino/design-system) のクラスを使います。このパッケージは CSS を持ちません。部品ごとの使い方は [development/ui.md](development/ui.md)。

## 使い方

```sh
npm install git+https://github.com/3pino/ui-kit-web.git#v0.8.11
```

開発サーバーの依存の事前バンドルは JS のみを想定しているので、取り込む側の `vite.config.ts` で外してください。

```ts
optimizeDeps: { exclude: ['@3pino/ui-kit-web'] },
```

peer: `svelte` `@lucide/svelte` `lucide` `@3pino/design-system`

```svelte
<script lang="ts">
  import Button from '@3pino/ui-kit-web/Button.svelte';
  import Upload from '@lucide/svelte/icons/upload';
</script>

<Button variant="primary" icon={Upload} onclick={upload}>配布</Button>
```

Svelte の外へ要素を渡す:

```ts
import { mount, unmount } from 'svelte';
import Toggle from '@3pino/ui-kit-web/Toggle.svelte';

const host = document.createElement('div');
const app = mount(Toggle, { target: host, props: { checked: true, label: '有効', onchange: save } });
const el = host.firstElementChild;   // <button class="toggle toggle-on" role="switch">
// 使い終わったら unmount(app)（Icon などが持つ購読を外す）
```

## 確認

```sh
npm install
git config core.hooksPath .githooks   # 一度だけ。commit の前に誤字、push の前に CI の検査（コンパイルの要らないもの）を動かす
npm run check   # 型
npm test        # 部品・アイコン・並べ替え・メニューの位置の試験（components.test.ts など）
```

## 変更するとき

- 部品を変えたら、[development/ui.md](development/ui.md) と `components.test.ts` をそろえる
- アプリ・プラグインに結びつくこと（トースト・確認・戻る操作など）は、ここに入れず、拡張点（`setIconResolver` `setHaptics` など）にする
- 変えたらバージョンを上げて `git tag vX.Y.Z`。各アプリは、タグを指定して取り込む
