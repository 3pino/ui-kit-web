// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { BRAND_ALIASES, BRAND_ICONS, brandCanonical, defineBrandIcons } from './brandIcons';
import { lookupIcon, registerIcon } from './icons.svelte';

describe('共通の独自アイコン', () => {
  it('defineBrandIcons で、どのロゴも名前で引ける。登録簿では上書きできない', () => {
    defineBrandIcons();
    defineBrandIcons(); // 何度呼んでもよい
    for (const [name, def] of Object.entries(BRAND_ICONS)) expect(lookupIcon(name), name).toEqual(def);
    expect(Object.keys(BRAND_ICONS)).toEqual(expect.arrayContaining(['disnans-logo', 'fixplor-logo', 'kakiume-logo', 'kakiume-logo-hiragana', 'kakiume-logo-direct', 'pinohub-logo', 'offsave-logo', 'widfull-logo', 'brand-docker', 'brand-git', 'brand-github', 'brand-markdown', 'brand-playwright', 'brand-python', 'brand-rust', 'brand-nodejs', 'brand-html5', 'brand-css3', 'brand-javascript', 'brand-typescript', 'brand-react', 'brand-vue', 'brand-kotlin', 'brand-svelte', 'brand-swift', 'brand-android', 'brand-gradle', 'brand-tauri', 'brand-npm', 'brand-pnpm', 'brand-vite', 'brand-tailwind', 'brand-toml', 'brand-c', 'brand-cpp', 'brand-csharp', 'brand-go', 'brand-lua', 'brand-powershell', 'brand-apple', 'brand-windows', 'brand-vim', 'brand-claude', 'brand-eslint', 'brand-prettier', 'brand-vitest', 'brand-bun', 'brand-deno', 'brand-sass', 'brand-yaml', 'brand-vscode', 'brand-visual-studio', 'brand-cloudflare', 'brand-linux', 'brand-archlinux', 'brand-hyprland', 'brand-blender', 'brand-zig', 'brand-nix', 'brand-wasm', 'brand-jupyter', 'brand-adobe', 'brand-photoshop', 'brand-illustrator', 'brand-figma', 'brand-obsidian', 'brand-php', 'brand-dart', 'brand-astro', 'brand-angular', 'brand-nextjs', 'brand-nuxt', 'brand-graphql', 'brand-prisma', 'brand-terraform', 'brand-vercel', 'brand-gitlab', 'brand-kubernetes', 'brand-cmake', 'brand-scala', 'brand-haskell', 'brand-elixir', 'brand-r', 'brand-julia', 'brand-latex', 'brand-godot', 'brand-kicad', 'brand-qt', 'brand-firefox', 'brand-tmux', 'brand-webpack', 'brand-storybook', 'brand-arduino', 'brand-bazel', 'brand-erlang', 'brand-clojure', 'brand-perl', 'brand-ocaml', 'brand-fsharp', 'brand-typst', 'brand-elm', 'brand-nim', 'brand-coffeescript', 'brand-solidity', 'brand-freecad', 'brand-krita', 'brand-kde', 'brand-dropbox', 'brand-gtk', 'brand-vagrant', 'brand-java', 'brand-ruby', 'brand-bash', 'brand-pdf', 'file-pdf', 'brand-word', 'brand-excel', 'brand-powerpoint', 'brand-unity', 'folder-arrow-up', 'folder-text', 'folder-database', 'folder-play', 'folder-package', 'folder-braces', 'folder-zap', 'folder-terminal', 'folder-plug', 'folder-type', 'folder-cloud', 'folder-shield', 'folder-ai', 'folder-arrow-down', 'folder-share', 'folder-link', 'folder-house', 'folder-smartphone', 'folder-video-camera', 'folder-audio', 'folder-alert', 'folder-badge', 'folder-function', 'folder-map-pin', 'folder-percent', 'folder-arrows-left-right', 'folder-scissors', 'folder-ban', 'folder-image', 'folder-mouse-pointer', 'folder-sliders', 'folder-bug', 'folder-api', 'folder-event', 'folder-messages', 'folder-app', 'file-h', 'folder-hook', 'folder-benchmark', 'folder-theme', 'folder-attachment', 'folder-paperclip', 'clipboard-sync']));
    expect(() => registerIcon('fixplor-logo', '<path d="M1 1"/>')).toThrow();
  });

  it('別名（brand-node・brand-js・brand-ts）でも、同じアイコンを引ける。別名の行き先は実在する', () => {
    defineBrandIcons();
    for (const [alias, name] of Object.entries(BRAND_ALIASES)) {
      expect(BRAND_ICONS[name], alias).toBeDefined();
      expect(BRAND_ICONS[alias], alias).toBeUndefined(); // 別名は、本来の一覧には入れない
      expect(lookupIcon(alias), alias).toEqual(BRAND_ICONS[name]);
      expect(brandCanonical(alias)).toBe(name);
    }
    expect(brandCanonical('brand-js')).toBe('brand-javascript');
    expect(brandCanonical('folder-images')).toBe('folder-image');
    expect(brandCanonical('brand-rust')).toBe('brand-rust');
    expect(brandCanonical('nope')).toBe('nope');
  });

  it('Lucide と並べて揃うように、色は currentColor のまま（色を固定する属性を持たない）', () => {
    for (const [name, def] of Object.entries(BRAND_ICONS)) {
      expect(def.body, name).not.toMatch(/(?:stroke|fill)=/);
      expect(def.attrs, name).toEqual({});
    }
  });
});
