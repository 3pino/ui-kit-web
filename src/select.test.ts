// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRawSnippet, flushSync, mount, tick, unmount, type Component } from 'svelte';
import Picker from './Picker.svelte';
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
const dialog = () => document.body.querySelector<HTMLElement>('.picker [role="dialog"]');
const rows = () => [...document.body.querySelectorAll<HTMLButtonElement>('.picker .suggest-list-item')];
const key = async (name: string, target: Element = document.activeElement ?? document.body): Promise<void> => {
  target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
  await settle();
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

describe('Select (picker)', () => {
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
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(dialog()).toBeNull();
  });

  it('opens on body with the current value focused and marked, without disabled options', async () => {
    await open();
    expect(document.body.querySelector(':scope > .picker')).not.toBeNull();
    expect(dialog()!.getAttribute('aria-label')).toBe('週の始まり');
    expect(rows().map((r) => r.querySelector('.picker-label')!.textContent)).toEqual(['月曜日', '火曜日', '木曜日']);
    expect(document.activeElement).toBe(rows()[1]);
    expect(rows()[1].querySelector('.picker-check')?.getAttribute('aria-label')).toBe('選択中');
    expect(rows()[1].querySelector('.picker-detail')?.textContent).toBe('2 番目');
  });

  it('picks by tap, closes and returns focus', async () => {
    const { trigger, onchange } = await open();
    rows()[2].click();
    await settle();
    expect(onchange).toHaveBeenCalledExactlyOnceWith(4);
    expect(dialog()).toBeNull();
    expect(document.activeElement).toBe(trigger);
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
    expect(dialog()).toBeNull();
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
    await key('Escape');
    expect(dialog()).toBeNull();
    expect(outerClose).not.toHaveBeenCalled();
    trigger.click();
    await settle();
    document.body.querySelector<HTMLElement>('.picker .modal-scrim')!.click();
    await settle();
    expect(dialog()).toBeNull();
    expect(outerClose).not.toHaveBeenCalled();
  });

  it('moves with the arrow keys, wraps, and picks with Enter', async () => {
    const { onchange } = await open();
    await key('ArrowDown');
    expect(document.activeElement).toBe(rows()[2]);
    await key('ArrowDown');
    expect(document.activeElement).toBe(rows()[0]);
    await key('End');
    await key('Home');
    await key('Enter');
    expect(onchange).toHaveBeenCalledExactlyOnceWith(1);
  });

  it('closes on Escape, Tab and a tap outside without changing the value, keeping Escape from the app', async () => {
    const outer = vi.fn();
    window.addEventListener('keydown', outer);
    cleanups.push(() => window.removeEventListener('keydown', outer));
    const { trigger, onchange } = await open();
    await key('Escape');
    expect(dialog()).toBeNull();
    expect(outer).not.toHaveBeenCalled();
    trigger.click();
    await settle();
    await key('Tab');
    expect(dialog()).toBeNull();
    trigger.click();
    await settle();
    document.body.querySelector<HTMLElement>('.picker .modal-scrim')!.click();
    await settle();
    expect(dialog()).toBeNull();
    expect(onchange).not.toHaveBeenCalled();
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
    expect(dialog()).toBeNull();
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
    expect(dialog()).toBeNull();
  });

  it('filters with the search field', async () => {
    const { onchange } = await open({ search: true });
    const input = dialog()!.querySelector('input')!;
    expect(document.activeElement).toBe(input);
    input.value = '木';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await settle();
    expect(rows()).toHaveLength(1);
    await key('Enter', input);
    expect(onchange).toHaveBeenCalledExactlyOnceWith(4);
  });

  it('highlights the first match of a new search word, not the old position', async () => {
    // The current value is the second option; both of the matches below contain the same word
    const list = ['x1', 'x2', 'y1', 'y2'].map((v) => ({ value: v, label: v }));
    const { onchange } = await open({ search: true, options: list, value: 'x2' });
    const input = dialog()!.querySelector('input')!;
    input.value = 'y';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await settle();
    await key('Enter', input);
    expect(onchange).toHaveBeenCalledExactlyOnceWith('y1');
  });

  it.each([false, true])('Tab closes without picking (search: %s)', async (search) => {
    const { onchange } = await open({ search });
    await key('ArrowDown');
    await key('Tab');
    expect(dialog()).toBeNull();
    expect(onchange).not.toHaveBeenCalled();
  });
});

describe('Picker', () => {
  const props = () => ({
    title: 'ジャンプ',
    items: ['a', 'b'],
    key: (s: string) => s,
    item: createRawSnippet((s: () => string) => ({ render: () => `<span>${s()}</span>` })),
    onpick: vi.fn(),
    onclose: vi.fn(),
    search: true,
  });

  it('lets the caller handle keys first (Tab toggle, hotkeys)', async () => {
    const p = props();
    const onkeydown = vi.fn((e: KeyboardEvent) => e.key === 'Tab');
    render(Picker, { ...p, onkeydown });
    await settle();
    const input = dialog()!.querySelector('input')!;
    await key('Tab', input);
    expect(p.onpick).not.toHaveBeenCalled();
    await key('ArrowDown', input);
    await key('Enter', input);
    expect(p.onpick).toHaveBeenCalledExactlyOnceWith('b');
  });

  it('shows the empty text, or nothing while the caller is still searching', () => {
    render(Picker, { ...props(), items: [] });
    expect(dialog()!.querySelector('.picker-empty')?.textContent).toBe('見つかりません');
    for (const c of cleanups.splice(0)) c();
    render(Picker, { ...props(), items: [], empty: null });
    expect(dialog()!.querySelector('.picker-empty')).toBeNull();
  });
});
