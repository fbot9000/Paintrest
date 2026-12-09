/**
 * Agent proposals: payload shapes, product matching and how a proposal is described
 * (datamodell v3 §13). The model's answer is checked for shape in agent-normalise.ts, and
 * what the agent may read is in agent-context.ts. Pure functions only; writes live in
 * data/agent-commands.ts and data/research-commands.ts.
 */
import type { ElementKind, Evidence, Grouping, Id, MaterialRole, PaintChoice, PaintProduct, ResultType, StepBasis, SubjectIdentity, Tables, Uncertainty } from './types';

export interface ProductRef {
  manufacturer: string | null;
  range: string | null;
  name: string;
  /** Approximate colour from the agent; used as swatch when the product is created. */
  hex?: string | null;
  /** PROTOTYPE: the exact catalogue product, when the plan was written in Paintrest (not by the agent). */
  product_id?: Id | null;
}

/** One paint in the miniature's palette, with what it is used for. */
export interface PaletteItem {
  product: ProductRef;
  role_label: string | null;
  part: string | null;
}

/** A web page the agent searched or opened (verified on the server). */
export interface SourceRef {
  url: string;
  title: string;
  author: string | null;
  /** True when the agent opened the page, not only saw it in search results. */
  opened: boolean;
  /** 'uib' when UiB's own web search opened the page (the model read it; Paintrest did not get the text). */
  via?: 'uib' | null;
}

/** An example picture for a technique or recipe, from a page the agent opened or an image search (verified on the server). */
export interface KnowledgeImage {
  image_url: string;
  thumbnail_url: string | null;
  page_url: string;
  page_title: string;
  site: string;
  caption: string | null;
}

export type ImageKind = 'concept_art' | 'official' | 'painted' | 'other';

export interface ReferenceImage {
  image_url: string;
  page_url: string;
  page_title: string;
  site: string;
  creator: string | null;
  caption: string | null;
  kind?: ImageKind | null;
  /** Image hunt: how sure the agent is, why (in Norwegian), and the original text it relied on. */
  confidence?: 'high' | 'medium' | 'low' | null;
  reason?: string | null;
  original_text?: string | null;
  page_language?: string | null;
  /** Image search: a small copy from the search service, used when the original site blocks other servers. */
  thumbnail_url?: string | null;
}

/** A page the agent read during an image hunt, with a Norwegian summary. */
export interface SourceRead {
  url: string;
  title: string;
  site: string;
  language: string | null;
  summary: string | null;
  original_excerpt: string | null;
}

/** A painting guide found in phase 3 of an image hunt (server/agent/missions/images.ts GuideFound). */
export interface GuideRef {
  url: string;
  title: string;
  site: string;
  /** True when the agent read the page; false when it only saw it in a search. */
  read: boolean;
  why: string | null;
  /** Paints the guide names, as written there. */
  paints: string[];
  language: string | null;
}

/** A YouTube video found in an image hunt. Confirmed by YouTube or the search; nobody has watched it. */
export interface VideoRef {
  url: string;
  video_id: string;
  title: string;
  channel: string | null;
  thumbnail_url: string | null;
  why: string | null;
}

export interface ReferenceSelectionPayload {
  subject_id: Id;
  note: string | null;
  images: ReferenceImage[];
  sources_read?: SourceRead[];
  videos?: VideoRef[];
  guides?: GuideRef[];
  /** PROTOTYPE: pictures the user set aside («Forkast» on one picture); the rest of the proposal stays. */
  dismissed?: string[];
}

export interface CatalogSubjectPayload {
  name: string;
  grouping: Grouping;
  physical_count: number;
  expansion_name: string | null;
  category_label: string | null;
  count_basis: 'documented' | 'inferred' | null;
  grouping_basis: 'documented' | 'inferred' | null;
  note: string | null;
  sources: SourceRef[];
  /** Game survey: who the missing figure is, checked by the server; kept on the miniature (proposed) when added. */
  identity?: SubjectIdentity | null;
  /** Game survey: pages that show the missing figure; they become «Trolig figuren» when it is added. */
  shown_on?: string[];
}

export interface PlanMaterialPayload {
  product: ProductRef;
  role: MaterialRole;
  role_label: string | null;
}

export interface PlanStepPayload {
  instruction: string;
  /** PROTOTYPE: the step in the current version this one was edited from (user edits only). */
  from_step_id?: Id | null;
  /**
   * O-2 (7.7): the technique and recipe from the library this step uses (plan_step.technique_version_id
   * and recipe_version_id, which point to the row itself while the library has no versions, docs/ARKITEKTUR.md «Maleplan»).
   * Left out (undefined) by the agent: a step found in the earlier version then keeps its links.
   */
  technique_id?: Id | null;
  recipe_id?: Id | null;
  /**
   * R-7: one of the miniature's images, showing how the step looks when it is right (plan_step_asset).
   * Left out (undefined) by the agent, like the links above: a step found in the earlier version keeps its image.
   */
  image_asset_id?: Id | null;
  materials: PlanMaterialPayload[];
  mix: { label: string | null; components: { product: ProductRef; parts: number }[] } | null;
}

