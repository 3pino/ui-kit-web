// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRawSnippet, flushSync, mount, tick, unmount, type Component } from 'svelte';
import Modal from './Modal.svelte';
import Select from './Select.svelte';
import { setBackLayer } from './overlay';
import { reactive } from './test-support/reactive.svelte';

let cleanups: (() => void)[] = [];
afterEach(() => {
  for (const c of cleanups) c();
  cleanups = [];
  document.body.innerHTML = '';
  setBackLayer(null);
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const options = [
  { value: 1, label: '月曜日' },
  { value: 2, label: '火曜日', detail: '2 番目' },
  { value: 3, label: '水曜日', disabled: true },
  { value: 4, label: '木曜日' },
];

function render(Comp: Component<any>, props: Record<string, unknown>, target?: HTMLElement): HTMLElement {
  const host = target ?? document.body.appendChild(document.createElement('div'));
  const app = mount(Comp, { target: host, props });
  cleanups.push(() => void unmount(app));
  flushSync();
  return host;
}

/** Mounts with props the test can change later, like a parent's state */
function live<T extends object>(Comp: Component<any>, initial: T, target?: HTMLElement): { host: HTMLElement; props: T } {
  const props = reactive(initial);
  return { host: render(Comp, props as Record<string, unknown>, target), props };
}

const settle = async (): Promise<void> => {
  flushSync();
  await tick();
  await Promise.resolve();
};
const menu = () => document.body.querySelector<HTMLElement>('.picker .menu');
const rows = () => [...document.body.querySelectorAll<HTMLButtonElement>('.picker .menu-item')];
const backdrop = () => document.body.querySelector<HTMLElement>('.picker .menu-backdrop')!;
const key = async (name: string, target: Element = document.activeElement ?? document.body, init: KeyboardEventInit = {}): Promise<void> => {
  target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...init }));
  await settle();
};
const frame = async (): Promise<void> => {
  await new Promise((r) => requestAnimationFrame(r));
  await settle();
  await settle();
};

type Box = { top: number; bottom: number; left: number; right: number };
/** jsdom has no layout: gives the elements matching each selector a rectangle */
function layout(rects: Record<string, () => Box>): void {
  const original = HTMLElement.prototype.getBoundingClientRect;
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    const found = Object.keys(rects).find((selector) => this.matches(selector));
    if (!found) return original.call(this);
    const r = rects[found]();
    return { ...r, x: r.left, y: r.top, width: r.right - r.left, height: r.bottom - r.top, toJSON: () => r } as DOMRect;
  });
}
/** A 400 x 800 screen with a status bar (24px) and a navigation bar (48px); the layer covers the safe area */
function phone(field: () => Box, menuHeight: () => number = () => 200): void {
  vi.stubGlobal('innerHeight', 800);
  vi.stubGlobal('innerWidth', 400);
  layout({
    '.picker': () => ({ top: 24, bottom: 752, left: 0, right: 400 }),
    '.picker-trigger': field,
    '.picker-anchor': () => {
      const s = document.querySelector<HTMLElement>('.picker-anchor')!.style;
      const [top, left, width, height] = [s.top, s.left, s.width, s.height].map(parseFloat);
      return { top, bottom: top + height, left, right: left + width };
    },
    // Where the design-system CSS puts the menu: 2px under the box
    '.menu': () => {
      const at = field().bottom + 2;
      return { top: at, bottom: at + menuHeight(), left: field().left, right: field().left + 200 };
    },
  });
}
const anchorStyle = () => {
  const el = document.querySelector<HTMLElement>('.picker-anchor')!;
  return { top: el.style.top, left: el.style.left, width: el.style.width, height: el.style.height, end: el.classList.contains('picker-anchor-end') };
};

