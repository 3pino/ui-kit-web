// `title` 属性（OS・WebView の標準のツールチップ）が混ざらないことを、試験で確認するための走査。
// Node で動く。画面のコードからは読まない
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parse } from 'svelte/compiler';

// 受け取った `title` を要素へ渡す ui-kit-web の部品。他の部品の `title`（見出しなど）は数えない
const FORWARDING = new Set(['Button', 'IconButton', 'Select', 'TextInput']);
const ELEMENTS = new Set(['RegularElement', 'SvelteElement']);
const SCRIPT = /(?<!\bdocument)\.title\s*=(?!=)|\bsetAttribute\(\s*(['"`])title\1/;
const COMMENT = /^\s*(\/\/|\/\*|\*|<!--)/;

type Node = { type?: string; name?: string; start?: number; attributes?: Node[] };

function visit(node: unknown, found: (node: Node) => void): void {
  if (!node || typeof node !== 'object') return;
  if (!Array.isArray(node)) found(node as Node);
  for (const value of Object.values(node)) visit(value, found);
}

/** 1 つのファイルの中の、`title` を要素に付けている行（前後の空白を除いたもの） */
export function titleLines(file: string, source: string): string[] {
  const lines = source.split('\n');
  const hit = new Set<number>();
  lines.forEach((line, i) => {
    if (!COMMENT.test(line) && SCRIPT.test(line)) hit.add(i);
  });
  if (file.endsWith('.svelte')) {
    visit(parse(source, { modern: true }).fragment, (node) => {
      // SVG の <title> 要素も、標準のツールチップになる
      if (node.type === 'RegularElement' && node.name === 'title') hit.add(lineOf(source, node.start));
      const takes = ELEMENTS.has(node.type ?? '') || (node.type === 'Component' && FORWARDING.has(node.name ?? ''));
      if (!takes) return;
      for (const a of node.attributes ?? []) if (a.type === 'Attribute' && a.name === 'title') hit.add(lineOf(source, a.start));
    });
  }
  return [...hit].sort((a, b) => a - b).map((i) => lines[i].trim());
}

const lineOf = (source: string, offset = 0): number => source.slice(0, offset).split('\n').length - 1;

/**
 * srcDir の下（`.test.ts` と test-support は除く）で `title` を付けている所を、`ファイル: 行` で返す。
 * allow には、そう見えるだけの行（要素ではないオブジェクトの `title` への代入など）を、返る形のまま書く
 */
export function nativeTooltips(srcDir: string, allow: readonly string[] = []): string[] {
  const found: string[] = [];
  const walk = (dir: string): void => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (name === 'node_modules' || name === 'test-support') continue;
      if (statSync(path).isDirectory()) walk(path);
      else if (/\.(svelte|ts|js)$/.test(name) && !name.endsWith('.test.ts')) {
        const file = relative(srcDir, path).split('\\').join('/');
        for (const line of titleLines(file, readFileSync(path, 'utf8'))) found.push(`${file}: ${line}`);
      }
    }
  };
  walk(srcDir);
  return found.filter((f) => !allow.includes(f));
}
