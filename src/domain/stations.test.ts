import { describe, expect, it } from 'vitest';
import { emptyTables } from '../data/store';
import type { MiniatureSubject } from './types';
import { piecesOf, stationOf } from './views';

const subject = (x: Partial<MiniatureSubject>): MiniatureSubject => ({
  id: 's', project_id: 'p', expansion_id: null, name: 'Merlin', grouping: 'single', physical_count: 1, category_label: null,
  official_asset_id: null, plan_state: 'none', in_progress: false, finished_count: 0, count_basis: null, grouping_basis: null,
  uncertainty: null, current_plan_version_id: null, deleted_at: null, ...x,
});

describe('brikkene (R-7)', () => {
  const t = emptyTables();
  it('viser hvor figuren står: ikke startet, maleklar, under maling, ferdig', () => {
    expect(stationOf(t, subject({}))).toBe('idea');
    expect(stationOf(t, subject({ plan_state: 'approved', current_plan_version_id: 'v' }))).toBe('ready');
    expect(stationOf(t, subject({ plan_state: 'approved', current_plan_version_id: 'v', in_progress: true }))).toBe('painting');
    expect(stationOf(t, subject({ finished_count: 1 }))).toBe('done');
  });
  it('gir én brikke per figur i en malegruppe', () => {
    expect(piecesOf(t, subject({ grouping: 'group', physical_count: 3, finished_count: 1, plan_state: 'approved' }))).toEqual(['done', 'painting', 'painting']);
    expect(piecesOf(t, subject({ grouping: 'group', physical_count: 2, plan_state: 'approved', current_plan_version_id: 'v' }))).toEqual(['ready', 'ready']);
  });
  it('en plan under arbeid er ikke maleklar', () => {
    expect(stationOf(t, subject({ plan_state: 'draft', current_plan_version_id: 'v' }))).toBe('idea');
  });
});
