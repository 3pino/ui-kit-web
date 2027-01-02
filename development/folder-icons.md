# フォルダのアイコンの一覧

最終更新: v0.8.11

オーナーが追加したいフォルダのアイコンの一覧です。[Lucide Studio](https://studio.lucide.dev/) で `folder` を開くと、「More」に、右下に重ねられる印が並びます。名前は `folder-<印の名前>` です。2026-12-31 に画面で確認した時点で、印は 136 個あります。

## 追加の手順

- フォルダ版の取り出しには、Lucide Studio で GitHub にログインする必要があります。オーナーが `shadcn add` の URL（名前は `name=`）を送るか、オーナーが Orca のブラウザでログインしたタブからエージェントが取り出します。
- 取り出しには 1 日あたりの回数制限があります。2026-12-31 は、10 個取り出した後に `Pattern rate limit exceeded. Come back tomorrow.` になりました。制限は回避せず、翌日に続けます。2027-01-01 は、13 個を取り出せました。
- ログインしたタブでは、「More」の `folder-<印の名前>` を押すと、編集画面のエディタにフォルダ版の SVG が出ます。1 個ごとに `folder` を開き直してから押すと、前の形が残りません。
- 公式ツールで作った形なので、直しません。
- 追加先は `src/brandIcons.ts`（共通の独自アイコン）です。
- コマンドは実行しません。URL を開くと、線データが JSON で返ります。

## URL が要るもの（104 個）

| 分類 | 印の名前 |
|---|---|
| 矢印 | `arrow-up` `arrow-up-right` `arrow-right` `arrow-down-right` `arrow-down` `arrow-down-left` `arrow-left` `arrow-up-left` `arrows-up-down` `arrows-left-right` `arrow-long-up` `arrow-long-down` `arrow-long-left` `arrow-long-right` `chevron-up` `chevron-down` `chevron-left` `chevron-right` `chevrons-left` `chevrons-right` |
| 操作 | `mouse-pointer` `reply` `share` `plug` `play` `pause` `stop` `power` `sliders` `scan` `backup` `database` `type` |
| 状態 | `info` `alert` `question-mark` `signal` `shield` `badge` `ban` |
| お金と記号 | `cent` `dollar-sign` `euro` `indian-rupee` `japanese-yen` `pound-sterling` `russian-ruble` `turkish-lira` `divide` `percent` `radical` `function` `digit` `asterisk` `tilde` `slash` |
| もの | `text` `ai` `cloud` `rss` `fire` `leaf` `scissors` `plane` `zap` `map-pin` `link` `package` |
| 文字 | `letter-a` から `letter-z` まで（26 個） |
| 数字 | `number-0` から `number-9` まで（10 個） |

追加済み: `folder-arrow-up` `folder-text` `folder-database` `folder-play` `folder-package` `folder-braces` `folder-zap` `folder-terminal` `folder-plug` `folder-type` `folder-cloud` `folder-shield` `folder-ai` `folder-arrow-down` `folder-share` `folder-link` `folder-house` `folder-smartphone` `folder-video-camera` `folder-audio` `folder-alert` `folder-badge` `folder-function` `folder-map-pin` `folder-percent` `folder-arrows-left-right` `folder-scissors` `folder-ban` `folder-mouse-pointer` `folder-sliders`

## Material Icon Theme のフォルダとの対応

取り込むアイコンは、Material Icon Theme に同じ種類のフォルダがあるかで選びます。左の列は Material Icon Theme のアイコン名（`folder-` を除いたもの）です。それぞれに当てるフォルダ名は、Material Icon Theme の [folderIcons.ts](https://github.com/material-extensions/vscode-material-icon-theme/blob/main/src/core/icons/folderIcons.ts) の `folderNames` にあります。

ホームの直下の `Desktop`・`Downloads`（`download`）・`Documents`・`Pictures`・`Music`・`Videos`・`Movies`・`Library`・`Public` などのユーザーのフォルダは、慣例として `folder-` 系を使いません。他の場所の同じ名前には、下の対応のアイコンを当てます。

### 追加済み

| Material | アイコン |
|---|---|
| `docs` `instructions` | `folder-text` |
| `database` `migrations` `seeders` | `folder-database` |
| `packages` `lib` | `folder-package` |
| `ci` `gh-workflows` | `folder-play` |
| `json` | `folder-braces` |
| `skills` | `folder-zap` |
| `upload` | `folder-arrow-up` |
| `console` | `folder-terminal` |
| `plugin` | `folder-plug` |
| `font` | `folder-type` |
| `server` `serverless` | `folder-cloud` |
| `guard` `policy` | `folder-shield` |
| `robot` `prompts` | `folder-ai` |
| `download` | `folder-arrow-down` |
| `shared` | `folder-share` |
| `link` | `folder-link` |
| `home` | `folder-house` |
| `mobile` | `folder-smartphone` |
| `video` | `folder-video-camera` |
| `audio` | `folder-audio` |
| `functions` | `folder-function` |
| `coverage` | `folder-percent` |
| `mappings` | `folder-arrows-left-right` |
| `routes` | `folder-map-pin` |
| `snippet` | `folder-scissors` |
| `license` | `folder-badge` |
| `error` | `folder-alert` |
| `deprecated` | `folder-ban` |
| `images` | `folder-image` |
| `ui` `layout` | `folder-mouse-pointer` |
| `utils` `helper` | `folder-sliders` |
| `debug` | `folder-bug` |
| `api` | `folder-api` |
| `event` | `folder-event` |
| `messages` | `folder-messages` |
| `app` `core` `components` | `folder-app` |

### 上のアイコンを兼用する

| Material | アイコン |
|---|---|
| `resource` `log` | `folder-text` |
| `class` | `folder-database` |
| `development` | `folder-code` |
| `scripts` | `folder-terminal` |
| `generator` | `folder-sync` |
| `public` | `folder-cloud` |
| `i18n` | `folder-type` |
| `views` | `folder-image` |
| `hook` | `folder-hook` |
| `benchmark` | `folder-benchmark` |
| `theme` `css` | `folder-theme` |
| `attachment` | `folder-attachment` |
| `include` | `folder-plus` |
| `controller` `environment` | `folder-cog` |
| `connection` `middleware` | `folder-plug` |
| `examples` | `folder-play` |
| `meta` | `folder-text` |
| `command` | `folder-terminal` |
| `tools` | `folder-sliders` |
| `rules` | `folder-shield` |
| `claude` | `folder-ai` |
| `typescript` | `folder-type` |
| `kotlin` `java` `javascript` `python`（`__pycache__` を除く） | `folder-code` |
| `python` の `__pycache__` | `folder-clock` |

`trash` は、フォルダのアイコンではなく Lucide の `trash-2` を当てます。

### 公式の Lucide を使う

| Material | アイコン |
|---|---|
| `src` | `folder-code` |
| `test` | `folder-check` |
| `dist` `export` | `folder-output` |
| `input` `import` | `folder-input` |
| `config` | `folder-cog` |
| `git` | `folder-git` |
| `keys` | `folder-key` |
| `secure` `private` | `folder-lock` |
| `temp` | `folder-clock` |
| `update` | `folder-sync` |
| `archive` | `folder-archive` |
| `tasks` | `folder-kanban` |
| `bibliography` | `folder-bookmark` |
| `container` | `folder-box` |
| `admin` | `folder-user` |
| `client` | `folder-users` |
| `mock` | `folder-pen` |
| `review` | `folder-search` |

### 取り出せていない

| Material | アイコン |
|---|---|
| `backup` | `folder-backup` |

`backup` は、2027-01-01 に Studio が `Failed to create pattern`（400）を返しました。回数制限とは別の応答です。

## 自分で描いたもの

`folder-image` は、Lucide と Studio に画像の印が無いので、Lucide の `folder` と `image` の形から描きました（オーナーが選んだ案）。別名は `folder-images` です。

`folder-bug`・`folder-api`・`folder-event`・`folder-messages`・`folder-app`・`folder-hook`・`folder-benchmark`・`folder-theme`・`folder-attachment`・`folder-paperclip` も、Studio に印が無いので描きました。`folder-paperclip` は、当てるフォルダがまだ無い予備です。印の形は Material Icon Theme の同じ種類に合わせています。フォルダの外形は Studio のものと同じで、右下の印との間を空けます。

## 公式の Lucide に同じ名前があるもの（17 個。URL は要りません）

`@lucide/svelte` 1.94.0 に入っています。

| 印の位置 | 名前 |
|---|---|
| 右下（Studio の形と同じ置き方） | `folder-box` `folder-clock` `folder-cog` `folder-key` `folder-lock` `folder-pen` `folder-search` `folder-sync` `folder-user` `folder-users` |
| 中央（Studio の形とは違う置き方） | `folder-bookmark` `folder-check` `folder-code` `folder-dot` `folder-minus` `folder-plus` `folder-x` |

## Studio にあって、一覧に入れていない印（15 個）

`braces` `terminal` `git` `smartphone` `headphones` `audio` `volume` `music` `video-camera` `chart-pie` `quote` `house` `heart` `star` `sparkles`

このうち `braces` `terminal` `smartphone` `audio` `video-camera` `house` は、Material Icon Theme の種類に合わせて追加しました。
