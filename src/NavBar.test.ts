// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import NavBar, { type NavBarItem } from './NavBar.svelte';
import { reactive } from './test-support/reactive.svelte';

// 選んでいる項目は、どの項目でも同じ規則で 1 つだけ（共有フォルダも、チャット・設定と同じ）
let instance: ReturnType<typeof mount> | undefined;
let target: HTMLElement | undefined;
afterEach(async () => {
  if (instance) await unmount(instance);
  target?.remove();
  instance = undefined;
  target = undefined;
});

const items: NavBarItem[] = [
  { id: 'app:open-chat', label: 'Chat', icon: 'disnans-logo' },
  { id: 'app:open-settings', label: 'Settings', icon: 'settings' },
  { id: 'app:open-files', label: '共有フォルダを開く', icon: 'folder-open' },
  { id: 'plugin:voice', label: '音声', icon: 'mic' },
];

function render(selected: string | undefined): HTMLElement {
  target = document.createElement('div');
  document.body.appendChild(target);
  instance = mount(NavBar, { target, props: { items, selected, onselect: () => {} } });
  flushSync();
  return target;
}

describe('ナビバーの選んでいる項目（ui/NavBar）', () => {
  it.each(items.map((i) => [i.id]))('%s を選ぶと、その項目だけが選ばれた表示になる', (id) => {
    const el = render(id);
    const selected = [...el.querySelectorAll('.nav-bar-item-selected')];
    expect(selected).toHaveLength(1);
    expect(selected[0].textContent).toContain(items.find((i) => i.id === id)!.label);
    const current = el.querySelectorAll('[aria-current="page"]');
    expect(current).toHaveLength(1);
    expect(current[0]).toBe(selected[0]);
  });

  it('選ばれていない項目には、選んだ表示も aria-current も付かない（共有フォルダも同じ）', () => {
    const el = render('app:open-files');
    const files = [...el.querySelectorAll('.nav-bar-item')].find((b) => b.textContent?.includes('共有フォルダ'));
    expect(files?.classList.contains('nav-bar-item-selected')).toBe(true);
    const chat = [...el.querySelectorAll('.nav-bar-item')].find((b) => b.textContent?.includes('Chat'));
    expect(chat?.classList.contains('nav-bar-item-selected')).toBe(false);
    expect(chat?.getAttribute('aria-current')).toBeNull();
  });
});

// The sliding background (navIndicator.ts). jsdom has no layout: the bar is a row of 75px wide items
describe('選択の背景（nav-bar-indicator）', () => {
  let shown = true;
  let height = 50;
  let resize: (() => void) | undefined;
  /** Each place the indicator was put, and whether the move slides (the transition class is on) */
  let moves: [string, 'slide' | 'jump'][] = [];

  beforeEach(() => {
    shown = true;
    height = 50;
    moves = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          resize = callback;
        }
        observe() {}
        disconnect() {}
      },
    );
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      if (!this.classList.contains('nav-bar-item')) return { left: 0, top: 0, width: 300, height: 58 } as DOMRect;
      const i = [...this.parentElement!.querySelectorAll('.nav-bar-item')].indexOf(this);
      return { left: 4 + i * 75, top: 4, width: shown ? 72 : 0, height: shown ? height : 0 } as DOMRect;
    });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  function show(selected: string | undefined) {
    const props = reactive<{ items: NavBarItem[]; selected: string | undefined }>({ items, selected });
    target = document.createElement('div');
    document.body.appendChild(target);
    // Recorded from before the first placement: the element is found when its style is first written
    const write = CSSStyleDeclaration.prototype.setProperty;
    const style = vi.spyOn(CSSStyleDeclaration.prototype, 'setProperty').mockImplementation(function (this: CSSStyleDeclaration, name, value, priority) {
      write.call(this, name, value, priority);
      const el = target?.querySelector('.nav-bar-indicator');
      if (name === 'transform' && el) moves.push([String(value), el.classList.contains('nav-bar-indicator-ready') ? 'slide' : 'jump']);
    });
    instance = mount(NavBar, { target, props });
    flushSync();
    const indicator = target.querySelector<HTMLElement>('.nav-bar-indicator')!;
    const set = (next: Partial<typeof props>) => {
      Object.assign(props, next);
      flushSync();
    };
    return { indicator, set, style };
  }
  const at = (i: number) => `translate(${4 + i * 75}px, 4px)`;
  const on = (el: HTMLElement) => el.classList.contains('nav-bar-indicator-on');

  it('ナビの最初の要素。読み上げない。最初の表示は滑らせず、選択中の項目に重ねる', () => {
    const { indicator } = show('app:open-settings');
    expect(indicator.parentElement?.firstElementChild).toBe(indicator);
    expect(indicator.getAttribute('aria-hidden')).toBe('true');
    expect(indicator.style.position).toBe('absolute');
    expect(on(indicator)).toBe(true);
    expect(indicator.style.getPropertyValue('--nav-indicator-w')).toBe('72px');
    expect(indicator.style.getPropertyValue('--nav-indicator-h')).toBe('50px');
    expect(moves).toEqual([[at(1), 'jump']]);
  });

  it('押した項目へ滑る（離れた項目も、続けて押しても）', () => {
    const { set } = show('app:open-chat');
    set({ selected: 'plugin:voice' });
    set({ selected: 'app:open-settings' });
    expect(moves).toEqual([
      [at(0), 'jump'],
      [at(3), 'slide'],
      [at(1), 'slide'],
    ]);
  });

  it('項目の増減では滑らせない。位置が変わらなければ何もしない（バッジの更新など）', () => {
    const { set } = show('app:open-files');
    set({ items: items.map((i) => ({ ...i, badge: 1 })) });
    expect(moves).toEqual([[at(2), 'jump']]);
    set({ items: items.slice(1) });
    expect(moves).toEqual([
      [at(2), 'jump'],
      [at(1), 'jump'],
    ]);
    // The selected item was removed, and another one is selected in the same change
    set({ items: items.slice(2), selected: 'plugin:voice' });
    expect(moves.at(-1)).toEqual([at(1), 'jump']);
  });

  it('選択なしでは出さず、選択されたら滑らせずに出す', () => {
    const { indicator, set } = show(undefined);
    expect(on(indicator)).toBe(false);
    set({ selected: 'app:open-chat' });
    set({ selected: 'other' });
    expect(on(indicator)).toBe(false);
    set({ selected: 'app:open-settings' });
    expect(moves).toEqual([
      [at(0), 'jump'],
      [at(1), 'jump'],
    ]);
  });

  it('非表示のあいだは出さず、戻ったときは滑らせない', () => {
    const { indicator, set } = show('app:open-chat');
    shown = false;
    resize!();
    expect(on(indicator)).toBe(false);
    set({ selected: 'app:open-files' });
    shown = true;
    resize!();
    expect(on(indicator)).toBe(true);
    expect(moves).toEqual([
      [at(0), 'jump'],
      [at(2), 'jump'],
    ]);
  });

  it('大きさが変わったら滑らせずに置き直し、変わらなければ動いている途中の背景をそのままにする', () => {
    const { indicator, set } = show('app:open-chat');
    set({ selected: 'app:open-files' });
    resize!();
    expect(moves).toHaveLength(2);
    height = 64;
    resize!();
    expect(moves.at(-1)).toEqual([at(2), 'jump']);
    expect(indicator.style.getPropertyValue('--nav-indicator-h')).toBe('64px');
  });

  it('ResizeObserver が無い環境でも描ける', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    const { indicator } = show('app:open-chat');
    expect(on(indicator)).toBe(true);
  });
});
