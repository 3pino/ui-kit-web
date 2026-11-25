// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { menuPlacement } from './menuPlacement';

// jsdom にはレイアウトが無いので、位置と大きさを決め打ちで返す
const rect = (top: number, height: number, left = 100, width = 100): DOMRect =>
  ({ top, bottom: top + height, left, right: left + width, width, height, x: left, y: top, toJSON: () => ({}) }) as DOMRect;

let parent: HTMLElement;
let menu: HTMLElement;
const place = (anchorTop: number, menuTop: number, height: number): ReturnType<typeof menuPlacement> => {
  vi.spyOn(parent, 'getBoundingClientRect').mockReturnValue(rect(anchorTop, 32));
  vi.spyOn(menu, 'getBoundingClientRect').mockReturnValue(rect(menuTop, height));
  return menuPlacement(menu);
};

beforeEach(() => {
  parent = document.createElement('span');
  menu = document.createElement('div');
  parent.append(menu);
  document.body.append(parent);
  vi.stubGlobal('innerHeight', 700);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  parent.remove();
});

describe('メニューの置き場所（上下）', () => {
  it('下に入るなら、下に出す', () => {
    expect(place(10, 48, 300)).toMatchObject({ up: false, maxHeight: null });
  });
  it('下に入りきらず、上のほうが広ければ、上に出す', () => {
    expect(place(600, 638, 400)).toMatchObject({ up: true, maxHeight: null });
  });
  it('ボタンが画面の上のほうにあって、下に入りきらないときは、上へ出さず下に出す（入りきらない分は、中でスクロール）', () => {
    const p = place(10, 48, 900);
    expect(p.up).toBe(false);
    expect(p.maxHeight).toBe(700 - 48 - 8);
  });
  it('上のほうが広くても、上にも入りきらないなら、上に出して高さを抑える', () => {
    const p = place(500, 538, 800);
    expect(p.up).toBe(true);
    expect(p.maxHeight).toBe(500 - 6 - 8);
  });
});
