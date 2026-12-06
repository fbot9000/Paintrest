/**
 * Malingssamlingen: the paint catalogue (paint_product) and what the user owns
 * (inventory_entry). The pure parts of the import are in paint-import.ts.
 */
import type { ProductRef } from './agent';
import type { Id, MaterialRole, Ownership, PaintProduct, ProductKind, Recipe, Tables } from './types';
import { ownershipOf } from './views';
import { PAINT_KINDS } from '../../shared/paints.ts';

export const PRODUCT_KINDS: readonly ProductKind[] = PAINT_KINDS;

export const KIND_LABEL: Record<ProductKind, string> = {
  primer: 'Grunning', base: 'Base', layer: 'Layer', shade: 'Shade / wash', contrast: 'Contrast / speedpaint',
  technical: 'Teknisk / effekt', metallic: 'Metallisk',
  ink: 'Ink / blekk', dry: 'Dry / tørrbørsting', air: 'Air / airbrush', medium: 'Medium / lakk', other: 'Annet',
};

export const OWNERSHIP_LABEL: Record<Ownership, string> = { owns: 'Har', not_owned: 'Har ikke', unknown: 'Ukjent' };

/** Common makers, offered as suggestions when the catalogue does not have them yet. */
export const COMMON_MAKERS = [
  'Citadel', 'Vallejo', 'The Army Painter', 'AK Interactive', 'Scale75', 'Pro Acryl', 'Two Thin Coats',
  'Kimera Kolors', 'Monument Hobbies', 'P3', 'Reaper', 'Green Stuff World', 'Golden', 'Liquitex',
];

// ---------- Identitet ----------