export interface PlanElementPayload {
  kind: ElementKind;
  /** PROTOTYPE: the part in the current version this one was edited from (user edits only). */
  from_element_id?: Id | null;
  name: string;
  steps: PlanStepPayload[];
}

export interface PaintPlanPayload {
  subject_id: Id;
  elements: PlanElementPayload[];
  note: string | null;
  sources?: SourceRef[];
  /** Plan focus: the approach and colour choices in a few sentences (Norwegian). */
  summary?: string | null;
  palette?: PaletteItem[];
  sources_read?: SourceRead[];
  /** Which paints the plan is built from, as the user chose (owned or best). */
  paint_choice?: Exclude<PaintChoice, 'both'> | null;
}

/** What the server hands back for each proposal, before validation. */
export interface RawProposal {
  type?: unknown;
  update_of?: unknown;
  evidence?: unknown;
  uncertainty?: unknown;
  payload?: unknown;
}

export interface NormalisedProposal {
  result_type: ProposalKind;
  update_of: string | null;
  evidence: Evidence;
  uncertainty: Uncertainty[];
  payload: CatalogSubjectPayload | PaintPlanPayload | ReferenceSelectionPayload | CatalogChangePayload | TechniquePayload | RecipePayload;
}

// ---------- Bibliotek (bit 7.4): teknikk og oppskrift ----------

export interface TechniqueStepPayload {
  title: string;
  instruction: string;
  /** documented = a source shows it; synthesized = the agent's own suggestion. */
  basis: StepBasis | null;
}

/**
 * How the sources compare (bit 7.5, skisse 03): what they agree on, and the
 * different ways of doing it. One variant is the starting point.
 */
export interface KnowledgeComparison {
  common: string | null;
  variants: { label: string; description: string; sources: string[]; primary: boolean }[];
}

/** A technique draft for the library. Approved by the user into a new technique (status draft). */
export interface TechniquePayload {
  name: string;
  tags: string[];
  desired_result: string | null;
  use_area: string | null;
  materials: string[];
  variants: string | null;
  risk_note: string | null;
  steps: TechniqueStepPayload[];
  note: string | null;
  sources: SourceRef[];
  sources_read?: SourceRead[];
  comparison?: KnowledgeComparison | null;
  images?: KnowledgeImage[];
}

export interface RecipePaintPayload {
  product: ProductRef;
  role: MaterialRole | null;
  note: string | null;
}

export interface RecipeStepPayload {
  instruction: string;
  /** Positions (0-based) in `paints`. */
  paints: number[];
  /** A technique in the library, resolved from the ref shown to the agent (T1, T2 …). */
  technique_id: Id | null;
}

/** A recipe draft: a colour sequence, optionally with steps. */
export interface RecipePayload {
  name: string;
  tags: string[];
  effect: string | null;
  note: string | null;
  paints: RecipePaintPayload[];
  steps: RecipeStepPayload[];
  sources: SourceRef[];
  sources_read?: SourceRead[];
  comparison?: KnowledgeComparison | null;
  images?: KnowledgeImage[];
  /** «Med malinger du har» or «Beste valg», as the user chose. */
  paint_choice?: Exclude<PaintChoice, 'both'> | null;
}

/**
 * The variants as text for the library row, starting point first.
 * `primary` (index in comparison.variants) overrides the agent's choice.
 */
export function variantsText(c: KnowledgeComparison | null | undefined, primary?: number): string | null {
  if (!c?.variants.length) return null;
  const start = primary !== undefined && c.variants[primary] ? primary : Math.max(0, c.variants.findIndex((v) => v.primary));
  const ordered = [c.variants[start]!, ...c.variants.filter((_, i) => i !== start)];
  return ordered.map((v, i) => `${String.fromCharCode(65 + i)} · ${v.label}${i === 0 ? ' (utgangspunkt)' : ''}: ${v.description}`).join('\n');
}

/** The paints in a recipe draft, for matching against the catalogue. */
export function recipeProductRefs(p: RecipePayload): ProductRef[] {
  const seen = new Map<string, ProductRef>();
  for (const x of p.paints) if (!seen.has(productKey(x.product))) seen.set(productKey(x.product), x.product);
  return [...seen.values()];
}

/** Fields of a miniature the agent may set; omitted fields are left as they are. */
export interface SubjectFields {
  name?: string;
  grouping?: Grouping;
  physical_count?: number;
  expansion_name?: string | null;
  category_label?: string | null;
}

