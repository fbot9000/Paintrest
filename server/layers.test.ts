/**
 * The layers of the code (R-5, ARKITEKTUR.md «Lagene»): which folders may import which.
 * Fails when a file imports across a line it should not. Test files may set up data
 * from any layer, so only the code itself is checked.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, normalize, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

/** The layer a file belongs to: shared, server, or the folder under src/ (src/main.tsx is 'main'). */
function layerOf(file: string): string {
  const parts = file.split('/');
  if (parts[0] !== 'src') return parts[0]!;
  return parts.length > 2 ? parts[1]! : 'main';
}

/** What each layer may import, besides itself. */
const ALLOWED: Record<string, string[]> = {
  shared: [],
  server: ['shared'],
  domain: ['shared'],
  data: ['domain', 'shared'],
  ui: ['domain', 'shared'],
  agent: ['app', 'data', 'domain', 'shared', 'ui'],
  features: ['agent', 'app', 'domain', 'shared', 'ui'],
  app: ['agent', 'data', 'domain', 'features', 'shared', 'ui'],
  main: ['app', 'data', 'domain', 'shared', 'ui'],
};

function codeFiles(dir: string): string[] {
  return readdirSync(join(ROOT, dir)).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(join(ROOT, path)).isDirectory()) return codeFiles(path);
    return /\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
  });
}

/** Every relative import in a file, as a path from the project folder. */
function importsOf(file: string): string[] {
  const text = readFileSync(join(ROOT, file), 'utf8');
  const specs = [...text.matchAll(/(?:from\s+|import\s*\(\s*|^import\s+)'(\.[^']+)'/gm)].map((m) => m[1]!);
  return specs.map((s) => relative(ROOT, normalize(join(ROOT, dirname(file), s))));
}

const files = ['src', 'server', 'shared'].flatMap(codeFiles);

describe('lagene', () => {
  it('finner filene', () => {
    expect(files.length).toBeGreaterThan(50);
    for (const f of files) expect(ALLOWED[layerOf(f)], f).toBeDefined();
  });

  it('ingen fil importerer på tvers av lagene', () => {
    const broken = files.flatMap((f) => importsOf(f).flatMap((target) => {
      const from = layerOf(f);
      const to = layerOf(target);
      return from === to || ALLOWED[from]!.includes(to) ? [] : [`${f} → ${target}`];
    }));
    expect(broken).toEqual([]);
  });
});
