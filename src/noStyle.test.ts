import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// CSS の置き場所は @3pino/design-system だけ。部品に <style> を書かない（実行時に決まる値は style:/CSS カスタムプロパティで渡す）
describe('部品に <style> を書かない', () => {
  const files = readdirSync('src').filter((f) => f.endsWith('.svelte'));
  it.each(files)('%s', (f) => {
    expect(readFileSync(`src/${f}`, 'utf8')).not.toMatch(/<style[\s>]/);
  });
});
