# フォルダのアイコンの一覧

最終更新: v0.8.6

オーナーが追加したいフォルダのアイコンの一覧です。[Lucide Studio](https://studio.lucide.dev/) で `folder` を開くと、「More」に、右下に重ねられる印が並びます。名前は `folder-<印の名前>` です。2026-12-31 に画面で確認した時点で、印は 136 個あります。

## 追加の手順

- フォルダ版の取り出しには、Lucide Studio で GitHub にログインする必要があります。オーナーが取り出して、`shadcn add` の URL を送ります。名前は URL の `name=` です。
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

受け取り済み（未追加）:

```
https://studio.lucide.dev/api/shadcn?value=2.18u0v-8l-4_4M2o10.343V8B0-2-2h-7.9B1-1.69-.9L9.6_3.9AF7.93_3H4B0-o2v13B0o2h10m2o16-4-4&name=folder-arrow-up
```

## 公式の Lucide に同じ名前があるもの（17 個。URL は要りません）

`@lucide/svelte` 1.94.0 に入っています。

| 印の位置 | 名前 |
|---|---|
| 右下（Studio の形と同じ置き方） | `folder-box` `folder-clock` `folder-cog` `folder-key` `folder-lock` `folder-pen` `folder-search` `folder-sync` `folder-user` `folder-users` |
| 中央（Studio の形とは違う置き方） | `folder-bookmark` `folder-check` `folder-code` `folder-dot` `folder-minus` `folder-plus` `folder-x` |

## Studio にあって、一覧に入れていない印（15 個）

`braces` `terminal` `git` `smartphone` `headphones` `audio` `volume` `music` `video-camera` `chart-pie` `quote` `house` `heart` `star` `sparkles`
