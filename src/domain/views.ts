/**
 * Read functions (skjema §9). Pure functions over the tables; screens never
 * read raw tables directly. Rows with `deleted_at` are left out unless a
 * function says otherwise.
 */
import type {
  Expansion, Game, GroupProgress, Id, LocalDeviation, MiniatureSubject, MixComponent,
  Ownership, PaintCompletion, PaintPlanVersion, PaintProduct, PlanElement, PlanStep,
  LinkUse, Project, Recipe, SourceAsset, Source, StepMaterial, Tables, Technique,
} from './types';
import { deviationBody, stepImage } from './plan-versions';

export function liveExpansionsOfGame(t: Tables, game_id: Id): Expansion[] {
  return Object.values(t.expansion)
    .filter((e) => e.game_id === game_id && !e.deleted_at)
    .sort((a, b) => a.name.localeCompare(b.name, 'nb'));
}

export function currentPlanVersion(t: Tables, subject_id: Id): PaintPlanVersion | undefined {
  const s = t.miniature_subject[subject_id];
  return s?.current_plan_version_id ? t.paint_plan_version[s.current_plan_version_id] : undefined;
}

export function ownershipOf(t: Tables, product_id: Id): Ownership {
  return t.inventory_entry.find((e) => e.product_id === product_id)?.ownership ?? 'unknown';
}

// ---------- Fremdrift ----------

export type PhysicalStatus = 'not_started' | 'in_progress' | 'finished';

/** datamodell v3 §7: «Ikke startet» = no flag, no ticks, no group counts, nothing finished. */
export function physicalStatus(t: Tables, s: MiniatureSubject): PhysicalStatus {
  if (s.finished_count >= s.physical_count) return 'finished';
  if (s.in_progress || s.finished_count > 0) return 'in_progress';
  if (t.part_progress.some((p) => p.subject_id === s.id && p.done)) return 'in_progress';
  if (Object.values(t.group_progress).some((g) => g.subject_id === s.id && g.count > 0)) return 'in_progress';
  return 'not_started';
}

/**
 * Where a figure stands, shown as a piece on the board (beslutning 6. desember 2026: brikker i stedet for tellere).
 * The furthest of plan and painting; the data keeps them apart (prinsipp 6).
 */
export type Station = 'idea' | 'ready' | 'painting' | 'done';

export const STATION_LABEL: Record<Station, string> = { idea: 'Ikke startet', ready: 'Maleklar', painting: 'Under maling', done: 'Ferdig' };

/** The order of the stations along the board. */
export const STATIONS: readonly Station[] = ['idea', 'ready', 'painting', 'done'];

/** The current plan is maleklar: the user has said so (prinsipp 5). */
export function isPlanReady(s: MiniatureSubject): boolean {
  return !!s.current_plan_version_id && s.plan_state === 'approved';
}

export function stationOf(t: Tables, s: MiniatureSubject): Station {
  const p = physicalStatus(t, s);
  if (p === 'finished') return 'done';
  if (p === 'in_progress') return 'painting';
  if (isPlanReady(s)) return 'ready';
  return 'idea';
}

/** One piece per physical figure: the finished ones are done, the rest stand where the miniature stands. */
export function piecesOf(t: Tables, s: MiniatureSubject): Station[] {
  const at = stationOf(t, s);
  const done = Math.min(s.finished_count, s.physical_count);
  return [...Array<Station>(done).fill('done'), ...Array<Station>(s.physical_count - done).fill(at)];
}

export interface ProjectSummary {
  project: Project;
  game: Game;
  expansions: Expansion[];
  subject_count: number;
  physical_total: number;
  physical_finished: number;
  plans_ready: number;
  in_progress: number;
  cover_file_id: Id | null;
  /** One piece per physical figure in the project. */
  pieces: Station[];
}

export function projectSummary(t: Tables, project_id: Id): ProjectSummary | undefined {
  const project = t.project[project_id];
  const game = project ? t.game[project.game_id] : undefined;
  if (!project || !game) return undefined;
  const subjects = liveSubjects(t, project_id);
  return {
    project,
    game,
    expansions: attachedExpansions(t, project_id),
    subject_count: subjects.length,
    physical_total: subjects.reduce((n, s) => n + s.physical_count, 0),
    physical_finished: subjects.reduce((n, s) => n + s.finished_count, 0),
    plans_ready: subjects.filter(isPlanReady).length,
    pieces: subjects.flatMap((s) => piecesOf(t, s)),
    in_progress: subjects.filter((s) => physicalStatus(t, s) === 'in_progress').length,
    cover_file_id: game.cover_file_id,
  };
}

