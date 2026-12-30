import { defineBuiltinIcon, type IconDef } from './icons.svelte';

// 3pino のアプリ共通の独自アイコン。
// 使うアプリは、起動時に defineBrandIcons() を 1 回呼ぶ（登録簿の「本体の独自のアイコン」になり、上書きされない）。
// 新しいアイコンは、ここに足す。名前は、アプリのロゴなら `<アプリ名>-logo`、他の製品なら `brand-<名前>`、その他の共通アイコンは機能名（`clipboard-sync` など）

export const BRAND_ICONS: Readonly<Record<string, IconDef>> = {
  /** disnans のロゴ */
  'disnans-logo': {
    body: '<path d="M4 6.708V17.333a2 2 0 0 1-.4 1.2L2.2 20.4a1 1 0 0 0 1.057 1.567l3.413-.998a2 2 0 0 1 1.099.092A10 10 0 1 0 4.5 5.386A2 2 0 0 0 4 6.708z"/>',
    attrs: {},
  },
  /** fixplor のロゴ */
  'fixplor-logo': {
    body: '<path d="M14 3H4a2 2 0 0 0-2 2v16"/><path d="M3 11h7"/><path d="M14 7v2a2 2 0 0 0 2 2H20a2 2 0 0 1 2 2V19a2 2 0 0 1-2 2H6"/>',
    attrs: {},
  },
  /** kakiume のロゴ */
  'kakiume-logo': {
    body: '<path d="M3 5v14"/><path d="M10 5L3 12l7 7"/><path d="M14 5h6a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-6"/>',
    attrs: {},
  },
  /** kakiume のロゴ（ひらがな） */
  'kakiume-logo-hiragana': {
    body: '<path d="M2 3v18"/><path d="M7 3 2 12l5 9"/><path d="M11 3h9a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-9"/><path d="M8.5 8h8"/><path d="M12 6.3q-.6 5 0 10"/><path d="M16 10c-1.2 3.2-3.5 5.8-6.2 6.4-1.8-.4-1.8-3.2 1.2-4.9 3.2-1.8 7-.2 7 2.5 0 2.2-1.8 3.2-3.8 3.5"/>',
    attrs: {},
  },
  /** kakiume のロゴ（直接入力） */
  'kakiume-logo-direct': {
    body: '<path d="M2 3v18"/><path d="M7 3 2 12l5 9"/><path d="M11 3h9a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-9"/><path d="M10 17 13.5 7 17 17"/><path d="M11 14.5h5"/>',
    attrs: {},
  },
  /** pinohub のロゴ */
  'pinohub-logo': {
    body: '<circle cx="8" cy="7" r="4"/><circle cx="4" cy="19" r="2"/><circle cx="12" cy="19" r="2"/><circle cx="20" cy="19" r="2"/><path d="M4 7v10"/><path d="M10.53 14.59 11.37 17.1"/><path d="M16 7a4 4 0 0 1 4 4v6"/>',
    attrs: {},
  },
  /** offsave のロゴ */
  'offsave-logo': {
    body: '<path d="M12 18h.01"/><path d="M18 18v2a2 2 0 01-2 2H8a2 2 0 01-2-2V6"/><path d="m2 2 20 20"/><path d="M7.682 2.025A2 2 0 018 2h8a2 2 0 012 2v8.343"/>',
    attrs: {},
  },
  /** widfull のロゴ */
  'widfull-logo': {
    body: '<rect x="3" y="3" width="18" height="18" rx="4"/><rect x="6.5" y="6.5" width="4.5" height="4.5" rx="1"/><rect x="13" y="6.5" width="4.5" height="4.5" rx="1"/><rect x="6.5" y="13" width="11" height="4.5" rx="1"/>',
    attrs: {},
  },
  /** Docker */
  'brand-docker': {
    body: '<path d="M2 14c0 10 11 8 16 0z"/><path d="M3 7v4h5V7z"/><path d="M8 7v4h5V7z"/><path d="M8 3v4h5V3z"/><path d="M18 14c-2-1-2-4 1-6M18 14c2-2 2-2 4-1"/>',
    attrs: {},
  },
  /** Git */
  'brand-git': {
    body: '<path d="M12 2 2 12l10 10 10-10z"/><path d="M12 8.5V16"/><path d="m16 12.5-7-7"/><circle cx="12" cy="16" r="0.75"/><circle cx="12" cy="8.5" r="0.75"/><circle cx="16" cy="12.5" r="0.75"/>',
    attrs: {},
  },
  /** GitHub */
  'brand-github': {
    body: '<path d="M10.913 15.691c-3.404-.412-5.8-2.862-5.8-6.032c0-1.29.464-2.682 1.237-3.61c-.335-.85-.284-2.656.103-3.404c1.031-.128 2.424.413 3.249 1.16c.98-.31 2.01-.464 3.274-.464c.929 0 2.295.155 3.223.437c.798-.721 2.216-1.262 3.248-1.134c.36.697.412 2.5.077 3.377c.825.98 1.263 2.295 1.263 3.636c0 3.17-2.397 5.568-5.852 6.006c.876.567 1.47 1.805 1.47 3.223v2.68"/><path d="M10.965 15.665c-.877.567-1.47 1.805-1.47 3.223"/><path d="M9.495 18.888v2.68"/><path d="m9.19 18.443-.584.169-.612.014-.597-.132-.54-.29-.457-.405-.387-.477-.366-.491-.366-.479-.39-.428-.475-.304-.56-.05-.47.019"/>',
    attrs: {},
  },
  /** Markdown */
  'brand-markdown': {
    body: '<path d="M3 14 12 22l9-8h-4V3l-5 3-5-3v11z"/>',
    attrs: {},
  },
  /** Playwright */
  'brand-playwright': {
    body: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V3a1 1 0 0 1 1-1C6 2 10 4 12 4S18 2 19 2a1 1 0 0 1 1 1z"/><path d="M7.5 9c1-1 2-1 3 0"/><path d="M13.5 9c1-1 2-1 3 0"/><path d="M9 16c1 2 5 2 6 0"/>',
    attrs: {},
  },
  /** Python */
  'brand-python': {
    body: '<path d="M8 4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H10a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2M20 8a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H12M4 16a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2h8"/>',
    attrs: {},
  },
  /** Rust */
  'brand-rust': {
    body: '<path d="M6.39 7.41H13.94A2.11 2.11 0 0 1 13.94 11.63H8.03M8.03 7.41V15.75M5.92 15.75H10.25M13.03 11.63C14.63 11.63 15.47 15.75 17.11 15.75H17.89"/><circle cx="12" cy="12" r="10"/><circle cx="12" cy="3" r="1"/><circle cx="20.5595" cy="9.2188" r="1"/><circle cx="17.2901" cy="19.2812" r="1"/><circle cx="6.7099" cy="19.2812" r="1"/><circle cx="3.4405" cy="9.2188" r="1"/>',
    attrs: {},
  },
  /** Node.js */
  'brand-nodejs': {
    body: '<path d="M21.71 8.04C21.71 7.66 21.51 7.32 21.19 7.13L12.52 2.14C12.37 2.06 12.21 2.01 12.04 2H11.95C11.78 2 11.63 2.06 11.47 2.14L2.81 7.13C2.49 7.32 2.29 7.67 2.29 8.04L2.31 21.47C2.31 21.66 2.4 21.83 2.56 21.93S2.91 22.02 3.08 21.93L8.23 18.97C8.56 18.77 8.75 18.43 8.75 18.07V11.79C8.75 11.42 8.95 11.06 9.28 10.88L11.47 9.62C11.64 9.52 11.81 9.48 11.99 9.48S12.36 9.52 12.52 9.62L14.71 10.88C15.03 11.06 15.23 11.42 15.23 11.79V18.07C15.23 18.43 15.43 18.77 15.75 18.97L20.9 21.93C21.06 22.02 21.27 22.02 21.43 21.93C21.58 21.84 21.68 21.66 21.68 21.47L21.71 8.04Z"/>',
    attrs: {},
  },
  /** HTML5 */
  'brand-html5': {
    body: '<path d="M3.43 2 4.99 19.67 12 22l7.01-2.33L20.57 2z"/><path d="M17.29 6.65H7.8L8.18 11H15.82L15.39 15.7 12 16.63 8.58 15.7 8.37 13.16"/>',
    attrs: {},
  },
  /** CSS3 */
  'brand-css3': {
    body: '<path d="M3.43 2 4.99 19.67 12 22l7.01-2.33L20.57 2z"/><path d="M6.72 6.63H17.3L7.13 10.93H15.82L15.46 15.58 12.04 16.56 8.66 15.62 8.45 13.11"/>',
    attrs: {},
  },
  /** JavaScript */
  'brand-javascript': {
    body: '<path d="M2 2V22H22V2z"/><path d="M11.17 11.59V16.99C11.17 18.44 10.41 19 9.27 19C8.19 19 7.62 18.39 7.25 17.66"/><path d="M18.66 12.45C18.19 11.62 17.59 11.3 16.72 11.3C15.61 11.3 14.9 12 14.9 12.94C14.9 13.98 15.52 14.46 16.6 14.93L17.07 15.13C18.3 15.66 19 16.12 19 17.23C19 18.34 18.09 19 16.81 19C15.48 19 14.65 18.34 14.17 17.47"/>',
    attrs: {},
  },
  /** TypeScript */
  'brand-typescript': {
    body: '<path d="M2.75 2H21.25C21.67 2 22 2.33 22 2.75V21.25C22 21.67 21.67 22 21.25 22H2.75C2.33 22 2 21.67 2 21.25V2.75C2 2.33 2.33 2 2.75 2z"/><path d="M6.16 11.72H12.06M9.11 11.72V19"/><path d="M18.66 12.45C18.19 11.62 17.59 11.3 16.72 11.3C15.61 11.3 14.9 12 14.9 12.94C14.9 13.98 15.52 14.46 16.6 14.93L17.07 15.13C18.3 15.66 19 16.12 19 17.23C19 18.34 18.09 19 16.81 19C15.48 19 14.65 18.34 14.17 17.47"/>',
    attrs: {},
  },
  /** React */
  'brand-react': {
    body: '<path d="M17.3 8.92A9.78 3.66 0 0 1 17.3 15.08A9.61 3.66 60 0 1 12 18.11A9.61 3.66 120 0 1 6.7 15.08A9.78 3.66 0 0 1 6.7 8.92A9.61 3.66 60 0 1 12 5.89A9.61 3.66 120 0 1 17.3 8.92z"/><path d="M12 13.83a1.83 1.83 0 1 0 0-3.66a1.83 1.83 0 1 0 0 3.66z"/>',
    attrs: {},
  },
  /** Vue */
  'brand-vue': {
    body: '<path d="M4 3h4.24a1 1 0 0 1 .87.5l2.02 3.5a1 1 0 0 0 1.74 0l2.02-3.5a1 1 0 0 1 .87-.5H20a2 2 0 0 1 1.73 3l-8 14a2 2 0 0 1-3.46 0l-8-14A2 2 0 0 1 4 3Z"/><path d="M7.89 6.59 12 13.71 16.11 6.59"/>',
    attrs: {},
  },
  /** クリップボード同期 */
  'clipboard-sync': {
    body: '<path d="M10.297 22H6a2 2 0 01-2-2V6a2 2 0 012-2h2"/><path d="M12 10v4l1.535-1.605a5 5 0 018 1.5"/><path d="M12 14h4"/><path d="M16 4h2a2 2 0 012 2v1.519"/><path d="M18 18h4l-1.535 1.605a5 5 0 01-8-1.5"/><path d="M22 22v-4"/><rect x="8" y="2" width="8" height="4" rx="1"/>',
    attrs: {},
  },
};

/** 別名 → 本来の名前（略した呼び名。どちらの名前でも、同じアイコンを引ける） */
export const BRAND_ALIASES: Readonly<Record<string, string>> = {
  'brand-node': 'brand-nodejs',
  'brand-js': 'brand-javascript',
  'brand-ts': 'brand-typescript',
};

/** 別名なら本来の名前に直す（本来の名前・知らない名前は、そのまま） */
export const brandCanonical = (name: string): string => BRAND_ALIASES[name] ?? name;

/** 共通の独自アイコンを、別名も含めて、すべて登録簿に定義する */
export function defineBrandIcons(): void {
  for (const [name, def] of Object.entries(BRAND_ICONS)) defineBuiltinIcon(name, def);
  for (const [alias, name] of Object.entries(BRAND_ALIASES)) defineBuiltinIcon(alias, BRAND_ICONS[name]);
}
