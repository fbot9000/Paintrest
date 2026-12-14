import { describe, expect, it } from 'vitest';
import { createLocalCommands } from '../data/local-commands';
import { memoryPersistence } from '../data/persistence';
import { buildSampleData } from '../data/seed';
import { Store } from '../data/store';
import { NO_CATEGORY, figurePaints, gameShelves, parseFigureList } from './shelves';
import { projectList } from './views';

async function sample() {
  const p = memoryPersistence();
  const store = new Store(await buildSampleData(p, { examplePaints: true }), p);
  const cmd = createLocalCommands(store);
  const project = projectList(store.getTables()).live.find((x) => x.subject_count > 0)!.project;
  return { store, cmd, project_id: project.id };
}

describe('spillsiden: kategoriene og hyllene (R-9)', () => {
  it('samler figurene per kategori, og figurer uten kategori kommer sist', async () => {
    const { store, cmd, project_id } = await sample();
    await cmd.createSubject(project_id, { name: 'Balor', category_label: 'Fomorians' });
    await cmd.createSubject(project_id, { name: 'Holy Grail' });
    const shelves = gameShelves(store.getTables(), project_id);
    expect(shelves.map((s) => s.name)).toEqual(['Druidene', 'Fomorians', NO_CATEGORY]);
    expect(shelves[2]!.label).toBeNull();
    expect(shelves[0]!.figures.map((f) => f.subject.name)).toContain('Merlin');
    expect(shelves[0]!.file_id).not.toBeNull();
  });

  it('en figur flyttes ved å bytte kategori', async () => {
    const { store, cmd, project_id } = await sample();
    const merlin = Object.values(store.getTables().miniature_subject).find((s) => s.name === 'Merlin')!;
    await cmd.updateSubject(merlin.id, { category_label: 'Helter' });
    const shelves = gameShelves(store.getTables(), project_id);
    expect(shelves.find((s) => s.name === 'Helter')!.figures.map((f) => f.subject.name)).toEqual(['Merlin']);
    expect(shelves.find((s) => s.name === 'Druidene')!.figures.map((f) => f.subject.name)).not.toContain('Merlin');
  });

  it('fargene til en figur er malingene i planen, i rekkefølgen planen bruker dem, uten gjentak', async () => {
    const { store } = await sample();
    const t = store.getTables();
    const merlin = Object.values(t.miniature_subject).find((s) => s.name === 'Merlin')!;
    const paints = figurePaints(t, merlin);
    expect(paints.length).toBeGreaterThan(2);
    expect(paints[0]!.name).toBe('Chaos Black');
    expect(new Set(paints.map((p) => p.id)).size).toBe(paints.length);
    const ancient = Object.values(t.miniature_subject).find((s) => s.name === 'The Ancient One')!;
    expect(figurePaints(t, ancient)).toEqual([]);
  });

  it('en skjult maling som planen fortsatt bruker, står med blant fargene', async () => {
    const { store, cmd } = await sample();
    const merlin = Object.values(store.getTables().miniature_subject).find((s) => s.name === 'Merlin')!;
    const black = figurePaints(store.getTables(), merlin)[0]!;
    await cmd.deleteProduct(black.id);
    const t = store.getTables();
    expect(t.paint_product[black.id]!.deleted_at).not.toBeNull();
    expect(figurePaints(t, t.miniature_subject[merlin.id]!)[0]!.id).toBe(black.id);
  });

  it('kategorien viser høyst seks farger', async () => {
    const { store, project_id } = await sample();
    const druids = gameShelves(store.getTables(), project_id)[0]!;
    expect(druids.paints.length).toBeGreaterThan(0);
    expect(druids.paints.length).toBeLessThanOrEqual(6);
  });
});

describe('mange miniatyrer på én gang', () => {
  it('leser én per linje, med «× 6» for en gruppe', () => {
    expect(parseFigureList('Black Knight\nWild Hunt × 6\n\n  Questing Knight x3  \nGuards X 11')).toEqual([
      { name: 'Black Knight', count: 1 },
      { name: 'Wild Hunt', count: 6 },
      { name: 'Questing Knight', count: 3 },
      { name: 'Guards', count: 11 },
    ]);
  });
  it('et navn som ender på x uten tall, er bare et navn', () => {
    expect(parseFigureList('Phoenix')).toEqual([{ name: 'Phoenix', count: 1 }]);
  });
});
