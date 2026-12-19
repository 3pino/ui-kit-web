// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRawSnippet, flushSync, mount, unmount } from 'svelte';
import Keyboard from '@lucide/svelte/icons/keyboard';
import SettingRow from './SettingRow.svelte';

let instance: ReturnType<typeof mount> | undefined;
let target: HTMLElement | undefined;
afterEach(async () => {
  if (instance) await unmount(instance);
  target?.remove();
  instance = undefined;
  target = undefined;
});

function render(props: { description?: string; control?: boolean; icon?: typeof Keyboard; onclick?: () => void } = {}) {
  target = document.createElement('div');
  document.body.appendChild(target);
  instance = mount(SettingRow, {
    target,
    props: {
      name: '項目',
      description: props.description,
      icon: props.icon,
      onclick: props.onclick,
      ...(props.control === false ? {} : { control: createRawSnippet(() => ({ render: () => '<span>操作</span>' })) }),
    },
  });
  flushSync();
  return target.querySelector<HTMLElement>('.setting-row')!;
}

// Disnans's plugin ui.setting relies on this exact DOM shape; wrapping is handled by CSS.
describe('SettingRow DOM contract', () => {
  it('places name and description inside info, followed by control', () => {
    const row = render({ description: '補足' });
    expect([...row.children].map((el) => el.className)).toEqual(['setting-row-info', 'setting-row-control']);
    expect(row.querySelector('.setting-row-info > .setting-row-name')?.textContent).toBe('項目');
    expect(row.querySelector('.setting-row-info > .setting-row-description')?.textContent).toBe('補足');
    expect(row.querySelector('.setting-row-chevron')).toBeNull();
  });

  it('omits description element when description is undefined', () => {
    expect(render().querySelector('.setting-row-description')).toBeNull();
  });

  it('omits control container when neither control nor onclick is given', () => {
    expect(render({ control: false }).querySelector('.setting-row-control')).toBeNull();
  });

  it('orders clickable rows left-to-right: optional icon, label info, optional control slot, and chevron-right', () => {
    const plain = render({ control: false, onclick: () => {} });
    expect(plain.tagName).toBe('BUTTON');
    expect(plain.querySelector('.setting-row-icon')).toBeNull();
    expect([...plain.children].map((el) => el.className)).toEqual(['setting-row-info', 'setting-row-control']);
    const chevron = plain.querySelector('.setting-row-control > svg.setting-row-chevron');
    expect(chevron).not.toBeNull();
    expect(chevron?.getAttribute('aria-hidden')).toBe('true');

    target?.remove();
    void unmount(instance!);

    const withIconAndPill = render({ icon: Keyboard, control: true, onclick: () => {} });
    expect(withIconAndPill.firstElementChild?.classList.contains('setting-row-icon')).toBe(true);
    const controlKids = [...withIconAndPill.querySelector('.setting-row-control')!.children];
    expect(controlKids[0].classList.contains('setting-row-control-slot')).toBe(true);
    expect(controlKids[1].classList.contains('setting-row-chevron')).toBe(true);
  });
});

// Editing mode: hide controls in place to preserve row height and overlay the remove button on top.
describe('SettingRow editing mode', () => {
  function renderDeleting(props: { deleting: boolean; ondelete?: () => void; onclick?: () => void }) {
    target = document.createElement('div');
    document.body.appendChild(target);
    instance = mount(SettingRow, {
      target,
      props: {
        name: '項目',
        deleteLabel: '項目を外す',
        control: createRawSnippet(() => ({ render: () => '<span class="ctl">操作</span>' })),
        ...props,
      },
    });
    flushSync();
    return target.querySelector<HTMLElement>('.setting-row')!;
  }

  it('shows control normally when not in editing mode', () => {
    const row = renderDeleting({ deleting: false, ondelete: () => {} });
    expect(row.querySelector('.ctl')).not.toBeNull();
    expect(row.querySelector('.setting-row-control-hidden')).toBeNull();
    expect(row.querySelector('.setting-row-delete')).toBeNull();
  });

  it('hides control and chevron in place during editing mode and invokes ondelete when remove is clicked', () => {
    let called = 0;
    const row = renderDeleting({ deleting: true, ondelete: () => called++, onclick: () => {} });
    expect(row.querySelector('.ctl')).not.toBeNull();
    expect(row.querySelector('.setting-row-control-hidden .ctl')).not.toBeNull();
    expect(row.querySelector('.setting-row-chevron.setting-row-control-hidden')).not.toBeNull();
    const btn = row.querySelector<HTMLButtonElement>('.setting-row-control .setting-row-delete');
    expect(btn?.getAttribute('aria-label')).toBe('項目を外す');
    btn!.click();
    expect(called).toBe(1);
  });

  it('hides control without rendering remove button when ondelete is omitted', () => {
    const row = renderDeleting({ deleting: true });
    expect(row.querySelector('.setting-row-control-hidden .ctl')).not.toBeNull();
    expect(row.querySelector('.setting-row-delete')).toBeNull();
  });
});

describe('SettingRow clickable focus handling', () => {
  function renderButton(onclick: () => void) {
    target = document.createElement('div');
    document.body.appendChild(target);
    instance = mount(SettingRow, { target, props: { name: '入力欄のキー', onclick } });
    flushSync();
    return target.querySelector<HTMLButtonElement>('button.setting-row-button')!;
  }
  it('blurs after pointer activation so returning from a subpage does not leave focus highlight', () => {
    const onclick = vi.fn();
    const b = renderButton(onclick);
    b.focus();
    expect(document.activeElement).toBe(b);
    b.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    expect(onclick).toHaveBeenCalledOnce();
    expect(document.activeElement).not.toBe(b);
  });
  it('preserves focus on keyboard activation (detail 0)', () => {
    const onclick = vi.fn();
    const b = renderButton(onclick);
    b.focus();
    b.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 }));
    expect(onclick).toHaveBeenCalledOnce();
    expect(document.activeElement).toBe(b);
  });
});
