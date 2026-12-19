// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  captureSlideSnapshot,
  dirSlideDirection,
  pageSlideTargets,
  runSlideTransition,
  stepSlideDirection,
} from './slide';

describe('slide transition helpers', () => {
  afterEach(() => {
    document.documentElement.style.removeProperty('overflow-y');
    document.body.replaceChildren();
  });
  it('computes hierarchical and step slide directions', () => {
    expect(dirSlideDirection('C:', 'C:/Users/me/Desktop')).toBe(1);
    expect(dirSlideDirection('C:/Users/me/Desktop', 'C:')).toBe(-1);
    expect(dirSlideDirection('D:', 'C:/Users/me/Desktop')).toBe(0);
    expect(dirSlideDirection('a', 'a')).toBe(0);

    expect(stepSlideDirection(0, 2)).toBe(1);
    expect(stepSlideDirection(3, 1)).toBe(-1);
    expect(stepSlideDirection(1, 1)).toBe(0);
    expect(stepSlideDirection(-1, 2)).toBe(0);
  });

  it('selects page body targets while excluding top-bar headers and active slide overlays', () => {
    const host = document.createElement('main');
    host.innerHTML = `
      <section class="page">
        <header class="top-bar panel-bar"><h1>Title</h1></header>
        <div class="scroll page-body"><div class="page-inner"><p>Body</p></div></div>
      </section>
    `;
    const targets = pageSlideTargets(host);
    expect(targets).toHaveLength(1);
    expect(targets[0].className).toBe('page-inner');

    const tableHost = document.createElement('main');
    tableHost.innerHTML = `
      <div class="page">
        <header class="top-bar panel-bar"><h1>Table</h1></header>
        <div class="page-head">Filter</div>
        <div class="page-body">Rows</div>
      </div>
    `;
    expect(pageSlideTargets(tableHost).map((el) => el.className)).toEqual(['page-head', 'page-body']);
  });

  it('slides both layers when vertical viewport overflow is already clipped', () => {
    document.documentElement.style.overflowY = 'hidden';
    const host = document.createElement('div');
    const target = document.createElement('div');
    target.innerHTML = '<input id="dup" value="init" />';
    target.querySelector('input')!.value = 'typed';
    host.appendChild(target);
    document.body.appendChild(host);

    const makeAnim = () => ({ onfinish: null as (() => void) | null, oncancel: null as (() => void) | null, cancel: vi.fn() });
    const hostAnimate = vi.fn(makeAnim);
    const targetAnimate = vi.fn(makeAnim);
    const ghostAnimate = vi.fn(makeAnim);
    (host as unknown as { animate: unknown }).animate = hostAnimate;
    (target as unknown as { animate: unknown }).animate = targetAnimate;

    const snap = captureSlideSnapshot(host, target)!;
    expect(snap).not.toBeNull();
    expect(snap.ghost.querySelector('#dup')).toBeNull();
    expect(snap.ghost.querySelector('input')?.value).toBe('typed');
    (snap.ghost as unknown as { animate: unknown }).animate = ghostAnimate;

    runSlideTransition(host, target, snap, -1, 'y');

    expect(hostAnimate).not.toHaveBeenCalled();
    expect(ghostAnimate).toHaveBeenCalledWith(
      [
        { transform: 'translateY(0)', opacity: 1 },
        { transform: 'translateY(24px)', opacity: 0 },
      ],
      { duration: 180, easing: 'ease-out', fill: 'forwards' },
    );
    expect(targetAnimate).toHaveBeenCalledWith(
      [
        { transform: 'translateY(-24px)', opacity: 0.45 },
        { transform: 'translateY(0)', opacity: 1 },
      ],
      { duration: 180, easing: 'ease-out' },
    );

    const overlay = host.querySelector<HTMLElement>('[data-slide-overlay]');
    expect(overlay).not.toBeNull();
    expect(host.style.position).toBe('relative');

    ghostAnimate.mock.results[0].value.onfinish?.();
    expect(host.querySelector('[data-slide-overlay]')).not.toBeNull();
    targetAnimate.mock.results[0].value.onfinish?.();
    expect(host.querySelector('[data-slide-overlay]')).toBeNull();
    expect(host.style.position).toBe('');
    host.remove();
  });

  it('leaves host scrollbars under browser control, including on the other axis', () => {
    const host = document.createElement('div');
    const target = document.createElement('ul');
    host.appendChild(target);
    document.body.appendChild(host);

    host.style.overflowX = 'auto';
    host.style.overflowY = 'scroll';

    const makeAnim = () => ({ onfinish: null as (() => void) | null, oncancel: null as (() => void) | null, cancel: vi.fn() });
    const targetAnimate = vi.fn(makeAnim);
    const ghostAnimate = vi.fn(makeAnim);
    (target as unknown as { animate: unknown }).animate = targetAnimate;

    const snap = captureSlideSnapshot(host, target)!;
    (snap.ghost as unknown as { animate: unknown }).animate = ghostAnimate;

    runSlideTransition(host, target, snap, 1, 'x');
    expect(targetAnimate.mock.calls[0]).toEqual([
      [{ opacity: 0.45 }, { opacity: 1 }],
      { duration: 180, easing: 'ease-out' },
    ]);
    expect(host.style.overflowX).toBe('auto');
    expect(host.style.overflowY).toBe('scroll');

    ghostAnimate.mock.results[0].value.onfinish?.();
    targetAnimate.mock.results[0].value.onfinish?.();
    expect(host.style.overflowX).toBe('auto');
    expect(host.style.overflowY).toBe('scroll');
    host.remove();
  });

  it.each(['x', 'y'] as const)('does not lock an inner scroller that may start overflowing during a %s slide', (axis) => {
    const host = document.createElement('main');
    host.innerHTML = '<section style="overflow-x: auto; overflow-y: auto"><div></div></section>';
    const scroller = host.querySelector('section')!;
    const target = scroller.querySelector('div')!;
    document.body.appendChild(host);

    let overflow = false;
    Object.defineProperties(scroller, {
      clientWidth: { value: 400 }, scrollWidth: { get: () => (overflow ? 500 : 400) },
      clientHeight: { value: 300 }, scrollHeight: { get: () => (overflow ? 500 : 300) },
    });
    const anim = { onfinish: null as (() => void) | null, oncancel: null as (() => void) | null, cancel: vi.fn() };
    const targetAnimate = vi.fn().mockReturnValue(anim);
    target.animate = targetAnimate;

    runSlideTransition(host, target, null, 1, axis);
    expect(targetAnimate).toHaveBeenCalledWith([{ opacity: 0.45 }, { opacity: 1 }], expect.anything());
    expect(scroller.style.overflowX).toBe('auto');
    expect(scroller.style.overflowY).toBe('auto');
    overflow = true;
    expect(scroller.style.overflowX).toBe('auto');
    expect(scroller.style.overflowY).toBe('auto');
    anim.oncancel?.();
    expect(scroller.style.overflowX).toBe('auto');
    expect(scroller.style.overflowY).toBe('auto');
  });
});
