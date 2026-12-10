import { describe, expect, it } from 'vitest';
import { memoryPersistence } from './persistence';
import { buildSampleData } from './seed';
import { migrate } from './store';
import type { DbState } from './store';
import { SCHEMA_VERSION } from '../domain/types';
import type { Tables } from '../domain/types';

/** A v6 state: plan steps (and their undo snapshots) still use the old names. */
function asV6(s: DbState, linkTo: { technique: string; recipe: string }): { v6: DbState; stepId: string } {
  const old = (row: Tables['plan_step'][string], link: boolean) => {
    const { technique_id: _t, recipe_id: _r, ...rest } = row;
    return { ...rest, technique_version_id: link ? linkTo.technique : null, recipe_version_id: link ? linkTo.recipe : null };
  };
  const steps = Object.values(s.tables.plan_step);
  const stepId = steps[0]!.id;
  const plan_step = Object.fromEntries(steps.map((row) => [row.id, old(row, row.id === stepId)]));
  const tables = {
    ...s.tables,
    plan_step,
    agent_change_set: {
      cs: {
        id: 'cs', task_id: 'task', created_at: '2026-12-01T00:00:00.000Z', summary: [], proposal_ids: [], undone_at: null,
        patches: [
          { table: 'plan_step', key: stepId, before: old(steps[0]!, false), after: plan_step[stepId] },
          { table: 'project', key: 'p', before: null, after: { id: 'p' } },
        ],
      },
    },
    task_result_type: [
      { task_id: 'task', result_type: 'game_identity' },
      { task_id: 'task', result_type: 'paint_plan' },
      { task_id: 'task', result_type: 'palette_entry' },
      { task_id: 'task', result_type: 'project_method' },
    ],
  } as unknown as Tables;
  return { v6: { ...s, schema_version: 6, tables }, stepId };
}

describe('migrering til v7', () => {
  it('gir stegets lenker til biblioteket navn etter det de peker på, og beholder dem', async () => {
    const s = await buildSampleData(memoryPersistence(), { examplePaints: true });
    const { v6, stepId } = asV6(s, { technique: 'tech-1', recipe: 'rec-1' });
    const m = migrate(v6)!;
    expect(m.schema_version).toBe(SCHEMA_VERSION);
    expect(m.tables.plan_step[stepId]).toMatchObject({ technique_id: 'tech-1', recipe_id: 'rec-1' });
    for (const row of Object.values(m.tables.plan_step)) {
      expect(Object.keys(row)).not.toContain('technique_version_id');
      expect(Object.keys(row)).not.toContain('recipe_version_id');
    }
    expect(Object.keys(m.tables.plan_step).sort()).toEqual(Object.keys(s.tables.plan_step).sort());
    expect(m.tables.project).toEqual(s.tables.project);
    expect(m.tables.paint_product).toEqual(s.tables.paint_product);
  });

  it('retter også før- og etterbildene i endringssettene, så angre gir de nye navnene', async () => {
    const s = await buildSampleData(memoryPersistence(), { examplePaints: true });
    const { v6, stepId } = asV6(s, { technique: 'tech-1', recipe: 'rec-1' });
    const [step, other] = migrate(v6)!.tables.agent_change_set.cs!.patches;
    expect(step!.before).toMatchObject({ id: stepId, technique_id: null, recipe_id: null });
    expect(step!.after).toMatchObject({ id: stepId, technique_id: 'tech-1', recipe_id: 'rec-1' });
    expect(JSON.stringify(step)).not.toContain('_version_id');
    expect(other).toEqual({ table: 'project', key: 'p', before: null, after: { id: 'p' } });
  });

  it('fjerner resultattypene som aldri ble brukt, og beholder resten', async () => {
    const s = await buildSampleData(memoryPersistence(), { examplePaints: true });
    const { v6 } = asV6(s, { technique: 'tech-1', recipe: 'rec-1' });
    expect(migrate(v6)!.tables.task_result_type).toEqual([{ task_id: 'task', result_type: 'paint_plan' }]);
  });

  it('eksempeldataene er allerede på gjeldende versjon og endres ikke av migrate', async () => {
    const s = await buildSampleData(memoryPersistence(), { examplePaints: true });
    expect(s.schema_version).toBe(SCHEMA_VERSION);
    expect(migrate(s)).toBe(s);
  });
});
