/** What the agent may propose for a task, and the check of each proposal against the task's scope (skjema §7). R-5: moved from research-commands.ts. */
import { CommandError } from '../domain/commands';
import type { CatalogChangePayload, CatalogSubjectPayload, PaintPlanPayload, ProposalKind, ReferenceSelectionPayload } from '../domain/agent';
import type { Id, ResultType, Tables } from '../domain/types';
import { must } from './tx-helpers';
import { libraryRevisionTarget } from './research-library';

/**
 * Result types for a project task in this version. catalog_change and plan_revision
 * let the agent change what already exists in the work project (user decision
 * 10 November 2026, see docs/ARKITEKTUR.md, «Agentens oppgaver»). Nothing outside the project is reachable.
 */
export const IMPLEMENTED_TYPES: ResultType[] = ['catalog_subject', 'paint_plan', 'reference_selection', 'catalog_change', 'plan_revision'];

/** The game survey's task: pictures for the miniatures, and miniatures missing from the list (brukerønske 11.11.2026). */
export const GAME_TYPES: ResultType[] = ['reference_selection', 'catalog_subject'];

/**
 * Why a proposed new miniature would be a duplicate: a miniature in the project with the same name or
 * official name, or a pending proposal for one. Null when it is new. Names are compared without case.
 */
