// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import {
  captureSlideSnapshot,
  dirSlideDirection,
  pageSlideTargets,
  runSlideTransition,
  stepSlideDirection,
} from './slide';

describe('slide transition helpers', () => {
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

  it('slides horizontal and vertical axes inside an overlay without animating the host', () => {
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

  it('locks only non-overflowing axes during transition to prevent transient scrollbar jitter', () => {
    const host = document.createElement('div');
    const target = document.createElement('ul');
    host.appendChild(target);
    document.body.appendChild(host);

    Object.defineProperty(host, 'clientWidth', { value: 400, configurable: true });
    Object.defineProperty(host, 'scrollWidth', { value: 400, configurable: true });
    Object.defineProperty(host, 'clientHeight', { value: 300, configurable: true });
    Object.defineProperty(host, 'scrollHeight', { value: 800, configurable: true });

    const makeAnim = () => ({ onfinish: null as (() => void) | null, oncancel: null as (() => void) | null, cancel: vi.fn() });
    const targetAnimate = vi.fn(makeAnim);
    const ghostAnimate = vi.fn(makeAnim);
    (target as unknown as { animate: unknown }).animate = targetAnimate;

    const snap = captureSlideSnapshot(host, target)!;
    (snap.ghost as unknown as { animate: unknown }).animate = ghostAnimate;

    runSlideTransition(host, target, snap, 1, 'x');
    expect(host.style.overflowX).toBe('hidden');
    expect(host.style.overflowY).toBe('');

    ghostAnimate.mock.results[0].value.onfinish?.();
    targetAnimate.mock.results[0].value.onfinish?.();
    expect(host.style.overflowX).toBe('');
    host.remove();
  });

  it('suppresses temporary scrollbars on inner scrollers without hiding real overflow', () => {
    const host = document.createElement('main');
    host.innerHTML = `
      <section style="overflow-x: auto; overflow-y: auto">
        <div></div><div></div>
      </section>
      <section style="overflow-x: auto; overflow-y: auto"><div></div></section>
    `;
    const [fits, overflows] = [...host.querySelectorAll('section')];
    Object.defineProperties(fits, { clientWidth: { value: 400 }, scrollWidth: { value: 400 } });
    Object.defineProperties(overflows, { clientWidth: { value: 400 }, scrollWidth: { value: 500 } });
    const targets = [...host.querySelectorAll<HTMLDivElement>('section > div')];
    const anims = targets.map((target) => {
      const anim = { onfinish: null as (() => void) | null, oncancel: null as (() => void) | null, cancel: vi.fn() };
      target.animate = vi.fn().mockReturnValue(anim);
      return anim;
    });
    document.body.appendChild(host);

    runSlideTransition(host, targets, null, 1);
    expect(fits.style.overflowX).toBe('hidden');
    expect(fits.style.overflowY).toBe('auto');
    expect(overflows.style.overflowX).toBe('auto');
    anims[0].onfinish?.();
    anims[1].oncancel?.();
    expect(fits.style.overflowX).toBe('hidden');
    anims[2].onfinish?.();
    expect(fits.style.overflowX).toBe('auto');
    host.remove();
  });
});
