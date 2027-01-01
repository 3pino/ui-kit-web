// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import { hideTooltip, installTooltips, setTooltip, TOOLTIP_DELAY_MS } from './tooltip';
import { reactive } from './test-support/reactive.svelte';
import TooltipTestHost from './test-support/TooltipTestHost.svelte';

let cleanups: (() => void)[] = [];
// Where the pointer is: a move counts only when this changes
let x = 0;

beforeEach(() => {
  vi.useFakeTimers();
  installTooltips();
  // A press and a move put the controller back to its resting state
  fire(document.body, 'pointerdown');
  fire(document.body, 'pointermove', { clientX: ++x });
});
afterEach(() => {
  for (const c of cleanups) c();
  cleanups = [];
  fire(document.body, 'pointerover');
  hideTooltip();
  vi.advanceTimersByTime(1000);
  document.body.innerHTML = '';
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function fire(el: EventTarget, type: string, init: Record<string, unknown> = {}): void {
  const { pointerType = 'mouse', relatedTarget = null, ...rest } = init;
  const e = new MouseEvent(type, { bubbles: true, relatedTarget: relatedTarget as EventTarget | null, ...rest });
  Object.defineProperty(e, 'pointerType', { value: pointerType });
  el.dispatchEvent(e);
}
const key = (el: EventTarget, name: string): void => void el.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true }));

const add = (markup: string): HTMLElement => {
  const host = document.body.appendChild(document.createElement('div'));
  host.innerHTML = markup;
  return host.firstElementChild as HTMLElement;
};
const shown = (): HTMLElement | null => document.querySelector('.tooltip');
const text = (): string | null => shown()?.querySelector('.tooltip-content')?.textContent ?? null;
const hover = (el: Element, ms = TOOLTIP_DELAY_MS): void => {
  fire(el, 'pointerover');
  vi.advanceTimersByTime(ms);
};
/** Runs the microtasks (attribute changes, deferred teardown) */
const settle = (): Promise<unknown> => vi.advanceTimersByTimeAsync(0);