export function duplicateMiniature(t: Tables, task_id: Id, c: CatalogSubjectPayload): string | null {
  const project_id = t.task_scope[task_id]?.work_project_id;
  if (!project_id) return null;
  const norm = (x: string | null | undefined) => (x ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
  const names = new Set([c.name, c.identity?.official_name].map(norm).filter(Boolean));
  const same = (x: string | null | undefined) => !!norm(x) && names.has(norm(x));
  const existing = Object.values(t.miniature_subject).find((s) => s.project_id === project_id && !s.deleted_at && (same(s.name) || same(s.identity?.official_name)));
  if (existing) return `«${c.name}» finnes allerede i prosjektet (${existing.name})`;
  const open = new Set(Object.values(t.research_task).filter((x) => x.status === 'open' && t.task_scope[x.id]?.work_project_id === project_id).map((x) => x.id));
  const pending = Object.values(t.research_proposal).find((x) => x.decision === 'pending' && x.result_type === 'catalog_subject' && open.has(x.task_id)
    && (same((x.payload as CatalogSubjectPayload).name) || same((x.payload as CatalogSubjectPayload).identity?.official_name)));
  if (pending) return `«${c.name}» venter allerede som forslag (${pending.ref})`;
  return null;
}

// ---------- Omfangssjekk (skjema §7) ----------

export type ScopeOk = { result_type: ResultType; base_version_id: Id | null };

/**
 * Runs before every agent write and again inside approval.
 * Returns the stored result type (paint_plan or plan_revision) and the base version.
 */
export function checkScope(t: Tables, task_id: Id, p: { result_type: ProposalKind; payload: unknown }): ScopeOk {
  const task = must(t.research_task[task_id], 'Oppgaven');
  if (task.status !== 'open') throw new CommandError('Oppgaven er lukket');
  const scope = must(t.task_scope[task_id], 'Omfanget');
  const types = new Set(t.task_result_type.filter((r) => r.task_id === task_id).map((r) => r.result_type));

  // Library tasks (bit 7.4): only drafts for the library, never anything in a project.
  if (p.result_type === 'technique' || p.result_type === 'recipe') {
    if (scope.area_kind !== 'new_knowledge' || !scope.allow_new_knowledge || !types.has(p.result_type)) {
      throw new CommandError(p.result_type === 'technique' ? 'Oppgaven tillater ikke nye teknikker' : 'Oppgaven tillater ikke nye oppskrifter');
    }
    // An improvement task (bit 7.6): the draft is based on the technique as it is now.
    const target = libraryRevisionTarget(t, task_id);
    if (target && p.result_type === 'technique' && target.target_type === 'technique') {
      const tech = t.technique[target.target_id];
      if (!tech || tech.deleted_at) throw new CommandError('Teknikken som skal forbedres, finnes ikke lenger');
      return { result_type: 'technique', base_version_id: tech.updated_at };
    }
    // O-6: an improvement of a recipe.
    if (target && p.result_type === 'recipe' && target.target_type === 'recipe') {
      const recipe = t.recipe[target.target_id];
      if (!recipe || recipe.deleted_at) throw new CommandError('Oppskriften som skal forbedres, finnes ikke lenger');
      return { result_type: 'recipe', base_version_id: recipe.updated_at };
    }
    return { result_type: p.result_type, base_version_id: null };
  }
  if (scope.area_kind === 'new_knowledge') throw new CommandError('Oppgaven gjelder biblioteket og kan ikke endre prosjekter');

  const project = scope.work_project_id ? t.project[scope.work_project_id] : undefined;
  if (!project || project.deleted_at) throw new CommandError('Arbeidsprosjektet finnes ikke lenger');

  if (p.result_type === 'catalog_subject') {
    if (!types.has('catalog_subject')) throw new CommandError('Oppgaven tillater ikke nye miniatyrer');
    return { result_type: 'catalog_subject', base_version_id: null };
  }

  if (p.result_type === 'catalog_change') {
    if (!types.has('catalog_change')) throw new CommandError('Oppgaven tillater ikke endringer i katalogen');
    const ids = (p.payload as CatalogChangePayload).operations.flatMap((o) =>
      o.op === 'merge' ? o.subject_ids : o.op === 'create' ? [] : [o.subject_id]);
    for (const id of ids) {
      const s = t.miniature_subject[id];
      // Only miniatures in this task's project (skjema §7: no other project's ids).
      if (!s || s.deleted_at || s.project_id !== project.id) throw new CommandError('Endringen gjelder en miniatyr utenfor prosjektet eller en som er slettet');
    }
    return { result_type: 'catalog_change', base_version_id: null };
  }

  const payload = p.payload as PaintPlanPayload | ReferenceSelectionPayload;
  const subject = t.miniature_subject[payload.subject_id];
  // Payload may not carry another project's subject (skjema §7).
  if (!subject || subject.deleted_at || subject.project_id !== project.id) {
    throw new CommandError('Forslaget gjelder en miniatyr utenfor prosjektet');
  }
  // The workspace's plan task (and «Planen virker ikke», O-13) is about one miniature's plan only.
  const focus = scope.subject_focus;
  if (p.result_type === 'paint_plan' && focus?.kind === 'plan' && focus.subject_id !== subject.id) {
    throw new CommandError(`Oppgaven gjelder bare maleplanen for «${t.miniature_subject[focus.subject_id]?.name ?? 'miniatyren'}»`);
  }
  if (p.result_type === 'reference_selection') {
    // New source links on a subject inside the work project (datamodell v3 §12).
    if (!types.has('reference_selection')) throw new CommandError('Oppgaven tillater ikke bildeutvalg');
    return { result_type: 'reference_selection', base_version_id: null };
  }
  if (!subject.current_plan_version_id) {
    if (!types.has('paint_plan')) throw new CommandError('Oppgaven tillater ikke nye maleplaner');
    return { result_type: 'paint_plan', base_version_id: null };
  }
  // An approved plan exists: a new version, based on the version current now.
  // Inside the work project no opened target is needed (user decision, docs/ARKITEKTUR.md, «Agentens oppgaver»).
  if (!types.has('plan_revision')) throw new CommandError(`«${subject.name}» har en maleplan, og oppgaven tillater ikke nye versjoner`);
  const target = Object.values(t.task_revision_target).find(
    (r) => r.task_id === task_id && r.target_type === 'paint_plan' && r.target_id === subject.id,
  );
  return { result_type: 'plan_revision', base_version_id: target?.base_version_id ?? subject.current_plan_version_id };
}