/** Lower case, no accents or punctuation, single spaces: «Bugman's Glow» = «bugmans glow». */
export function normText(s: string | null | undefined): string {
  return (s ?? '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/['’`´]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

/** Product codes compare without dots, spaces and dashes: 70.950 = 70950. */
export function normCode(s: string | null | undefined): string {
  return (s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/** The same maker written in different ways. */
const MAKER_ALIASES: Record<string, string> = {
  'the army painter': 'army painter',
  'games workshop': 'citadel',
  'gw': 'citadel',
  'citadel colour': 'citadel',
  'citadel colors': 'citadel',
  'acrylicos vallejo': 'vallejo',
  'ak': 'ak interactive',
  'ak 3rd gen': 'ak interactive',
  'scale 75': 'scale75',
  'monument': 'monument hobbies',
  'privateer press': 'p3',
  'kimera': 'kimera kolors',
  '2 thin coats': 'two thin coats',
};

export function makerKey(m: string | null | undefined): string {
  const k = normText(m);
  return MAKER_ALIASES[k] ?? k;
}

export interface PaintIdentity {
  manufacturer: string | null;
  range_name: string | null;
  name: string;
  product_code?: string | null;
}

/**
 * Finds the catalogue row for a paint, also among hidden rows, so a paint that was
 * removed comes back with its history (plans and recipes keep pointing to it).
 * A product code (with a matching maker) is the strongest identity; otherwise the
 * name must match, and maker, range and code must not contradict each other.
 * Live rows win over hidden ones. Ambiguous live matches give null.
 */
export function findProduct(products: Record<Id, PaintProduct>, x: PaintIdentity): PaintProduct | null {
  const name = normText(x.name);
  if (!name) return null;
  const maker = makerKey(x.manufacturer);
  const code = normCode(x.product_code);
  const range = normText(x.range_name);
  const all = Object.values(products);
  const makerOk = (p: PaintProduct) => !maker || !makerKey(p.manufacturer) || makerKey(p.manufacturer) === maker;
  if (code) {
    const byCode = pick(all.filter((p) => normCode(p.product_code) === code && makerOk(p)), x);
    if (byCode) return byCode;
  }
  const byName = all.filter((p) => normText(p.name) === name && makerOk(p)
    && (!code || !normCode(p.product_code) || normCode(p.product_code) === code)
    && (!range || !normText(p.range_name) || normText(p.range_name) === range));
  return pick(byName, x);
}

function pick(list: PaintProduct[], x: PaintIdentity): PaintProduct | null {
  if (!list.length) return null;
  const live = list.filter((p) => !p.deleted_at);
  const pool = live.length ? live : list;
  if (pool.length === 1) return pool[0]!;
  const exact = pool.filter((p) => normText(p.range_name) === normText(x.range_name) && makerKey(p.manufacturer) === makerKey(x.manufacturer));
  if (exact.length === 1) return exact[0]!;
  // Several hidden copies of the same paint: take the newest.
  if (!live.length) return [...pool].sort((a, b) => b.created_at.localeCompare(a.created_at))[0]!;
  return null;
}

/**
 * The paint a plan, recipe or agent draft names, among the paints in the collection.
 * The same rule as the import (findProduct): maker aliases, code, and range must not
 * contradict. Hidden paints are not offered; ambiguous matches give null, and the user
 * decides. A plan written in Paintrest names the exact product, also a hidden one.
 */
export function matchProduct(t: Tables, ref: ProductRef): PaintProduct | null {
  if (ref.product_id && t.paint_product[ref.product_id]) return t.paint_product[ref.product_id]!;
  const m = findProduct(t.paint_product, { manufacturer: ref.manufacturer, range_name: ref.range, name: ref.name });
  return m && !m.deleted_at ? m : null;
}

/** «Citadel · Base · Caliban Green» */
export function paintLabel(p: PaintIdentity): string {
  return [p.manufacturer, p.range_name, p.name].filter(Boolean).join(' · ');
}

// ---------- Samlingen ----------

export interface PaintRow {
  product: PaintProduct;
  ownership: Ownership;
}

export type OwnershipFilter = Ownership | 'all';

export interface PaintFilter {
  query?: string;
  ownership?: OwnershipFilter;
  /** makerKey of the maker, or '' for paints without one. */
  maker?: string | null;
  kind?: ProductKind | null;
}

export function liveProducts(t: Tables): PaintProduct[] {
  return Object.values(t.paint_product).filter((p) => !p.deleted_at);
}

function byMakerRangeName(a: PaintProduct, b: PaintProduct): number {
  return (a.manufacturer ?? '￿').localeCompare(b.manufacturer ?? '￿', 'nb')
    || (a.range_name ?? '').localeCompare(b.range_name ?? '', 'nb')
    || a.name.localeCompare(b.name, 'nb');
}

/** The paint list, sorted by maker, range and name. The query matches every word against name, maker, range and code. */
export function paintRows(t: Tables, f: PaintFilter = {}): PaintRow[] {
  const words = normText(f.query).split(' ').filter(Boolean);
  return liveProducts(t)
    .map((product) => ({ product, ownership: ownershipOf(t, product.id) }))
    .filter((r) => !f.ownership || f.ownership === 'all' || r.ownership === f.ownership)
    .filter((r) => f.maker == null || makerKey(r.product.manufacturer) === f.maker)
    .filter((r) => f.kind == null || r.product.product_kind === f.kind)
    .filter((r) => {
      if (!words.length) return true;
      const p = r.product;
      const hay = `${normText([p.name, p.manufacturer, p.range_name, KIND_LABEL[p.product_kind]].join(' '))} ${normCode(p.product_code).toLowerCase()}`;
      return words.every((w) => hay.includes(w));
    })
    .sort((a, b) => byMakerRangeName(a.product, b.product));
}

export function paintCounts(t: Tables): Record<OwnershipFilter, number> {
  const c: Record<OwnershipFilter, number> = { all: 0, owns: 0, not_owned: 0, unknown: 0 };
  for (const p of liveProducts(t)) {
    c.all++;
    c[ownershipOf(t, p.id)]++;
  }
  return c;
}

/** The kinds in the catalogue, in the order of PRODUCT_KINDS, with how many paints have each. */
export function kindsIn(t: Tables): { kind: ProductKind; label: string; count: number }[] {
  const c = new Map<ProductKind, number>();
  for (const p of liveProducts(t)) c.set(p.product_kind, (c.get(p.product_kind) ?? 0) + 1);
  return PRODUCT_KINDS.filter((k) => c.has(k)).map((kind) => ({ kind, label: KIND_LABEL[kind], count: c.get(kind)! }));
}

/** Makers in the catalogue, with the spelling used most often. '' = no maker. */
export function makersIn(t: Tables): { key: string; name: string; count: number }[] {
  const m = new Map<string, { names: Map<string, number>; count: number }>();
  for (const p of liveProducts(t)) {
    const key = makerKey(p.manufacturer);
    const e = m.get(key) ?? { names: new Map(), count: 0 };
    e.count++;
    const shown = p.manufacturer?.trim() || 'Uten produsent';
    e.names.set(shown, (e.names.get(shown) ?? 0) + 1);
    m.set(key, e);
  }
  return [...m.entries()]
    .map(([key, e]) => ({ key, name: [...e.names.entries()].sort((a, b) => b[1] - a[1])[0]![0], count: e.count }))
    .sort((a, b) => (a.key === '' ? 1 : b.key === '' ? -1 : a.name.localeCompare(b.name, 'nb')));
}

/** Ranges already used for a maker (for suggestions in the form). */
export function rangesFor(t: Tables, maker: string | null): string[] {
  const k = makerKey(maker);
  const out = new Map<string, string>();
  for (const p of liveProducts(t)) {
    if (!p.range_name || (k && makerKey(p.manufacturer) !== k)) continue;
    out.set(normText(p.range_name), p.range_name);
  }
  return [...out.values()].sort((a, b) => a.localeCompare(b, 'nb'));
}

export function hiddenProducts(t: Tables): PaintProduct[] {
  return Object.values(t.paint_product).filter((p) => !!p.deleted_at).sort(byMakerRangeName);
}

/**
 * Paints from the old sample data. src/data/seed.ts created them in the same
 * instant as the workspace, without a change record; nothing the user adds can
 * have that timestamp. A sample paint the user has changed (edited, imported,
 * ownership set) has a change record and counts as the user's own.
 */
export function sampleProducts(t: Tables): PaintProduct[] {
  const touched = new Set(Object.values(t.change_record).map((r) => r.target_id));
  return liveProducts(t)
    .filter((p) => t.workspace[p.workspace_id]?.created_at === p.created_at && !touched.has(p.id))
    .sort(byMakerRangeName);
}

export interface ProductUsage {
  /** Miniatures whose current plan uses one of the paints. */
  plans: number;
  recipes: number;
  palettes: number;
}

/** Where the given paints are used: current plans (materials, mixes), recipes and palettes. */
export function productUsage(t: Tables, ids: Iterable<Id>): ProductUsage {
  const set = new Set(ids);
  const steps = new Set<Id>();
  for (const m of Object.values(t.step_material)) if (set.has(m.product_id)) steps.add(m.step_id);
  for (const c of t.mix_component) {
    if (!set.has(c.product_id)) continue;
    const g = t.mix_group[c.mix_group_id];
    if (g) steps.add(g.step_id);
  }
  const versions = new Set<Id>();
  for (const s of steps) {
    const el = t.plan_step[s] ? t.plan_element[t.plan_step[s]!.element_id] : undefined;
    if (el) versions.add(el.plan_version_id);
  }
  const plans = Object.values(t.miniature_subject)
    .filter((s) => !s.deleted_at && s.current_plan_version_id && versions.has(s.current_plan_version_id)).length;
  const recipes = new Set(Object.values(t.recipe_paint)
    .filter((r) => set.has(r.product_id) && t.recipe[r.recipe_id] && !t.recipe[r.recipe_id]!.deleted_at)
    .map((r) => r.recipe_id)).size;
  const palettes = Object.values(t.palette_entry).filter((e) => !e.deleted_at && set.has(e.product_id)).length;
  return { plans, recipes, palettes };
}

export interface UsageDetail {
  /** Miniatures with a plan (any version) that uses the paints: «Merlin (Avalon)». */
  plans: string[];
  recipes: string[];
  /** Miniatures whose palette has the paints. */
  palettes: string[];
}

/**
 * Everything that refers to the paints, by name, for the «slett for godt» question.
 * Unlike productUsage, old plan versions and hidden objects count too: a permanent
 * delete changes them as well.
 */
export function usageDetail(t: Tables, ids: Iterable<Id>): UsageDetail {
  const set = new Set(ids);
  const versions = new Set<Id>();
  const addStep = (step_id: Id) => {
    const st = t.plan_step[step_id];
    const el = st ? t.plan_element[st.element_id] : undefined;
    if (el) versions.add(el.plan_version_id);
  };
  for (const m of Object.values(t.step_material)) if (set.has(m.product_id)) addStep(m.step_id);
  for (const c of t.mix_component) if (set.has(c.product_id)) { const g = t.mix_group[c.mix_group_id]; if (g) addStep(g.step_id); }
  for (const d of Object.values(t.local_deviation)) {
    if (d.step_id && (set.has(d.payload.from_product_id ?? '') || set.has(d.payload.to_product_id ?? ''))) addStep(d.step_id);
  }
  const subjectName = (subject_id: Id) => {
    const s = t.miniature_subject[subject_id];
    if (!s) return null;
    const game = t.project[s.project_id] ? t.game[t.project[s.project_id]!.game_id] : undefined;
    return `${s.name}${game ? ` (${game.primary_name})` : ''}${s.deleted_at ? ', slettet' : ''}`;
  };
  const uniq = (xs: (string | null)[]) => [...new Set(xs.filter((x): x is string => !!x))].sort((a, b) => a.localeCompare(b, 'nb'));
  const plans = uniq([...versions].map((v) => { const pv = t.paint_plan_version[v]; return pv ? subjectName(pv.subject_id) : null; }));
  const recipes = uniq(Object.values(t.recipe_paint).filter((r) => set.has(r.product_id)).map((r) => {
    const x = t.recipe[r.recipe_id];
    return x ? `${x.name}${x.deleted_at ? ' (slettet)' : ''}` : null;
  }));
  const palettes = uniq(Object.values(t.palette_entry).filter((e) => set.has(e.product_id)).flatMap((e) => (
    e.scope_kind === 'subjects'
      ? t.palette_entry_subject.filter((x) => x.palette_entry_id === e.id).map((x) => subjectName(x.subject_id))
      : [t.project[e.project_id] ? t.game[t.project[e.project_id]!.game_id]?.primary_name ?? null : null]
  )));
  return { plans, recipes, palettes };
}

export function usageText(u: ProductUsage): string | null {
  const parts = [
    u.plans ? `${u.plans} ${u.plans === 1 ? 'maleplan' : 'maleplaner'}` : '',
    u.recipes ? `${u.recipes} ${u.recipes === 1 ? 'oppskrift' : 'oppskrifter'}` : '',
    u.palettes ? `${u.palettes} ${u.palettes === 1 ? 'palettrad' : 'palettrader'}` : '',
  ].filter(Boolean);
  if (!parts.length) return null;
  return parts.length === 1 ? parts[0]! : `${parts.slice(0, -1).join(', ')} og ${parts.at(-1)}`;
}

/**
 * Rows with a maker and a code are matched first, so a vague row («Black») never
 * claims a paint before the row that names it exactly; the vague one becomes the duplicate.
 */
export function bySpecificity<T extends { manufacturer: string | null; product_code: string | null }>(rows: T[]): T[] {
  const score = (r: T) => (r.manufacturer?.trim() ? 2 : 0) + (r.product_code?.trim() ? 1 : 0);
  return rows.map((r, i) => ({ r, i })).sort((a, b) => score(b.r) - score(a.r) || a.i - b.i).map((x) => x.r);
}

// ---------- Malekjeder (O-16) ----------

/** The library recipes the paint is in, with its role there, sorted by name. Deleted recipes are left out. */
export function recipesWithPaint(t: Tables, product_id: Id): { recipe: Recipe; role: MaterialRole | null }[] {
  const out = new Map<Id, { recipe: Recipe; role: MaterialRole | null }>();
  for (const rp of Object.values(t.recipe_paint)) {
    if (rp.product_id !== product_id) continue;
    const recipe = t.recipe[rp.recipe_id];
    if (!recipe || recipe.deleted_at || out.has(recipe.id)) continue;
    out.set(recipe.id, { recipe, role: rp.role });
  }
  return [...out.values()].sort((a, b) => a.recipe.name.localeCompare(b.recipe.name, 'nb'));
}

/** What the agent is asked for when you want a paint chain around one paint. */
export function chainPrompt(p: PaintProduct, choice: 'owned' | 'best'): string {
  const name = `«${paintLabel(p)}»${p.product_code ? ` (${p.product_code})` : ''}`;
  return `Lag en malekjede rundt ${name}: en fargerekke med shade, base, layer og highlight, der denne malingen er med i rollen den passer best til. `
    + 'Gi hver maling rollen sin, og si kort hvordan kjeden brukes. '
    + (choice === 'owned' ? 'Bruk bare malinger jeg har.' : 'Velg malingene som gir best resultat, også dem jeg ikke har, og si hvilke jeg ikke har.');
}