describe('opening and closing', () => {
  it('opens after the delay, over the element, and closes on leaving it', () => {
    const b = add('<button data-tooltip="コピー" aria-label="コピー"></button>');
    fire(b, 'pointerover');
    vi.advanceTimersByTime(TOOLTIP_DELAY_MS - 1);
    expect(shown()).toBeNull();
    vi.advanceTimersByTime(1);
    expect(text()).toBe('コピー');
    expect(shown()!.getAttribute('role')).toBe('tooltip');
    expect(shown()!.dataset.side).toBeDefined();
    fire(add('<p>x</p>'), 'pointerover');
    expect(shown()).toBeNull();
  });

  it('opens the next one at once while moving along', () => {
    const a = add('<button data-tooltip="戻る"></button>');
    const b = add('<button data-tooltip="進む"></button>');
    hover(a);
    hover(b, 0);
    expect(text()).toBe('進む');
    // and waits again after a while
    fire(document.body, 'pointerover');
    vi.advanceTimersByTime(1000);
    hover(a, 0);
    expect(shown()).toBeNull();
  });

  it('moving between the children of one element keeps it open', () => {
    const b = add('<button data-tooltip="t"><i></i><u></u></button>');
    hover(b.firstElementChild!);
    const first = shown();
    fire(b.lastElementChild!, 'pointerover');
    expect(shown()).toBe(first);
  });

  it('a press closes it until the pointer leaves', () => {
    const b = add('<button data-tooltip="t"><i></i></button>');
    hover(b);
    fire(b, 'pointerdown');
    expect(shown()).toBeNull();
    hover(b.firstElementChild!);
    expect(shown()).toBeNull();
    fire(document.body, 'pointerover');
    hover(b);
    expect(shown()).not.toBeNull();
  });

  it('Escape closes it', () => {
    const b = add('<button data-tooltip="t"></button>');
    hover(b);
    key(b, 'Escape');
    expect(shown()).toBeNull();
  });

  it('touch does not open it', () => {
    const b = add('<button data-tooltip="t"></button>');
    fire(b, 'pointerover', { pointerType: 'touch' });
    vi.advanceTimersByTime(TOOLTIP_DELAY_MS * 2);
    expect(shown()).toBeNull();
  });

  it('leaving the window closes it', () => {
    const b = add('<button data-tooltip="t"></button>');
    hover(b);
    fire(b, 'pointerout', { relatedTarget: null });
    expect(shown()).toBeNull();
  });

  it('closes when text is typed into the field it is on', () => {
    const field = add('<input data-tooltip="name">');
    hover(field);
    expect(text()).toBe('name');
    field.dispatchEvent(new InputEvent('input', { inputType: 'insertText', bubbles: true }));
    expect(shown()).toBeNull();
  });

  it('stays when a checkbox it is on is switched', () => {
    const box = add('<input type="checkbox" data-tooltip="on">');
    hover(box);
    box.dispatchEvent(new Event('input', { bubbles: true }));
    expect(text()).toBe('on');
  });

  it('does not open on an arrow move inside a grid, and does on Tab', () => {
    const grid = add('<div role="grid"><button data-tooltip="a"></button><button data-tooltip="b"></button></div>');
    const [a, b] = [...grid.querySelectorAll('button')];
    key(document.body, 'Tab');
    a.focus();
    vi.advanceTimersByTime(0);
    expect(text()).toBe('a');
    key(a, 'ArrowRight');
    b.focus();
    vi.advanceTimersByTime(TOOLTIP_DELAY_MS);
    expect(shown()).toBeNull();
  });

  it('opens at once on a keyboard move, not on a focus after a press', () => {
    const b = add('<button data-tooltip="t"></button>');
    b.focus();
    vi.advanceTimersByTime(TOOLTIP_DELAY_MS);
    expect(shown()).toBeNull();
    b.blur();
    key(document.body, 'Tab');
    b.focus();
    vi.advanceTimersByTime(0);
    expect(text()).toBe('t');
    b.blur();
    expect(shown()).toBeNull();
  });

  it('a scroll of what holds the element closes it, and it stays closed until the pointer moves', () => {
    const list = add('<div><button data-tooltip="t"></button></div>');
    const b = list.firstElementChild!;
    hover(b);
    fire(b, 'pointermove', { clientX: x });
    list.dispatchEvent(new Event('scroll'));
    expect(shown()).toBeNull();
    // WebKit sends a move of its own, from the same place
    hover(b);
    fire(b, 'pointermove', { clientX: x });
    vi.advanceTimersByTime(TOOLTIP_DELAY_MS);
    expect(shown()).toBeNull();
    fire(b, 'pointermove', { clientX: ++x });
    vi.advanceTimersByTime(TOOLTIP_DELAY_MS);
    expect(shown()).not.toBeNull();
  });

  it('one opened from the keyboard stays, whatever lands under a resting pointer', () => {
    const a = add('<button data-tooltip="a"></button>');
    const b = add('<button data-tooltip="b"></button>');
    fire(a, 'pointermove', { clientX: x });
    key(document.body, 'Tab');
    b.focus();
    vi.advanceTimersByTime(0);
    fire(a, 'pointerover', { clientX: x });
    fire(a, 'pointermove', { clientX: x });
    vi.advanceTimersByTime(TOOLTIP_DELAY_MS);
    expect(text()).toBe('b');
  });

  it('a scroll somewhere else leaves it open', () => {
    const other = add('<div></div>');
    hover(add('<button data-tooltip="t"></button>'));
    other.dispatchEvent(new Event('scroll'));
    expect(shown()).not.toBeNull();
  });

  it('closes when the element is removed', async () => {
    const b = add('<button data-tooltip="t"></button>');
    hover(b);
    b.remove();
    await settle();
    expect(shown()).toBeNull();
  });

  it('only one controller draws, however often it is installed', () => {
    installTooltips();
    installTooltips(document);
    hover(add('<button data-tooltip="t"></button>'));
    expect(document.querySelectorAll('.tooltip')).toHaveLength(1);
  });
});

