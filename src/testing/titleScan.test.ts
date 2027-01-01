import { describe, expect, it } from 'vitest';
import { nativeTooltips, titleLines } from './titleScan';

describe('titleLines', () => {
  it('finds title on elements and on the components that hand it on', () => {
    const source = [
      '<script lang="ts">',
      "  el.title = '前';",
      "  el.setAttribute('title', name);",
      '</script>',
      '<button title="a">x</button>',
      '<span {title}>x</span>',
      '<IconButton label="b" title="b" />',
      '<svg><title>c</title></svg>',
    ].join('\n');
    expect(titleLines('a.svelte', source)).toEqual([
      "el.title = '前';",
      "el.setAttribute('title', name);",
      '<button title="a">x</button>',
      '<span {title}>x</span>',
      '<IconButton label="b" title="b" />',
      '<svg><title>c</title></svg>',
    ]);
  });

  it('leaves headings, the document title, and other attributes alone', () => {
    const source = [
      '<script lang="ts">',
      '  // el.title = x',
      "  document.title = 'Fixplor';",
      "  const same = el.title === 'a';",
      '</script>',
      '<svelte:head><title>Fixplor</title></svelte:head>',
      '<Modal title="設定" />',
      '<Section {title} />',
      '<div data-title="t" aria-label="title=">x</div>',
    ].join('\n');
    expect(titleLines('a.svelte', source)).toEqual([]);
  });

  it('reads scripts in .ts files', () => {
    expect(titleLines('a.ts', "node.title = path;\nconst card = { title: 'x' };")).toEqual(['node.title = path;']);
  });
});

describe('nativeTooltips', () => {
  it('finds none in this package', () => {
    // The controller puts back the title it took off
    expect(nativeTooltips('src', ["tooltip.ts: if (!el.hasAttribute('title')) el.setAttribute('title', title);"])).toEqual([]);
  });
});
