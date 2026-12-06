/**
 * One write path per thing (R-5 step 2). The user's commands and the agent's
 * approval create miniatures, paints, palette rows, techniques and recipes
 * through these functions, inside their own transaction. Each function fills in
 * the defaults, checks what must hold, writes the row and its change_record.
 * What differs between the user and the agent (names, sources, ownership)
 * stays with the caller.
 */
import { CommandError } from '../domain/commands';
import { newId, now } from '../domain/ids';
import type { Id, MiniatureSubject, PaintProduct, ProductKind, Recipe, Tables, Technique } from '../domain/types';
import { record } from './tx-helpers';
import type { Who } from './tx-helpers';

/** Trimmed text, or null when empty. */
export function clean(v: string | null | undefined): string | null {
  return v?.trim() || null;
}

/** A colour as «#rrggbb» in lower case, or null. */
export function hex(v: string | null | undefined): string | null {
  return v && /^#[0-9a-f]{6}$/i.test(v.trim()) ? v.trim().toLowerCase() : null;
}

// ---------- Miniatyr ----------

/** What must hold for a miniature, after every change. */
export function normaliseSubject(s: MiniatureSubject): void {
  if (!Number.isInteger(s.physical_count) || s.physical_count < 1) {
    throw new CommandError('Antall fysiske figurer må være minst 1');
  }
  // PROTOTYPE: datamodell v3 §7 says a single figure has physicalCount 1.
  if (s.grouping === 'single') s.physical_count = 1;
  if (s.finished_count > s.physical_count) s.finished_count = s.physical_count;
}

export type NewSubject = Pick<MiniatureSubject, 'project_id' | 'name'>
  & Partial<Pick<MiniatureSubject, 'expansion_id' | 'grouping' | 'physical_count' | 'category_label' | 'official_asset_id' | 'count_basis' | 'grouping_basis' | 'uncertainty'>>;

export function insertSubject(t: Tables, ws: Id, x: NewSubject, who?: Who): MiniatureSubject {
  const id = newId();
  const s: MiniatureSubject = {
    id, project_id: x.project_id,
    expansion_id: x.expansion_id ?? null,
    name: x.name,
    grouping: x.grouping ?? 'single',
    physical_count: x.physical_count ?? 1,
    category_label: x.category_label ?? null,
    official_asset_id: x.official_asset_id ?? null,
    plan_state: 'none',
    in_progress: false,
    finished_count: 0,
    count_basis: x.count_basis ?? null,
    grouping_basis: x.grouping_basis ?? null,
    uncertainty: x.uncertainty ?? null,
    current_plan_version_id: null,
    deleted_at: null,
  };
  normaliseSubject(s);
  t.miniature_subject[id] = s;
  record(t, ws, { target_type: 'miniature_subject', target_id: id, action: 'create' }, who);
  return s;
}

// ---------- Maling ----------

export interface NewProduct {
  manufacturer: string | null | undefined;
  range_name: string | null | undefined;
  name: string;
  product_kind?: ProductKind;
  finish?: string | null;
  product_code?: string | null;
  swatch_hex?: string | null;
  /** True when the colour is the AI's estimate, not one the user chose. */
  swatch_estimated?: boolean;
  /** The user gave maker and name (spesifikasjon §1: exact identity). Without a maker it stays unconfirmed. */
  confirmed?: boolean;
}

export function insertProduct(t: Tables, ws: Id, x: NewProduct, who?: Who): PaintProduct {
  const name = x.name.trim();
  if (!name) throw new CommandError('Malingen må ha et navn');
  const manufacturer = clean(x.manufacturer);
  const swatch = hex(x.swatch_hex);
  const id = newId();
  const p: PaintProduct = {
    id, workspace_id: ws,
    manufacturer,
    range_name: clean(x.range_name),
    name,
    product_kind: x.product_kind ?? 'other',
    coverage: null,
    finish: clean(x.finish),
    identity_status: x.confirmed && manufacturer ? 'confirmed' : 'unconfirmed',
    swatch_hex: swatch,
    swatch_estimated: !!swatch && !!x.swatch_estimated,
    product_code: clean(x.product_code),
    created_at: now(),
    deleted_at: null,
  };
  t.paint_product[id] = p;
  record(t, ws, { target_type: 'paint_product', target_id: id, action: 'create' }, who);
  return p;
}

// ---------- Palett ----------

/** A palette row for one miniature. The caller raises the project's content revision. */
export function insertPaletteEntry(t: Tables, ws: Id, x: { project_id: Id; subject_id: Id; product_id: Id; role_label: string | null; note: string | null }, who?: Who): Id {
  const id = newId();
  t.palette_entry[id] = {
    id, project_id: x.project_id, product_id: x.product_id, role_label: x.role_label, note: x.note,
    scope_kind: 'subjects', expansion_id: null, category_label: null, deleted_at: null,
  };
  t.palette_entry_subject.push({ palette_entry_id: id, subject_id: x.subject_id });
  record(t, ws, { target_type: 'palette_entry', target_id: id, action: 'create' }, who);
  return id;
}

// ---------- Teknikk og oppskrift ----------

type Fields<T> = Omit<T, 'id' | 'workspace_id' | 'created_at' | 'updated_at' | 'deleted_at'>;

/** A new technique, as a draft unless `x` says otherwise. Steps are written by the caller. */
export function insertTechnique(t: Tables, ws: Id, x: Partial<Fields<Technique>> & { name: string }, who?: Who): Technique {
  const id = newId();
  const ts = now();
  const row: Technique = {
    id, workspace_id: ws, tags: [], status: 'draft', desired_result: null, use_area: null, materials: [], variants: null,
    risk_note: null, evidence: null, uncertainty: [], ...x, created_at: ts, updated_at: ts, deleted_at: null,
  };
  t.technique[id] = row;
  record(t, ws, { target_type: 'technique', target_id: id, action: 'create' }, who);
  return row;
}

/** A new recipe, as a draft unless `x` says otherwise. Paints and steps are written by the caller. */
export function insertRecipe(t: Tables, ws: Id, x: Partial<Fields<Recipe>> & { name: string }, who?: Who): Recipe {
  const id = newId();
  const ts = now();
  const row: Recipe = {
    id, workspace_id: ws, tags: [], status: 'draft', effect: null, note: null, evidence: null, uncertainty: [],
    ...x, created_at: ts, updated_at: ts, deleted_at: null,
  };
  t.recipe[id] = row;
  record(t, ws, { target_type: 'recipe', target_id: id, action: 'create' }, who);
  return row;
}