describe('title (plugins and libraries)', () => {
  it('is taken off while the pointer is inside, so the native one does not show, and put back', () => {
    const box = add('<div title="親"><button title="子"><i></i></button></div>');
    const b = box.firstElementChild as HTMLElement;
    hover(b.firstElementChild!);
    expect(text()).toBe('子');
    expect(b.hasAttribute('title')).toBe(false);
    expect(box.hasAttribute('title')).toBe(false);
    fire(add('<p>x</p>'), 'pointerover');
    expect(b.title).toBe('子');
    expect(box.title).toBe('親');
  });

  it('an empty one hides the parent\'s, as the native one does', () => {
    const box = add('<div title="親"><span title="">x</span></div>');
    hover(box.firstElementChild!);
    expect(shown()).toBeNull();
  });

  it('one rewritten after a press is taken off on the next move', () => {
    const b = add('<button title="ミュート"></button>');
    hover(b);
    fire(b, 'pointerdown');
    b.title = 'ミュート解除';
    fire(b, 'pointermove');
    expect(b.hasAttribute('title')).toBe(false);
    fire(document.body, 'pointerover');
    expect(b.title).toBe('ミュート解除');
  });

  it('a new one written while open replaces the text', async () => {
    const b = add('<button title="前"></button>');
    hover(b);
    b.title = '後';
    await settle();
    expect(text()).toBe('後');
    expect(b.hasAttribute('title')).toBe(false);
    fire(document.body, 'pointerover');
    expect(b.title).toBe('後');
  });
});

describe('placement', () => {
  const rect = (top: number): DOMRect => ({ top, bottom: top + 20, left: 0, right: 20, width: 20, height: 20, x: 0, y: top, toJSON: () => '' });
  beforeEach(() => {
    vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(400);
    vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(300);
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(100);
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(30);
  });

  const at = (top: number, markup = '<button data-tooltip="t"></button>'): HTMLElement => {
    const b = add(markup);
    b.getBoundingClientRect = () => rect(top);
    hover(b);
    return shown()!;
  };

  it('above by default, kept inside the window, with the arrow on the element', () => {
    const tip = at(100);
    expect(tip.dataset.side).toBe('top');
    expect(tip.style.top).toBe('62px');
    expect(tip.style.left).toBe('6px');
    // The element's centre (10px) is left of where the arrow may go
    expect(tip.style.getPropertyValue('--tooltip-arrow-x')).toBe('12px');
  });

  it('below when there is no room above', () => {
    const tip = at(10);
    expect(tip.dataset.side).toBe('bottom');
    expect(tip.style.top).toBe('38px');
  });

  it('below when asked, and above when that has no room', () => {
    const markup = '<button data-tooltip="t" data-tooltip-pos="bottom"></button>';
    expect(at(100, markup).dataset.side).toBe('bottom');
    fire(document.body, 'pointerover');
    expect(at(270, markup).dataset.side).toBe('top');
  });
});