export type CatalogOp =
  | { op: 'update'; subject_id: Id; set: SubjectFields }
  | { op: 'delete'; subject_id: Id }
  | { op: 'split'; subject_id: Id; into: (SubjectFields & { name: string })[] }
  | { op: 'merge'; subject_ids: Id[]; into: SubjectFields & { name: string } }
  | { op: 'create'; fields: SubjectFields & { name: string } };

/** Several changes to the project's miniatures, approved together in one transaction. */
export interface CatalogChangePayload {
  operations: CatalogOp[];
  note: string | null;
}

export type ProposalKind = 'catalog_subject' | 'paint_plan' | 'reference_selection' | 'catalog_change' | 'technique' | 'recipe';

// ---------- Produkter ----------

export function productKey(p: ProductRef): string {
  if (p.product_id) return `id:${p.product_id}`;
  return `${(p.manufacturer ?? '').trim().toLowerCase()}|${p.name.trim().toLowerCase()}`;
}

/** Every distinct product a plan payload names. */
export function planProductRefs(p: PaintPlanPayload): ProductRef[] {
  const out = new Map<string, ProductRef>();
  for (const e of p.elements) for (const s of e.steps) {
    for (const m of s.materials) out.set(productKey(m.product), m.product);
    for (const c of s.mix?.components ?? []) out.set(productKey(c.product), c.product);
  }
  for (const x of p.palette ?? []) if (!out.has(productKey(x.product))) out.set(productKey(x.product), x.product);
  return [...out.values()];
}

// ---------- Hvordan et forslag beskrives ----------

export function proposalTitle(t: Tables, type: ResultType, payload: unknown): string {
  if (type === 'catalog_subject') {
    const p = payload as CatalogSubjectPayload;
    return `${p.name} (${p.grouping === 'group' ? `gruppe, ${p.physical_count}` : 'enkeltfigur'})`;
  }
  if (type === 'catalog_change') {
    const p = payload as CatalogChangePayload;
    const name = (id: Id) => t.miniature_subject[id]?.name ?? 'ukjent';
    const short = p.operations.map((o) => o.op === 'update' ? `Endre «${name(o.subject_id)}»` : o.op === 'delete' ? `Slett «${name(o.subject_id)}»`
      : o.op === 'split' ? `Del «${name(o.subject_id)}» i ${o.into.length}` : o.op === 'merge' ? `Slå sammen ${o.subject_ids.length} miniatyrer` : `Ny «${o.fields.name}»`);
    return short.length > 2 ? `${short.slice(0, 2).join(' · ')} + ${short.length - 2} til` : short.join(' · ') || 'Endring i katalogen';
  }
  if (type === 'reference_selection') {
    const p = payload as ReferenceSelectionPayload;
    return `${p.images.length} referansebilde${p.images.length === 1 ? '' : 'r'} for ${t.miniature_subject[p.subject_id]?.name ?? 'ukjent miniatyr'}`;
  }
  if (type === 'paint_plan' || type === 'plan_revision') {
    const p = payload as PaintPlanPayload;
    return `Maleplan for ${t.miniature_subject[p.subject_id]?.name ?? 'ukjent miniatyr'}`;
  }
  if (type === 'technique') return `Teknikk: ${(payload as TechniquePayload).name}`;
  if (type === 'recipe') return `Oppskrift: ${(payload as RecipePayload).name}`;
  return type;
}

/** Human-readable lines for catalog operations (Norwegian). */
export function describeOps(t: Tables, ops: CatalogOp[]): string[] {
  const name = (id: Id) => t.miniature_subject[id]?.name ?? 'ukjent';
  const fmt = (f: SubjectFields) => [
    f.name, f.grouping === 'group' ? `gruppe${f.physical_count ? ` på ${f.physical_count}` : ''}` : f.grouping === 'single' ? 'enkeltfigur' : f.physical_count ? `${f.physical_count} stk.` : null,
    f.expansion_name !== undefined ? (f.expansion_name ?? 'grunnspill') : null, f.category_label ? `kategori ${f.category_label}` : null,
  ].filter(Boolean).join(', ');
  return ops.map((o) => {
    switch (o.op) {
      case 'update': return `Endre «${name(o.subject_id)}»: ${fmt(o.set) || 'ingen felt'}`;
      case 'delete': return `Slett «${name(o.subject_id)}»`;
      case 'split': return `Del «${name(o.subject_id)}» i ${o.into.length}: ${o.into.map(fmt).join(' / ')}`;
      case 'merge': return `Slå sammen ${o.subject_ids.map((i) => `«${name(i)}»`).join(', ')} til ${fmt(o.into)}`;
      case 'create': return `Ny: ${fmt(o.fields)}`;
    }
  });
}

export function fullName(p: PaintProduct): string {
  return [p.manufacturer, p.range_name, p.name].filter(Boolean).join(' · ');
}