export function projectList(t: Tables): { live: ProjectSummary[]; deleted: ProjectSummary[] } {
  const all = Object.values(t.project)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((p) => projectSummary(t, p.id))
    .filter((x): x is ProjectSummary => !!x);
  return {
    live: all.filter((s) => !s.project.deleted_at),
    deleted: all.filter((s) => !!s.project.deleted_at),
  };
}

export function attachedExpansions(t: Tables, project_id: Id): Expansion[] {
  const ids = new Set(t.project_expansion.filter((pe) => pe.project_id === project_id).map((pe) => pe.expansion_id));
  return Object.values(t.expansion)
    .filter((e) => ids.has(e.id) && !e.deleted_at)
    .sort((a, b) => a.name.localeCompare(b.name, 'nb'));
}

export function liveSubjects(t: Tables, project_id: Id): MiniatureSubject[] {
  return Object.values(t.miniature_subject)
    .filter((s) => s.project_id === project_id && !s.deleted_at)
    .sort((a, b) => a.name.localeCompare(b.name, 'nb'));
}

export function deletedSubjects(t: Tables, project_id: Id): MiniatureSubject[] {
  return Object.values(t.miniature_subject).filter((s) => s.project_id === project_id && !!s.deleted_at);
}

export function assetFileId(t: Tables, asset_id: Id | null): Id | null {
  if (!asset_id) return null;
  const a = t.source_asset[asset_id];
  if (!a || a.deleted_at) return null;
  return a.file_id;
}

// ---------- Malevisning ----------

export interface MaterialView {
  material: StepMaterial;
  product: PaintProduct;
  ownership: Ownership;
  /** Set when an open deviation swaps this product. */
  swapped_to?: { product: PaintProduct; ownership: Ownership; deviation_id: Id };
}

export interface MixView {
  label: string | null;
  components: { component: MixComponent; product: PaintProduct; ownership: Ownership }[];
}

export interface StepView {
  step: PlanStep;
  /** O-2 (7.7): the technique and recipe from the library the step uses, also when hidden from the library since. */
  technique: Technique | null;
  recipe: Recipe | null;
  /** R-7: how the step looks when it is right. */
  image: ReferenceView | null;
  materials: MaterialView[];
  mix: MixView | null;
  deviations: LocalDeviation[];
}

export interface ElementView {
  element: PlanElement;
  steps: StepView[];
  /** Deviations on the element itself (not tied to a step), e.g. an extra step. */
  deviations: LocalDeviation[];
  done: boolean;
  last_opened_at: string | null;
  group_count: number | null;
}

export interface ReferenceView {
  asset: SourceAsset;
  source: Source;
  file_id: Id | null;
  label: string;
}

export interface PaletteView {
  entry: import('./types').PaletteEntry;
  product: PaintProduct;
  ownership: Ownership;
  /** True when the entry is for the whole project, not this miniature only. */
  project_wide: boolean;
}

/** The miniature's palette: entries for this subject, then project-wide entries (datamodell v3 §8). */
export function subjectPalette(t: Tables, subject: MiniatureSubject): PaletteView[] {
  return Object.values(t.palette_entry)
    .filter((e) => !e.deleted_at && e.project_id === subject.project_id && (
      e.scope_kind === 'project'
      || (e.scope_kind === 'subjects' && t.palette_entry_subject.some((x) => x.palette_entry_id === e.id && x.subject_id === subject.id))
      || (e.scope_kind === 'expansion' && e.expansion_id === subject.expansion_id)
      || (e.scope_kind === 'category' && !!subject.category_label && e.category_label === subject.category_label)))
    .flatMap((entry) => {
      const product = t.paint_product[entry.product_id];
      return product ? [{ entry, product, ownership: ownershipOf(t, product.id), project_wide: entry.scope_kind !== 'subjects' }] : [];
    })
    .sort((a, b) => Number(a.project_wide) - Number(b.project_wide) || (a.entry.note ?? '').localeCompare(b.entry.note ?? '', 'nb'));
}

export interface PaintingView {
  subject: MiniatureSubject;
  project: Project;
  game: Game;
  plan: PaintPlanVersion | null;
  elements: ElementView[];
  references: ReferenceView[];
  open_deviations: LocalDeviation[];
  /** Open deviations not tied to a part in this version, e.g. carried from a part that was removed (O-1). */
  plan_deviations: LocalDeviation[];
  /** What each open deviation says («Abaddon Black → Corax White», or its text). */
  deviation_text: Record<Id, string>;
  completions: PaintCompletion[];
  last_opened_element_id: Id | null;
  palette: PaletteView[];
}