describe('setTooltip', () => {
  it('reads out like title: the name of an unnamed button, otherwise a description', () => {
    const unnamed = add('<button><svg></svg></button>');
    setTooltip(unnamed, '再試行');
    expect(unnamed.getAttribute('aria-label')).toBe('再試行');
    expect(unnamed.hasAttribute('aria-description')).toBe(false);

    const named = add('<button aria-label="コピー"></button>');
    setTooltip(named, 'コピー');
    expect(named.hasAttribute('aria-description')).toBe(false);

    const time = add('<time>昨日</time>');
    const off = setTooltip(time, '2026年12月31日');
    expect(time.getAttribute('aria-description')).toBe('2026年12月31日');
    expect(time.getAttribute('data-tooltip')).toBe('2026年12月31日');
    off();
    expect(time.attributes).toHaveLength(0);
  });

  it('replaces what was there, and an empty value takes it away', () => {
    const b = add('<button aria-label="x"></button>');
    const first = setTooltip(b, 'a');
    setTooltip(b, 'b');
    expect(b.dataset.tooltip).toBe('b');
    // The older cleanup no longer owns the element
    first();
    expect(b.dataset.tooltip).toBe('b');
    setTooltip(b, '');
    expect(b.hasAttribute('data-tooltip')).toBe(false);
    hover(b);
    expect(shown()).toBeNull();
  });

  it('shows a node, described only while open', async () => {
    const b = add('<button aria-label="貼り付け"></button>');
    const node = document.createElement('ul');
    node.innerHTML = '<li>a.txt</li>';
    const onopen = vi.fn();
    const onclose = vi.fn();
    setTooltip(b, node, { onopen, onclose });
    hover(b);
    expect(shown()!.querySelector('.tooltip-content > ul li')?.textContent).toBe('a.txt');
    expect(shown()!.querySelector('.tooltip-text')).toBeNull();
    expect(b.getAttribute('aria-describedby')).toBe(shown()!.id);
    expect(onopen).toHaveBeenCalledTimes(1);
    fire(document.body, 'pointerover');
    await settle();
    expect(b.hasAttribute('aria-describedby')).toBe(false);
    expect(onclose).toHaveBeenCalledTimes(1);
  });

  it('a function is called on every open, and destroyed on close', async () => {
    const b = add('<button></button>');
    const destroy = vi.fn();
    const content = vi.fn(() => ({ node: document.createTextNode('n'), destroy }));
    setTooltip(b, content);
    hover(b);
    fire(document.body, 'pointerover');
    await settle();
    hover(b);
    expect(content).toHaveBeenCalledTimes(2);
    expect(destroy).toHaveBeenCalledTimes(1);
  });

  it('truncatedOnly opens only when the text is cut off', () => {
    const b = add('<div><span style="overflow-x: hidden">長い名前</span></div>');
    setTooltip(b, '長い名前', { truncatedOnly: true });
    hover(b);
    expect(shown()).toBeNull();
    vi.spyOn(b.firstElementChild!, 'scrollWidth', 'get').mockReturnValue(200);
    vi.spyOn(b.firstElementChild!, 'clientWidth', 'get').mockReturnValue(100);
    fire(document.body, 'pointerover');
    hover(b);
    expect(text()).toBe('長い名前');
  });
});

describe('{@attach tooltip(…)}', () => {
  function render(page: { label: string; count: number; rich: boolean }): [HTMLButtonElement, HTMLSpanElement] {
    const host = document.body.appendChild(document.createElement('div'));
    const app = mount(TooltipTestHost, { target: host, props: { page } });
    cleanups.push(() => void unmount(app));
    flushSync();
    return [host.querySelector('button')!, host.querySelector('span')!];
  }

  it('works on a component that spreads its props, and follows a change while open', async () => {
    const page = reactive({ label: '最大化', count: 1, rich: false });
    const [button] = render(page);
    expect(button.dataset.tooltip).toBe('最大化');
    expect(button.hasAttribute('aria-description')).toBe(false);
    hover(button);
    page.label = '元のサイズに戻す';
    flushSync();
    await settle();
    expect(text()).toBe('元のサイズに戻す');
    expect(button.getAttribute('aria-label')).toBe('元のサイズに戻す');
    expect(button.hasAttribute('aria-description')).toBe(false);
  });

  it('mounts a snippet while open, which follows its state, and unmounts it on close', async () => {
    const page = reactive({ label: 'x', count: 1, rich: true });
    const [, span] = render(page);
    hover(span);
    const tip = shown()!;
    expect(tip.querySelector('.kbd')?.textContent).toBe('Ctrl+C');
    expect(tip.textContent).toContain('1 件');
    page.count = 2;
    flushSync();
    expect(tip.textContent).toContain('2 件');
    page.rich = false;
    flushSync();
    await settle();
    expect(shown()).toBeNull();
  });
});
