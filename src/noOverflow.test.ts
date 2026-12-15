import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const SCROLL_OVERFLOW_RE = /\boverflow(?:-[xy])?\s*:\s*(?:auto|scroll)\b/i;
// Svelte's style: directive (style:overflow-y={... 'auto' ...}).
const STYLE_DIRECTIVE_RE = /\bstyle:overflow(?:-[xy])?=\{[^}]*['"](?:auto|scroll)['"]/i;

// Scrollable regions must use @3pino/design-system's .scroll / .scroll-x classes instead of custom overflow declarations.
describe('No custom scrollable overflow in components', () => {
  const files = readdirSync('src').filter((f) => f.endsWith('.svelte') || f.endsWith('.css'));
  it.each(files)('%s', (f) => {
    const stripped = readFileSync(`src/${f}`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(stripped).not.toMatch(SCROLL_OVERFLOW_RE);
    expect(stripped).not.toMatch(STYLE_DIRECTIVE_RE);
  });
});