export function paintingView(t: Tables, subject_id: Id): PaintingView | undefined {
  const subject = t.miniature_subject[subject_id];
  const project = subject ? t.project[subject.project_id] : undefined;
  const game = project ? t.game[project.game_id] : undefined;
  if (!subject || !project || !game || subject.deleted_at) return undefined;

  const plan = currentPlanVersion(t, subject_id) ?? null;
  const open = plan
    ? Object.values(t.local_deviation)
        .filter((d) => d.plan_version_id === plan.id && !d.sealed_at)
        .sort((a, b) => a.created_at.localeCompare(b.created_at))
    : [];
  const groupRows: GroupProgress[] = plan
    ? Object.values(t.group_progress).filter((g) => g.subject_id === subject_id && g.plan_version_id === plan.id)
    : [];

  const product = (id: Id) => t.paint_product[id];

  const elements: ElementView[] = plan
    ? Object.values(t.plan_element)
        .filter((e) => e.plan_version_id === plan.id)
        .sort(byPosition)
        .map((element) => {
          const progress = t.part_progress.find((p) => p.subject_id === subject_id && p.element_id === element.id);
          const steps = Object.values(t.plan_step)
            .filter((s) => s.element_id === element.id)
            .sort(byPosition)
            .map((step): StepView => {
              const stepDevs = open.filter((d) => d.step_id === step.id);
              const materials = Object.values(t.step_material)
                .filter((m) => m.step_id === step.id)
                .sort(byPosition)
                .flatMap((material): MaterialView[] => {
                  const p = product(material.product_id);
                  if (!p) return [];
                  const swap = stepDevs.find((d) => d.kind === 'swap_product' && d.payload.from_product_id === p.id);
                  const to = swap?.payload.to_product_id ? product(swap.payload.to_product_id) : undefined;
                  return [{
                    material, product: p, ownership: ownershipOf(t, p.id),
                    swapped_to: swap && to ? { product: to, ownership: ownershipOf(t, to.id), deviation_id: swap.id } : undefined,
                  }];
                });
              const mg = Object.values(t.mix_group).find((g) => g.step_id === step.id);
              const mix: MixView | null = mg
                ? {
                    label: mg.label,
                    components: t.mix_component
                      .filter((c) => c.mix_group_id === mg.id)
                      .sort(byPosition)
                      .flatMap((component) => {
                        const p = product(component.product_id);
                        return p ? [{ component, product: p, ownership: ownershipOf(t, p.id) }] : [];
                      }),
                  }
                : null;
              return {
                step, materials, mix, deviations: stepDevs,
                technique: step.technique_version_id ? t.technique[step.technique_version_id] ?? null : null,
                recipe: step.recipe_version_id ? t.recipe[step.recipe_version_id] ?? null : null,
                image: stepReference(t, step.id),
              };
            });
          return {
            element,
            steps,
            deviations: open.filter((d) => d.element_id === element.id && !d.step_id),
            done: progress?.done ?? false,
            last_opened_at: progress?.last_opened_at ?? null,
            group_count: subject.grouping === 'group'
              ? groupRows.find((g) => g.element_id === element.id)?.count ?? 0
              : null,
          };
        })
    : [];

  const last = elements
    .filter((e) => e.last_opened_at)
    .sort((a, b) => (b.last_opened_at ?? '').localeCompare(a.last_opened_at ?? ''))[0];

  return {
    subject, project, game, plan, elements,
    references: subjectReferences(t, subject),
    open_deviations: open,
    plan_deviations: open.filter((d) => !d.element_id || !elements.some((e) => e.element.id === d.element_id)),
    deviation_text: Object.fromEntries(open.map((d) => [d.id, deviationBody(t, d)])),
    completions: Object.values(t.paint_completion)
      .filter((c) => c.subject_id === subject_id)
      .sort((a, b) => b.created_at.localeCompare(a.created_at)),
    last_opened_element_id: last?.element.id ?? null,
    palette: subjectPalette(t, subject),
  };
}

/** Official image first, then visual references linked to the subject (datamodell v3 §11). */
/** R-7: the image a step shows, as a reference (plan_step_asset, one per step). */
export function stepReference(t: Tables, step_id: Id): ReferenceView | null {
  const id = stepImage(t, step_id);
  return id ? assetReference(t, id) : null;
}

