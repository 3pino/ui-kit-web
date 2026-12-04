# 3pino の共通パッケージ早見表

「どれに何を足すか」「どれが何に頼るか」を 1 か所で確認するための表です。
各パッケージの詳しい説明は、それぞれの README を見てください。

## 一覧

| パッケージ | 役目 | 中身 |
| --- | --- | --- |
| [`@3pino/design-system`](https://github.com/3pino/design-system) | **見た目**（CSS） | トークン（色・余白・角丸）・リセット・`.btn` `.menu` `.modal` などのクラス |
| [`@3pino/ui-kit-web`](https://github.com/3pino/ui-kit-web) | **小さな部品**（Svelte） | `Button` `Modal` `Menu` `Toggle` など。アイコンの登録簿。並べ替え・ジェスチャー・振動 |
| [`@3pino/app-kit-web`](https://github.com/3pino/app-kit-web) | **アプリの土台**（TS＋Svelte） | プラットフォーム判定・ストレージ・Tauri 呼び出し・トースト・確認・戻る操作・更新・設定画面 |
| [`@3pino/viewer-kit-web`](https://github.com/3pino/viewer-kit-web) | **拡大表示**（Svelte） | 写真・PDF・ライブ映像の全画面（前後移動・スワイプ・ピンチ） |
| [`@3pino/explorer-kit`](https://github.com/3pino/explorer-kit) | **ファイルエクスプローラー**（Svelte） | 一覧・選択・コピー／貼り付け・ゴミ箱などの画面と決まり（fixplor にも同じ内容が [`packages/explorer-kit`](https://github.com/3pino/fixplor/tree/main/packages/explorer-kit)） |

## 依存の向き

下のものほど基礎です。矢印は「頼る」。上から下へだけ向き、逆向きはありません。

```mermaid
graph TD
  apps["アプリ<br/>(disnans / fixplor / offsave)"]
  explorer[explorer-kit]
  viewer[viewer-kit-web]
  app[app-kit-web]
  ui[ui-kit-web]
  ds[design-system]

  apps --> explorer
  apps --> viewer
  apps --> app
  apps --> ui
  apps --> ds
  explorer --> ui
  viewer --> app
  viewer --> ui
  app --> ui
  app --> ds
  ui -.->|クラス名だけ使う| ds
```

- `design-system` は、何にも頼らない（CSS だけ）
- `ui-kit-web` は CSS を持たず、`design-system` のクラス名だけを使う
- `app-kit-web` は `ui-kit-web` と `design-system` に頼る
- `viewer-kit-web` は `app-kit-web`（`core/zoom` など）と `ui-kit-web` に頼る
- `explorer-kit` は `ui-kit-web` に頼る（`app-kit-web` には頼らない。必要な機能は `ExplorerHost` で渡される）

## どこに置くか

迷ったら上から順に当てはめます。

1. **色・余白・クラスの見た目** → `design-system`（`ui-kit-web` の `<style>` には書かない。[TODO.md](../TODO.md) 参照）
2. **アプリの言葉も画面の状態も持たない、小さな部品** → `ui-kit-web`
3. **画面に依らない処理、アプリ全体の状態（トースト・戻る操作など）** → `app-kit-web`
4. **写真・PDF の全画面表示** → `viewer-kit-web`
5. **ファイル一覧の画面と決まり** → `explorer-kit`
6. **特定のアプリの言葉・仕組み** → どれにも入れず、アプリ側

## 使っているアプリ（各アプリの `package.json` より）

| アプリ | design-system | ui-kit-web | app-kit-web | viewer-kit-web | explorer-kit |
| --- | --- | --- | --- | --- | --- |
| [disnans](https://github.com/3pino/disnans) | v0.4.2 | v0.3.4 | v0.6.2 | v0.1.0 | — |
| [fixplor](https://github.com/3pino/fixplor) | v0.4.2 | v0.3.6 | v0.6.2 | v0.1.0 | `packages/` の中（`*`） |
| [offsave](https://github.com/3pino/offsave) | v0.4.2 | v0.3.6 | v0.6.2 | — | — |

最新のタグ: design-system v0.4.2 / ui-kit-web v0.3.6 / app-kit-web v0.6.2 / viewer-kit-web v0.1.0 / explorer-kit v0.4.0

## 取り込むときの共通の決まり

- どれも **ソースのまま**配る（ビルド済みの JS は無い）。取り込む側の Vite が変換する
- 取り込む側の `vite.config.ts` で `optimizeDeps.exclude` に入れる
- 依存は peer。アプリが全部を直接 `package.json` に書く（上の表のとおり）
- 開発中は隣のリポジトリを `file:` で指してよいが、公開のときは**タグの版**に戻す
- 変えたらバージョンを上げて `git tag vX.Y.Z`

## 確認が必要なこと

- ui-kit-web は `package.json` が 0.3.7 で README も v0.3.7 を案内しているが、タグは v0.3.6 までしかない（`git tag v0.3.7` が要る）
- アプリごとに ui-kit-web の版がそろっていない（disnans だけ v0.3.4。`kakiume-logo` など新しいアイコンは v0.3.7 から）
- `explorer-kit` が 2 か所にある（`repos/explorer-kit` と `fixplor/packages/explorer-kit`。どちらも 0.4.0）。どちらかを正にして、もう一方をやめる
- `ui-kit-web` の devDependencies の `design-system` は v0.4.1。他は v0.4.2
- `app-kit-web`・`viewer-kit-web`・`explorer-kit` の devDependencies が指す ui-kit-web の版が古い（v0.1.0〜v0.3.0）