describe('Select (native)', () => {
  it('renders <select class="select"> and reports the typed value', async () => {
    const onchange = vi.fn();
    const host = render(Select, { options, value: 2, label: '週の始まり', class: 'week', id: 'w', picker: false, onchange });
    const select = host.querySelector('select')!;
    expect(select.className).toBe('select week');
    expect(select.id).toBe('w');
    expect(select.getAttribute('aria-label')).toBe('週の始まり');
    expect(select.selectedIndex).toBe(1);
    expect(select.options[2].disabled).toBe(true);
    select.selectedIndex = 3;
    select.dispatchEvent(new Event('change', { bubbles: true }));
    await settle();
    expect(onchange).toHaveBeenCalledExactlyOnceWith(4);
  });

  it("keeps showing the caller's value until the caller changes it", async () => {
    const { host, props } = live(Select, { options, value: 2, label: 'w', picker: false, onchange: vi.fn() });
    const select = host.querySelector('select')!;
    const pick = async (at: number): Promise<void> => {
      select.selectedIndex = at;
      select.dispatchEvent(new Event('change', { bubbles: true }));
      await settle();
    };
    await pick(3);
    expect(props.onchange).toHaveBeenCalledWith(4);
    expect(select.selectedIndex).toBe(1);
    props.onchange = vi.fn((v: number) => (props.value = v));
    await settle();
    await pick(3);
    expect(select.selectedIndex).toBe(3);
    // Saved later (async), after the pick was already rolled back on screen
    props.onchange = vi.fn();
    await settle();
    await pick(0);
    props.value = 1;
    await settle();
    expect(select.selectedIndex).toBe(0);
  });

  it('handles an empty string as a value', async () => {
    const onchange = vi.fn();
    const list = [{ value: '', label: '既定' }, { value: 'a', label: 'A' }];
    const host = render(Select, { options: list, value: 'a', label: 'w', picker: false, onchange });
    const select = host.querySelector('select')!;
    select.selectedIndex = 0;
    select.dispatchEvent(new Event('change', { bubbles: true }));
    expect(onchange).toHaveBeenCalledExactlyOnceWith('');
  });
});