/** An image as a reference, or null when it or its source is gone. */
export function assetReference(t: Tables, asset_id: Id): ReferenceView | null {
  const asset = t.source_asset[asset_id];
  const source = asset && !asset.deleted_at ? t.source[asset.source_id] : undefined;
  return asset && source ? { asset, source, file_id: asset.file_id, label: asset.caption ?? source.title } : null;
}

export function subjectReferences(t: Tables, subject: MiniatureSubject): ReferenceView[] {
  const out: ReferenceView[] = [];
  const seen = new Set<Id>();
  const push = (asset: SourceAsset | undefined) => {
    if (!asset || asset.deleted_at || seen.has(asset.id)) return;
    const source = t.source[asset.source_id];
    if (!source || source.deleted_at) return;
    seen.add(asset.id);
    out.push({ asset, source, file_id: asset.file_id, label: asset.caption ?? source.title });
  };
  if (subject.official_asset_id) push(t.source_asset[subject.official_asset_id]);
  const links = Object.values(t.source_link).filter(
    (l) => !l.deleted_at && l.target_type === 'subject' && l.target_id === subject.id && l.use === 'visual_reference',
  );
  for (const link of links) {
    const scoped = t.source_link_asset.filter((x) => x.link_id === link.id).map((x) => t.source_asset[x.source_asset_id]);
    const assets = scoped.length
      ? scoped
      : Object.values(t.source_asset).filter((a) => a.source_id === link.source_id).sort(byPosition);
    assets.forEach(push);
  }
  return out;
}

export interface ShoppingRow {
  product: PaintProduct;
  ownership: Ownership;
  roles: string[];
  element_names: string[];
}

/** «Finn fram malingene»: one row per exact product (spesifikasjon §5). Applies open swaps. */
export function productList(view: PaintingView, element_ids?: Id[]): ShoppingRow[] {
  const rows = new Map<Id, ShoppingRow>();
  const add = (p: PaintProduct, o: Ownership, role: string, el: string) => {
    const r = rows.get(p.id) ?? { product: p, ownership: o, roles: [], element_names: [] };
    if (!r.roles.includes(role)) r.roles.push(role);
    if (!r.element_names.includes(el)) r.element_names.push(el);
    rows.set(p.id, r);
  };
  for (const ev of view.elements) {
    if (element_ids && !element_ids.includes(ev.element.id)) continue;
    for (const sv of ev.steps) {
      for (const m of sv.materials) {
        const use = m.swapped_to ?? { product: m.product, ownership: m.ownership };
        add(use.product, use.ownership, m.material.role_label ?? m.material.role, ev.element.name);
      }
      for (const c of sv.mix?.components ?? []) add(c.product, c.ownership, 'mix', ev.element.name);
    }
  }
  return [...rows.values()].sort((a, b) =>
    (a.product.manufacturer ?? '~').localeCompare(b.product.manufacturer ?? '~', 'nb') ||
    a.product.name.localeCompare(b.product.name, 'nb'));
}

function byPosition(a: { position: number }, b: { position: number }): number {
  return a.position - b.position;
}

/**
 * Web pages linked to the miniature for one use: 'evidence' are pages that show or document the
 * figure (tagged «Viser figuren» by the user, or sources of the catalog entry); 'method' are saved
 * painting guides and videos.
 */
export function linkedSources(t: Tables, subject_id: Id, use: LinkUse): Source[] {
  const ids = new Set(Object.values(t.source_link)
    .filter((l) => !l.deleted_at && l.target_type === 'subject' && l.target_id === subject_id && l.use === use && !l.suggested_by_task_id)
    .map((l) => l.source_id));
  return [...ids].map((id) => t.source[id]).filter((s): s is Source => !!s && !s.deleted_at && !!s.url);
}

/** Pages a game survey suggested show the miniature («Trolig figuren»), not yet confirmed by the user. */
export function suggestedSources(t: Tables, subject_id: Id): Source[] {
  const confirmed = new Set(linkedSources(t, subject_id, 'evidence').map((s) => s.id));
  const ids = new Set(Object.values(t.source_link)
    .filter((l) => !l.deleted_at && l.target_type === 'subject' && l.target_id === subject_id && l.use === 'evidence' && !!l.suggested_by_task_id && !confirmed.has(l.source_id))
    .map((l) => l.source_id));
  return [...ids].map((id) => t.source[id]).filter((s): s is Source => !!s && !s.deleted_at && !!s.url);
}
