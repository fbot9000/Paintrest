/**
 * Binds docs/ARKITEKTUR.md to the code (R-3 step 4). Fails when the module map, the tables,
 * the schema versions, the missions or the API in the document no longer match the code.
 * Everything is read as text, so the test needs no part of the app to run.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path: string) => readFileSync(join(ROOT, path), 'utf8');
const DOC = read('docs/ARKITEKTUR.md');

/** The text of one section, from its heading to the next heading of the same or a higher level. */
function section(heading: string): string {
  const start = DOC.indexOf(`\n${heading}\n`);
  if (start < 0) throw new Error(`ARKITEKTUR.md mangler «${heading}»`);
  const level = heading.match(/^#+/)![0].length;
  const rest = DOC.slice(start + heading.length + 2);
  const next = rest.search(new RegExp(`^#{1,${level}} `, 'm'));
  return next < 0 ? rest : rest.slice(0, next);
}

/** The rows of the first table in a text, as cells, without the header and the separator. */
function tableRows(text: string): string[][] {
  const all = text.split('\n');
  const first = all.findIndex((l) => l.startsWith('|'));
  const end = all.findIndex((l, i) => i > first && !l.startsWith('|'));
  const lines = all.slice(first, end < 0 ? undefined : end);
  return lines.slice(2).map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));
}

/** Every code file (not tests, not CSS) under a folder, as a path from the project folder. */
function codeFiles(dir: string): string[] {
  return readdirSync(join(ROOT, dir)).flatMap((name) => {
    const path = `${dir}/${name}`;
    if (statSync(join(ROOT, path)).isDirectory()) return codeFiles(path);
    return /\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
  });
}

describe('ARKITEKTUR.md: modulkartet', () => {
  const map = section('## Modulkart');

  it('nevner hver fil på serveren, i shared/ og i src/domain, src/data og src/agent', () => {
    const files = ['server', 'shared', 'src/domain', 'src/data', 'src/agent'].flatMap(codeFiles)
      .filter((f) => !f.startsWith('src/agent/ui/') && !f.startsWith('server/agent/missions/'));
    expect(files.length).toBeGreaterThan(50);
    expect(files.filter((f) => !map.includes(f))).toEqual([]);
  });

  it('nevner mappene der filene står samlet, og hvert område i src/features', () => {
    for (const folder of ['server/agent/missions/', 'src/agent/ui/', 'src/app/', 'src/features/', 'src/ui/']) {
      expect(map, folder).toContain(folder);
    }
    const areas = readdirSync(join(ROOT, 'src/features')).filter((d) => statSync(join(ROOT, 'src/features', d)).isDirectory()
      && readdirSync(join(ROOT, 'src/features', d)).length > 0);
    const line = map.split('\n').find((l) => l.startsWith('src/features/'))!;
    expect(areas.filter((a) => !line.includes(a))).toEqual([]);
  });

  it('hver sti i dokumentet finnes', () => {
    const paths = [...DOC.matchAll(/\b(?:server|shared|src)\/[\w./-]*[\w/]/g)].map((m) => m[0]);
    expect(paths.length).toBeGreaterThan(50);
    expect([...new Set(paths)].filter((p) => !existsSync(join(ROOT, p)))).toEqual([]);
  });
});

describe('ARKITEKTUR.md: datamodellen', () => {
  const types = read('src/domain/types.ts');
  const tables = [...types.match(/export interface Tables \{([^}]*)\}/)![1]!.matchAll(/^\s+(\w+):/gm)].map((m) => m[1]!);
  const schemaVersion = Number(read('shared/schema.ts').match(/export const SCHEMA_VERSION = (\d+);/)![1]);

  it('har hver tabell i Tables, og ingen andre', () => {
    const listed = tableRows(section('## Datamodellen')).flatMap((row) => [...row[1]!.matchAll(/`(\w+)`/g)].map((m) => m[1]!));
    expect(tables.length).toBeGreaterThan(40);
    expect([...listed].sort()).toEqual([...tables].sort());
  });

  it('har hver skjemaversjon fra v1 til SCHEMA_VERSION, og hvert steg i migrate', () => {
    const versions = tableRows(section('### Skjemaversjonene')).map((row) => Number(row[0]!.replace(/^v/, '')));
    expect(versions).toEqual(Array.from({ length: schemaVersion }, (_, i) => i + 1));
    const steps = [...read('src/data/store.ts').matchAll(/\/\/ v(\d+):/g)].map((m) => Number(m[1]));
    expect(steps).toEqual(versions.slice(1));
  });

  it('har ingen forsøksfelt: ingen kode er merket PROTOTYPE (D13, 10. des)', () => {
    const marked = ['src', 'server', 'shared'].flatMap(codeFiles).filter((f) => read(f).includes('PROTOTYPE'));
    expect(marked).toEqual([]);
  });
});

describe('ARKITEKTUR.md: agentens oppdrag', () => {
  const rows = tableRows(section('## Agentens oppdrag'));
  const index = read('server/agent/missions/index.ts');
  const kinds = [...index.match(/const MISSIONS[\s\S]*?\} = \{([\s\S]*?)\n\};/)![1]!.matchAll(/^\s+(\w+):/gm)].map((m) => m[1]!);
  const agentCode = codeFiles('server/agent').map(read).join('\n');

  it('har hvert fokus i missions/index.ts, og panelet', () => {
    const listed = rows.map((row) => row[0]!.match(/`(\w+)`/)?.[1] ?? 'panel');
    expect([...listed].sort()).toEqual([...kinds, 'panel'].sort());
  });

  it('har hver oppdragsfil, og ingen andre', () => {
    const listed = rows.map((row) => row[1]!.replace(/`/g, ''));
    const files = readdirSync(join(ROOT, 'server/agent/missions')).filter((f) => f.endsWith('.ts') && f !== 'index.ts' && !f.includes('.test.'));
    expect([...listed].sort()).toEqual(files.sort());
  });

  it('har verktøystegene hvert oppdrag får', () => {
    for (const row of rows) {
      const file = read(`server/agent/missions/${row[1]!.replace(/`/g, '')}`);
      const name = file.match(/maxSteps: (\w+)/)![1]!;
      const value = Number(agentCode.match(new RegExp(`const ${name} = (\\d+);`))![1]);
      expect(Number(row[3]), row[1]).toBe(value);
    }
  });
});

describe('ARKITEKTUR.md: API', () => {
  const app = read('server/app.ts');
  const files = app.slice(app.indexOf('fileMatch'), app.indexOf('switch (route)'));
  const inCode = [
    ...[...app.matchAll(/case '(GET|PUT|POST|DELETE) (\/api\/[^']+)'/g)].map((m) => `${m[1]} ${m[2]}`),
    ...[...files.matchAll(/req\.method === '(\w+)'/g)].map((m) => `${m[1]} /api/files/:id`),
  ];

  it('har hvert endepunkt i server/app.ts, og ingen andre', () => {
    const listed = tableRows(section('## API')).flatMap((row) => {
      const path = row[0]!.match(/\/api\/[^`\s]+/)![0];
      return [...row[0]!.matchAll(/\b(GET|PUT|POST|DELETE)\b/g)].map((m) => `${m[1]} ${path}`);
    });
    expect(inCode.length).toBeGreaterThan(15);
    expect([...listed].sort()).toEqual([...inCode].sort());
  });
});