describe('Select (menu)', () => {
  const open = async (extra: Record<string, unknown> = {}, target?: HTMLElement) => {
    const onchange = vi.fn();
    const host = render(Select, { options, value: 2, label: '週の始まり', picker: true, onchange, ...extra }, target);
    const trigger = host.querySelector<HTMLButtonElement>('.picker-trigger')!;
    trigger.focus();
    trigger.click();
    await settle();
    return { host, trigger, onchange };
  };

  it('shows the current value on the closed control', () => {
    const host = render(Select, { options, value: 2, label: '週の始まり', picker: true });
    const trigger = host.querySelector('button')!;
    expect(trigger.textContent?.trim()).toBe('火曜日');
    expect(trigger.getAttribute('aria-label')).toBe('週の始まり: 火曜日');
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(menu()).toBeNull();
  });

  it('opens a menu on body, without a modal or a scrim, with the current value focused and marked', async () => {
    const { trigger } = await open();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(document.body.querySelector(':scope > .picker')).not.toBeNull();
    expect(document.querySelector('.modal, .modal-scrim')).toBeNull();
    // A modal dialog for screen readers, holding the menu and the backdrop button that closes it
    const layer = document.querySelector<HTMLElement>('.picker')!;
    expect([layer.getAttribute('role'), layer.getAttribute('aria-modal'), layer.getAttribute('aria-label')]).toEqual(['dialog', 'true', '週の始まり']);
    expect(layer.querySelector('button.menu-backdrop')?.getAttribute('aria-label')).toBe('閉じる');
    expect(menu()!.getAttribute('role')).toBe('menu');
    expect(menu()!.getAttribute('aria-label')).toBe('週の始まり');
    // Disabled options are not listed
    expect(rows().map((r) => r.querySelector('.picker-label')!.textContent)).toEqual(['月曜日', '火曜日', '木曜日']);
    expect(rows().map((r) => r.getAttribute('role'))).toEqual(['menuitemradio', 'menuitemradio', 'menuitemradio']);
    expect(rows().map((r) => r.getAttribute('aria-checked'))).toEqual(['false', 'true', 'false']);
    expect(document.activeElement).toBe(rows()[1]);
    expect(rows()[1].classList.contains('picker-active')).toBe(true);
    expect(rows()[1].querySelector('.picker-check')?.getAttribute('aria-hidden')).toBe('true');
    expect(document.querySelectorAll('.picker-check')).toHaveLength(1);
    expect(rows()[1].querySelector('.picker-detail')?.textContent).toBe('2 番目');
  });

  it('lays a box over the field for the menu to hang from, aligned to the right edge on the right half', async () => {
    let field = { top: 100, bottom: 136, left: 16, right: 196 };
    phone(() => field);
    await open();
    expect(anchorStyle()).toEqual({ top: '100px', left: '16px', width: '180px', height: '36px', end: false });
    expect(menu()!.style.bottom).toBe('');
    // A rotation or the keyboard moves the field: the menu follows it
    field = { top: 200, bottom: 236, left: 250, right: 384 };
    window.dispatchEvent(new Event('resize'));
    await frame();
    expect(anchorStyle()).toEqual({ top: '200px', left: '250px', width: '134px', height: '36px', end: true });
  });

  it('opens above a field near the bottom of the safe area', async () => {
    phone(() => ({ top: 700, bottom: 736, left: 16, right: 384 }));
    await open();
    expect(menu()!.style.bottom).toBe('100%');
    expect(menu()!.style.maxHeight).toBe('');
  });

  it('keeps a long list on the roomier side, scrolling inside it', async () => {
    phone(() => ({ top: 300, bottom: 336, left: 16, right: 384 }), () => 900);
    await open();
    // Below: 752 - 338 - 8 = 406, above (no design-system CSS here, so the default 6px gap): 300 - 24 - 6 - 8 = 262
    expect(menu()!.style.bottom).toBe('');
    expect(menu()!.style.maxHeight).toBe('406px');
    expect(document.querySelector('.picker-list.scroll')).not.toBeNull();
  });

  it('places the menu again when options are added while it is open', async () => {
    let height = 100;
    phone(() => ({ top: 500, bottom: 536, left: 16, right: 384 }), () => height);
    const { props } = live(Select, { options, value: 2, label: 'w', picker: true, onchange: vi.fn() });
    document.querySelector<HTMLButtonElement>('.picker-trigger')!.click();
    await settle();
    expect(menu()!.style.bottom).toBe('');
    height = 400;
    props.options = [...options, ...[5, 6, 7].map((v) => ({ value: v, label: `${v}` }))];
    await frame();
    expect(menu()!.style.bottom).toBe('100%');
  });

  it('opens above the keyboard when the field is behind it', async () => {
    phone(() => ({ top: 600, bottom: 636, left: 16, right: 384 }));
    vi.stubGlobal('visualViewport', Object.assign(new EventTarget(), { offsetTop: 0, height: 480 }));
    await open();
    expect(anchorStyle()).toMatchObject({ top: '480px', height: '0px' });
    expect(menu()!.style.bottom).toBe('100%');
  });

  it('picks by tap, closes and returns focus', async () => {
    const { trigger, onchange } = await open();
    rows()[2].click();
    await settle();
    expect(onchange).toHaveBeenCalledExactlyOnceWith(4);
    expect(menu()).toBeNull();
    expect(document.querySelector('.picker')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('closes without a change when the current value is picked again', async () => {
    const { onchange } = await open();
    rows()[1].click();
    await settle();
    expect(onchange).not.toHaveBeenCalled();
    expect(menu()).toBeNull();
  });

  it("shows the caller's value: unchanged when the change is rejected, updated when accepted", async () => {
    const { host, props } = live(Select, { options, value: 2, label: 'w', picker: true, onchange: vi.fn() });
    const trigger = host.querySelector('button')!;
    trigger.click();
    await settle();
    rows()[2].click();
    await settle();
    expect(trigger.textContent?.trim()).toBe('火曜日');
    props.value = 4;
    await settle();
    expect(trigger.textContent?.trim()).toBe('木曜日');
  });

  it('closes when it becomes disabled while open', async () => {
    const onchange = vi.fn();
    const { host, props } = live(Select, { options, value: 2, label: 'w', picker: true, disabled: false, onchange });
    host.querySelector('button')!.click();
    await settle();
    props.disabled = true;
    await settle();
    expect(menu()).toBeNull();
    expect(onchange).not.toHaveBeenCalled();
  });

  it('keeps the highlight and focus on the same value when the options change', async () => {
    const { host, props } = live(Select, { options, value: 2, label: 'w', picker: true, onchange: vi.fn() });
    host.querySelector('button')!.click();
    await settle();
    await key('ArrowDown');
    expect(document.activeElement?.textContent).toContain('木曜日');
    props.options = [{ value: 0, label: '日曜日' }, ...options];
    await settle();
    expect(document.activeElement?.textContent).toContain('木曜日');
    // The focused row moves up, then disappears: focus stays inside the list
    props.options = options.slice(3);
    await settle();
    expect(document.activeElement).toBe(rows()[0]);
    props.options = options.slice(0, 2);
    await settle();
    expect(document.activeElement).toBe(rows()[0]);
    await key('Enter');
    expect(props.onchange).toHaveBeenCalledExactlyOnceWith(1);
  });

  it('inside a Modal: lies after it on body, and Escape or a tap outside closes only the list', async () => {
    const outerClose = vi.fn();
    const inner = createRawSnippet(() => ({ render: () => '<div></div>' }));
    render(Modal, { title: '外側', onclose: outerClose, children: inner });
    const modal = document.body.querySelector<HTMLElement>('.modal')!;
    const { trigger } = await open({}, modal.appendChild(document.createElement('div')));
    const picker = document.body.querySelector<HTMLElement>(':scope > .picker')!;
    expect(modal.compareDocumentPosition(picker) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // Escape while the input method is composing only cancels the composition
    await key('Escape', document.activeElement!, { isComposing: true });
    expect(menu()).not.toBeNull();
    expect(outerClose).not.toHaveBeenCalled();
    await key('Escape');
    expect(menu()).toBeNull();
    expect(outerClose).not.toHaveBeenCalled();
    trigger.click();
    await settle();
    backdrop().click();
    await settle();
    expect(menu()).toBeNull();
    expect(outerClose).not.toHaveBeenCalled();
    expect(modal.isConnected).toBe(true);
  });

  it('moves with the arrow keys, wraps, and picks with Enter or Space', async () => {
    const { trigger, onchange } = await open();
    await key('ArrowDown');
    expect(document.activeElement).toBe(rows()[2]);
    expect(rows()[2].classList.contains('picker-active')).toBe(true);
    await key('ArrowDown');
    expect(document.activeElement).toBe(rows()[0]);
    await key('End');
    expect(document.activeElement).toBe(rows()[2]);
    await key('Home');
    await key('Enter');
    expect(onchange).toHaveBeenCalledExactlyOnceWith(1);
    trigger.click();
    await settle();
    await key('ArrowUp');
    await key(' ');
    expect(onchange).toHaveBeenLastCalledWith(1);
    expect(menu()).toBeNull();
  });

  it('closes on Escape, Tab and a tap outside without changing the value, keeping the keys from the app', async () => {
    const outer = vi.fn();
    window.addEventListener('keydown', outer);
    cleanups.push(() => window.removeEventListener('keydown', outer));
    const { trigger, onchange } = await open();
    await key('ArrowDown');
    await key('Escape');
    expect(menu()).toBeNull();
    trigger.click();
    await settle();
    await key('Tab');
    expect(menu()).toBeNull();
    expect(document.activeElement).toBe(trigger);
    expect(outer).not.toHaveBeenCalled();
    trigger.click();
    await settle();
    backdrop().click();
    await settle();
    expect(menu()).toBeNull();
    expect(onchange).not.toHaveBeenCalled();
  });

  it('closes on a long press outside the list, without passing it on to what is underneath', async () => {
    const under = document.body.appendChild(document.createElement('button'));
    const passed = vi.fn();
    under.addEventListener('contextmenu', passed);
    const original = document.elementFromPoint;
    document.elementFromPoint = () => under;
    cleanups.push(() => (document.elementFromPoint = original));
    const { onchange } = await open();
    const press = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    backdrop().dispatchEvent(press);
    await new Promise((r) => setTimeout(r, 0));
    expect(menu()).toBeNull();
    expect(press.defaultPrevented).toBe(true);
    expect(passed).not.toHaveBeenCalled();
    expect(onchange).not.toHaveBeenCalled();
  });

  it('closes instead of moving when its field has been hidden', async () => {
    const { trigger } = await open();
    // jsdom has no checkVisibility; a browser returns false under display: none
    trigger.checkVisibility = () => false;
    window.dispatchEvent(new Event('resize'));
    await frame();
    expect(menu()).toBeNull();
  });

  it('closes on back through the registered layer and removes it', async () => {
    let back: (() => void) | undefined;
    const remove = vi.fn();
    setBackLayer((close) => {
      back = close;
      return remove;
    });
    await open();
    back!();
    await settle();
    expect(menu()).toBeNull();
    expect(remove).toHaveBeenCalledTimes(1);
  });

  it('does not reopen or bubble when it sits inside a <label>', async () => {
    const label = document.body.appendChild(document.createElement('label'));
    const clicked = vi.fn();
    label.addEventListener('click', clicked);
    const { onchange } = await open({}, label);
    clicked.mockClear();
    rows()[0].click();
    await settle();
    expect(onchange).toHaveBeenCalledWith(1);
    expect(clicked).not.toHaveBeenCalled();
    expect(menu()).toBeNull();
  });

  it('filters with the search field', async () => {
    const { trigger, onchange } = await open({ search: true });
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
    expect(menu()!.getAttribute('role')).toBe('group');
    expect(document.querySelector('.picker-list')!.getAttribute('role')).toBe('menu');
    const input = menu()!.querySelector('input')!;
    expect(document.activeElement).toBe(input);
    input.value = '木';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await settle();
    expect(rows()).toHaveLength(1);
    await key('Enter', input);
    expect(onchange).toHaveBeenCalledExactlyOnceWith(4);
  });

  it('shows that nothing matches the search', async () => {
    await open({ search: true });
    const input = menu()!.querySelector('input')!;
    input.value = '金';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await settle();
    expect(rows()).toHaveLength(0);
    expect(menu()!.querySelector('.picker-empty')?.textContent).toBe('見つかりません');
  });

  it('highlights the first match of a new search word, not the old position', async () => {
    // The current value is the second option; both of the matches below contain the same word
    const list = ['x1', 'x2', 'y1', 'y2'].map((v) => ({ value: v, label: v }));
    const { onchange } = await open({ search: true, options: list, value: 'x2' });
    const input = menu()!.querySelector('input')!;
    input.value = 'y';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await settle();
    expect(rows()[0].classList.contains('picker-active')).toBe(true);
    await key('ArrowDown', input);
    expect(rows()[1].classList.contains('picker-active')).toBe(true);
    await key('ArrowUp', input);
    await key('Enter', input);
    expect(onchange).toHaveBeenCalledExactlyOnceWith('y1');
  });

  it.each([false, true])('Tab closes without picking (search: %s)', async (search) => {
    const { onchange } = await open({ search });
    await key('ArrowDown');
    await key('Tab');
    expect(menu()).toBeNull();
    expect(onchange).not.toHaveBeenCalled();
  });
});
