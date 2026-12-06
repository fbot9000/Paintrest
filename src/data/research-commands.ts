/**
 * The user's commands for agent research: tasks, turns and approval of proposals (skjema §8).
 * What the agent may write is in agent-commands.ts, the scope check in research-scope.ts, and the
 * library drafts in research-library.ts. R-5: split up.
 */
import { CommandError } from '../domain/commands';
import { newId, now } from '../domain/ids';
import { describeOps, planProductRefs, productKey, proposalTitle } from '../domain/agent';
import { matchProduct } from '../domain/paints';
import type { CatalogChangePayload, CatalogSubjectPayload, KnowledgeImage, PaintPlanPayload, PaletteItem, ProposalKind, ReferenceSelectionPayload, SourceRef, SubjectFields } from '../domain/agent';
import type { ApproveOptions, ResearchCommands } from '../domain/research';
import type { ChangeAction, Id, MiniatureSubject, PaintChoice, ResearchProposal, RowPatch, Tables, Uncertainty } from '../domain/types';
import { attachedExpansions } from '../domain/views';
import { openImages, pendingImageProposals, savedImageUrls } from '../domain/review';
import { cleanPlanPayload, openDeviations } from '../domain/plan-versions';
import { writePlanVersion } from './plan-version';
import type { Store } from './store';
import { revertPatches } from './store';
import { addSourceLayers, attachImages, attachImagesTo, downloadImages, setCover, sourceFor } from './images-tx';
import type { Downloaded } from './images-tx';
import { must, recordBy } from './tx-helpers';
import { insertPaletteEntry, insertSubject } from './rows';
import type { Who } from './tx-helpers';
import { chosenImages, libraryRevisionTarget, reviseTechnique, approveTechnique, reviseRecipe, approveRecipe, resolveProducts } from './research-library';
import { IMPLEMENTED_TYPES, GAME_TYPES, checkScope } from './research-scope';

const PAINT_CHOICES: PaintChoice[] = ['both', 'owned', 'best'];

export interface ResearchDeps {
  /** Downloads an image found by the agent (through the server, which checks the address). */
  fetchImage?: (url: string) => Promise<Blob>;
}

export function createResearchCommands(store: Store, deps: ResearchDeps = {}): ResearchCommands {
  const tx = store.transaction.bind(store);

  /** «Forkast» on single pictures: kept in the proposal as set aside, so it can be undone. */
  const setAside = (project_id: Id, urls: string[], aside: boolean) => {
    tx((t, ws) => {
      const who: Who = { initiated_by: 'user', task_id: null };
      // Taking pictures back (also undoing «legg på») reopens a proposal that closed because they were its last.
      const proposals = Object.values(t.research_proposal).filter((p) => p.result_type === 'reference_selection'
        && t.task_scope[p.task_id]?.work_project_id === project_id && t.research_task[p.task_id]?.status === 'open'
        && (p.decision === 'pending' || (!aside && p.closed_by === 'images')));
      for (const p of proposals) {
        const pl = p.payload as ReferenceSelectionPayload;
        if (!pl.images.some((i) => urls.includes(i.image_url))) continue;
        const before = new Set(pl.dismissed ?? []);
        for (const u of urls) { if (aside) before.add(u); else before.delete(u); }
        pl.dismissed = [...before];
        if (!aside && p.closed_by === 'images') { p.decision = 'pending'; p.closed_by = null; }
        p.updated_at = now();
        recordBy(t, ws, 'research_proposal', p.id, 'update', { ...who, task_id: p.task_id, proposal_id: p.id });
      }
      settleImageProposals(t, ws, project_id);
    });
  };

  return {
    async startTask(project_id, focus) {
      return tx((t, ws) => {
        const p = must(t.project[project_id], 'Prosjektet');
        if (p.deleted_at) throw new CommandError('Prosjektet er slettet');
        const game = focus === 'game';
        if (focus && focus !== 'game' && t.miniature_subject[focus.subject_id]?.project_id !== project_id) throw new CommandError('Miniatyren hører til et annet prosjekt');
        const id = newId();
        t.research_task[id] = { id, workspace_id: ws, status: 'open', created_at: now() };
        // System sets scope and result types in the same transaction (skjema §7).
        t.task_scope[id] = { task_id: id, area_kind: 'new_project', work_project_id: project_id, allow_new_knowledge: false,
          ...(game ? { game_focus: true } : focus ? { subject_focus: { ...focus } } : {}) };
        // The game survey proposes pictures and missing miniatures; it never changes existing ones or the plans.
        for (const result_type of game ? GAME_TYPES : IMPLEMENTED_TYPES) t.task_result_type.push({ task_id: id, result_type });
        recordBy(t, ws, 'research_task', id, 'create', { initiated_by: 'user', task_id: id });
        return id;
      });
    },

    async startKnowledgeTask(target, opts = {}) {
      if (target !== 'technique' && target !== 'recipe' && target !== 'image') throw new CommandError('Ukjent researchtype');
      const choice = opts.paint_choice ?? null;
      if (choice && !PAINT_CHOICES.includes(choice)) throw new CommandError('Ukjent malingsvalg');
      const images = opts.image_file_ids ?? [];
      if (target === 'image' && (images.length < 1 || images.length > 4)) throw new CommandError('Legg ved 1–4 bilder');
      return tx((t, ws) => {
        for (const f of images) {
          const file = t.stored_file[f];
          if (!file || file.deleted_at) throw new CommandError('Bildet finnes ikke');
        }
        const id = newId();
        t.research_task[id] = { id, workspace_id: ws, status: 'open', created_at: now() };
        t.task_scope[id] = {
          task_id: id, area_kind: 'new_knowledge', work_project_id: null, allow_new_knowledge: true,
          // Recipes choose paints; the user picks this on the start screen.
          ...(target !== 'technique' ? { paint_choice: choice ?? 'both' } : {}),
          ...(target === 'image' ? { image_file_ids: images } : {}),
        };
        // From a picture: both recipes and the techniques they need.
        for (const result_type of target === 'image' ? ['recipe', 'technique'] as const : [target]) {
          t.task_result_type.push({ task_id: id, result_type });
        }
        recordBy(t, ws, 'research_task', id, 'create', { initiated_by: 'user', task_id: id });
        return id;
      });
    },

    async setPaintChoice(task_id, choice) {
      if (!PAINT_CHOICES.includes(choice)) throw new CommandError('Ukjent malingsvalg');
      tx((t, ws) => {
        const scope = must(t.task_scope[task_id], 'Oppgaven');
        if (scope.area_kind !== 'new_knowledge') throw new CommandError('Malingsvalget gjelder research til biblioteket');
        scope.paint_choice = choice;
        recordBy(t, ws, 'task_scope', task_id, 'update', { initiated_by: 'user', task_id });
      });
    },

    async startTechniqueRevision(technique_id) {
      return tx((t, ws) => {
        const tech = must(t.technique[technique_id], 'Teknikken');
        if (tech.deleted_at) throw new CommandError('Teknikken er slettet');
        const id = newId();
        t.research_task[id] = { id, workspace_id: ws, status: 'open', created_at: now() };
        t.task_scope[id] = { task_id: id, area_kind: 'new_knowledge', work_project_id: null, allow_new_knowledge: true };
        t.task_result_type.push({ task_id: id, result_type: 'technique' });
        const rid = newId();
        t.task_revision_target[rid] = { id: rid, task_id: id, target_type: 'technique', target_id: technique_id, base_version_id: tech.updated_at, opened_at: now() };
        recordBy(t, ws, 'research_task', id, 'create', { initiated_by: 'user', task_id: id });
        return id;
      });
    },

    async startRecipeRevision(recipe_id) {
      return tx((t, ws) => {
        const recipe = must(t.recipe[recipe_id], 'Oppskriften');
        if (recipe.deleted_at) throw new CommandError('Oppskriften er slettet');
        const id = newId();
        t.research_task[id] = { id, workspace_id: ws, status: 'open', created_at: now() };
        t.task_scope[id] = { task_id: id, area_kind: 'new_knowledge', work_project_id: null, allow_new_knowledge: true };
        t.task_result_type.push({ task_id: id, result_type: 'recipe' });
        const rid = newId();
        t.task_revision_target[rid] = { id: rid, task_id: id, target_type: 'recipe', target_id: recipe_id, base_version_id: recipe.updated_at, opened_at: now() };
        recordBy(t, ws, 'research_task', id, 'create', { initiated_by: 'user', task_id: id });
        return id;
      });
    },

    async closeTask(task_id) {
      tx((t, ws) => {
        must(t.research_task[task_id], 'Oppgaven').status = 'closed';
        recordBy(t, ws, 'research_task', task_id, 'update', { initiated_by: 'user', task_id });
      });
    },

    async addUserMessage(task_id, body) {
      return tx((t) => {
        const task = must(t.research_task[task_id], 'Oppgaven');
        if (task.status !== 'open') throw new CommandError('Oppgaven er lukket');
        if (!body.trim()) throw new CommandError('Skriv en melding');
        const id = newId();
        t.research_message[id] = { id, task_id, role: 'user', body: body.trim(), created_at: now() };
        return id;
      });
    },

    async syncResultTypes(task_id) {
      if (!store.getTables().research_task[task_id]) return;
      const wanted = store.getTables().task_scope[task_id]?.game_focus ? GAME_TYPES : IMPLEMENTED_TYPES;
      const missing = wanted.filter((rt) => !store.getTables().task_result_type.some((r) => r.task_id === task_id && r.result_type === rt));
      if (!missing.length) return;
      tx((t, ws) => {
        const task = must(t.research_task[task_id], 'Oppgaven');
        if (task.status !== 'open' || t.task_scope[task_id]?.area_kind !== 'new_project') return;
        for (const result_type of missing) t.task_result_type.push({ task_id, result_type });
        recordBy(t, ws, 'task_result_type', task_id, 'update', { initiated_by: 'user', task_id });
      });
    },

    async openRevisionTarget(task_id, subject_id) {
      tx((t, ws) => {
        const scope = must(t.task_scope[task_id], 'Omfanget');
        const s = must(t.miniature_subject[subject_id], 'Miniatyren');
        if (s.project_id !== scope.work_project_id) throw new CommandError('Miniatyren hører til et annet prosjekt');
        if (!s.current_plan_version_id) throw new CommandError('Miniatyren har ingen maleplan å revidere');
        const existing = Object.values(t.task_revision_target).find(
          (r) => r.task_id === task_id && r.target_type === 'paint_plan' && r.target_id === subject_id,
        );
        if (existing) {
          existing.base_version_id = s.current_plan_version_id;
          existing.opened_at = now();
        } else {
          const id = newId();
          t.task_revision_target[id] = {
            id, task_id, target_type: 'paint_plan', target_id: subject_id,
            base_version_id: s.current_plan_version_id, opened_at: now(),
          };
        }
        if (!t.task_result_type.some((r) => r.task_id === task_id && r.result_type === 'plan_revision')) {
          t.task_result_type.push({ task_id, result_type: 'plan_revision' });
        }
        recordBy(t, ws, 'task_revision_target', subject_id, 'create', { initiated_by: 'user', task_id });
      });
    },

    async editCatalogProposal(proposal_id, payload) {
      tx((t) => {
        const p = must(t.research_proposal[proposal_id], 'Forslaget');
        if (p.decision !== 'pending' || p.result_type !== 'catalog_subject') throw new CommandError('Forslaget kan ikke endres');
        if (!payload.name.trim()) throw new CommandError('Navnet kan ikke være tomt');
        p.payload = {
          ...payload,
          name: payload.name.trim(),
          physical_count: payload.grouping === 'single' ? 1 : Math.max(1, Math.round(payload.physical_count)),
        };
        p.updated_at = now();
      });
    },

    async editPlanProposal(proposal_id, payload) {
      tx((t) => {
        const p = must(t.research_proposal[proposal_id], 'Forslaget');
        if (p.decision !== 'pending' || (p.result_type !== 'paint_plan' && p.result_type !== 'plan_revision')) throw new CommandError('Forslaget kan ikke endres');
        const before = p.payload as PaintPlanPayload;
        // The subject and task cannot be changed by curation; only content.
        if (payload.subject_id !== before.subject_id) throw new CommandError('Miniatyren kan ikke byttes');
        let cleaned: PaintPlanPayload;
        try { cleaned = cleanPlanPayload(payload); } catch (e) { throw new CommandError((e as Error).message); }
        p.payload = { ...before, ...payload, elements: cleaned.elements };
        p.updated_at = now();
      });
    },

    async approveProposal(proposal_id, opts: ApproveOptions = {}) {
      try {
        const files = await downloadSelected(store, deps, proposal_id, opts);
        tx((t, ws) => approve(t, ws, proposal_id, opts, files));
      } catch (e) {
        const message = e instanceof Error ? e.message : String(e);
        tx((t) => {
          const p = t.research_proposal[proposal_id];
          if (p) p.last_error = message;
        });
        throw e;
      }
    },

    async applyAgentChanges(task_id, proposal_ids) {
      const applied: Id[] = [];
      const kept: { id: Id; reason: string }[] = [];
      const patches: RowPatch[] = [];
      const summary: string[] = [];
      for (const id of proposal_ids) {
        const t = store.getTables();
        const p = t.research_proposal[id];
        if (!p || p.decision !== 'pending' || p.task_id !== task_id) continue;
        const why = needsUser(t, p);
        if (why) { kept.push({ id, reason: why }); continue; }
        // Described before applying, so renamed or split miniatures read as they were.
        const lines = p.result_type === 'catalog_change'
          ? describeOps(t, (p.payload as CatalogChangePayload).operations)
          : [proposalTitle(t, p.result_type, p.payload)];
        try {
          const r = store.transactionWithDiff((tt, ws) => approve(tt, ws, id, {}));
          patches.push(...r.patches);
          applied.push(id);
          summary.push(...lines);
        } catch (e) {
          const message = e instanceof Error ? e.message : String(e);
          tx((tt) => { const x = tt.research_proposal[id]; if (x) x.last_error = message; });
          kept.push({ id, reason: message });
        }
      }
      if (!applied.length) return { change_set_id: null, applied, kept_as_proposal: kept };
      const change_set_id = newId();
      tx((t) => {
        t.agent_change_set[change_set_id] = { id: change_set_id, task_id, created_at: now(), summary, proposal_ids: applied, patches, undone_at: null };
        for (const id of applied) { const x = t.research_proposal[id]; if (x) x.change_set_id = change_set_id; }
      });
      return { change_set_id, applied, kept_as_proposal: kept };
    },

    async undoChangeSet(change_set_id) {
      tx((t, ws) => {
        const cs = must(t.agent_change_set[change_set_id], 'Endringen');
        if (cs.undone_at) throw new CommandError('Endringen er allerede angret');
        const { conflicts } = revertPatches(t, cs.patches);
        if (conflicts.length) {
          const what = [...new Set(conflicts.map((c) => TABLE_LABEL[c.table] ?? c.table))].join(', ');
          throw new CommandError(`Kan ikke angre: ${what} er endret etter at agenten gjorde dette. Endre tilbake for hånd, eller be agenten om å rette det.`);
        }
        cs.undone_at = now();
        for (const id of cs.proposal_ids) {
          const p = t.research_proposal[id];
          if (p) { p.decision = 'rejected'; p.last_error = 'Angret'; p.updated_at = now(); }
        }
        recordBy(t, ws, 'agent_change_set', change_set_id, 'undo', { initiated_by: 'user', task_id: cs.task_id });
      });
    },

    async placeImages(subject_id, images, opts = {}) {
      if (!images.length) throw new CommandError('Velg minst ett bilde');
      const files = await downloadImages(store, deps.fetchImage, images);
      return tx((t, ws) => {
        const s = must(t.miniature_subject[subject_id], 'Miniatyren');
        if (s.deleted_at) throw new CommandError('Miniatyren er slettet');
        const who: Who = { initiated_by: 'user', task_id: null };
        const log = (tt: string, id: Id, a: ChangeAction) => recordBy(t, ws, tt, id, a, who);
        const assets = attachImages(t, ws, subject_id, images, files, null, log);
        // The agent's summaries of the pages the pictures came from go with them.
        const pages = new Set(images.map((i) => i.page_url));
        addSourceLayers(t, pendingImageProposals(t, s.project_id).flatMap((p) => ((p.payload as ReferenceSelectionPayload).sources_read ?? []).filter((x) => pages.has(x.url))), s.project_id);
        const cover = opts.cover_image_url ?? (opts.auto_cover && !s.official_asset_id ? images[0]!.image_url : undefined);
        if (cover && assets[cover]) setCover(t, subject_id, assets[cover]!, log);
        log('miniature_subject', subject_id, 'update');
        settleImageProposals(t, ws, s.project_id);
        return assets;
      });
    },

    async dismissImages(project_id, image_urls) {
      setAside(project_id, image_urls, true);
    },

    async restoreImages(project_id, image_urls) {
      setAside(project_id, image_urls, false);
    },

    async rejectProposal(proposal_id) {
      tx((t, ws) => {
        const p = must(t.research_proposal[proposal_id], 'Forslaget');
        if (p.decision !== 'pending') throw new CommandError('Forslaget er allerede behandlet');
        p.decision = 'rejected';
        p.updated_at = now();
        recordBy(t, ws, 'research_proposal', proposal_id, 'update', { initiated_by: 'user', task_id: p.task_id, proposal_id });
      });
    },
  };
}

const TABLE_LABEL: Record<string, string> = {
  miniature_subject: 'miniatyrer', paint_plan_version: 'maleplaner', plan_element: 'maleplaner', plan_step: 'maleplaner',
  step_material: 'maleplaner', palette_entry: 'paletten', palette_entry_subject: 'paletten', project: 'prosjektet',
  source: 'kilder', source_link: 'kildelenker', source_asset: 'bilder', paint_product: 'malinger',
};

/** Why a proposal cannot be applied without the user (null when it can). */
function needsUser(t: Tables, p: ResearchProposal): string | null {
  if (p.result_type === 'reference_selection') return 'Bildeutvalg velger du selv';
  if (p.result_type === 'technique' || p.result_type === 'recipe') return 'Biblioteket endres bare når du godkjenner';
  if (p.result_type === 'paint_plan' || p.result_type === 'plan_revision') {
    const missing = planProductRefs(p.payload as PaintPlanPayload).filter((r) => !matchProduct(t, r));
    if (missing.length) return `Malinger som ikke finnes i katalogen: ${missing.map((m) => m.name).join(', ')}`;
    // The user chooses which open deviations become part of the new version (beslutning 24.11.2026).
    const s = t.miniature_subject[(p.payload as PaintPlanPayload).subject_id];
    const open = s?.current_plan_version_id ? openDeviations(t, s.current_plan_version_id).length : 0;
    if (open) return `Planen har ${open} ${open === 1 ? 'notat' : 'notater'} fra malepulten. Du velger hvilke som skal bli en del av planen`;
  }
  return null;
}

/**
 * Image proposals are used picture by picture. One that has nothing left (every picture saved on a
 * miniature or set aside, and no videos or guides) is closed: approved when any of its pictures were
 * saved, otherwise rejected. `closed_by: 'images'` lets a set-aside picture taken back reopen it.
 */
function settleImageProposals(t: Tables, ws: Id, project_id: Id) {
  const saved = savedImageUrls(t, project_id);
  for (const p of pendingImageProposals(t, project_id)) {
    const pl = p.payload as ReferenceSelectionPayload;
    if (openImages(p, saved).length || pl.videos?.length || pl.guides?.length) continue;
    p.decision = pl.images.some((i) => saved.has(i.image_url)) ? 'approved' : 'rejected';
    p.closed_by = 'images';
    p.updated_at = now();
    recordBy(t, ws, 'research_proposal', p.id, 'update', { initiated_by: 'user', task_id: p.task_id, proposal_id: p.id });
  }
}

/** Godkjenning (skjema §8). One proposal, one transaction. */

/** Images are fetched before the transaction (see images-tx). */
async function downloadSelected(store: Store, deps: ResearchDeps, proposal_id: Id, opts: ApproveOptions): Promise<Downloaded> {
  const p = store.getTables().research_proposal[proposal_id];
  if (p && (p.result_type === 'technique' || p.result_type === 'recipe')) {
    // Library drafts: the example pictures the user kept (default: all). None is fine.
    const wanted = chosenImages((p.payload as { images?: KnowledgeImage[] }).images, opts.image_urls);
    return wanted.length ? downloadImages(store, deps.fetchImage, wanted) : {};
  }
  if (!p || p.result_type !== 'reference_selection') return {};
  const payload = p.payload as ReferenceSelectionPayload;
  const wanted = payload.images.filter((i) => !opts.image_urls || opts.image_urls.includes(i.image_url));
  if (!wanted.length) throw new CommandError('Velg minst ett bilde');
  return downloadImages(store, deps.fetchImage, wanted);
}

function linkEvidence(t: Tables, ws: Id, sources: SourceRef[], subject_id: Id, who: Who) {
  for (const s of sources) {
    const source_id = sourceFor(t, ws, { url: s.url, title: s.title, creator: s.author, kind: 'article' }, who.task_id ?? null, (tt, id, a) => recordBy(t, ws, tt, id, a, who));
    const id = newId();
    t.source_link[id] = { id, source_id, target_type: 'subject', target_id: subject_id, use: 'evidence', layer_id: null, deleted_at: null };
    recordBy(t, ws, 'source_link', id, 'attach', who);
  }
}

function approve(t: Tables, ws: Id, proposal_id: Id, opts: ApproveOptions, files: Downloaded = {}): void {
  const p = must(t.research_proposal[proposal_id], 'Forslaget');
  if (p.decision !== 'pending') throw new CommandError('Forslaget er allerede behandlet');
  const who: Who = { initiated_by: 'agent', task_id: p.task_id, proposal_id };
  const kind: ProposalKind = p.result_type === 'catalog_subject' || p.result_type === 'reference_selection' || p.result_type === 'catalog_change'
    || p.result_type === 'technique' || p.result_type === 'recipe' ? p.result_type : 'paint_plan';
  const scope = checkScope(t, p.task_id, { result_type: kind, payload: p.payload });

  if (kind === 'technique' || kind === 'recipe') {
    // The user approves the draft into the library; it starts as «utkast» and is edited freely after.
    const userWho: Who = { ...who, initiated_by: 'user' };
    const revision = libraryRevisionTarget(t, p.task_id);
    p.applied_target_id = revision && kind === 'technique' && revision.target_type === 'technique'
      ? reviseTechnique(t, ws, p, revision.target_id, opts.primary_variant, userWho)
      : revision && kind === 'recipe' && revision.target_type === 'recipe'
      ? reviseRecipe(t, ws, p, revision.target_id, opts.product_choices ?? {}, opts.primary_variant, userWho)
      : kind === 'technique'
      ? approveTechnique(t, ws, p, opts.primary_variant, userWho)
      : approveRecipe(t, ws, p, opts.product_choices ?? {}, opts.primary_variant, userWho);
    // Example pictures go with the technique or recipe (visual_reference), with their pages as sources.
    const images = chosenImages((p.payload as { images?: KnowledgeImage[] }).images, opts.image_urls);
    if (images.length) {
      attachImagesTo(t, ws, { type: kind, id: p.applied_target_id }, images.map((i) => ({
        image_url: i.image_url, page_url: i.page_url, page_title: i.page_title, site: i.site, creator: null, caption: i.caption, kind: null,
      })), files, p.task_id, (tt, id, a) => recordBy(t, ws, tt, id, a, userWho));
    }
    p.decision = 'approved';
    p.updated_at = now();
    p.last_error = null;
    recordBy(t, ws, 'research_proposal', proposal_id, 'update', userWho);
    return;
  }
  const project_id = t.task_scope[p.task_id]!.work_project_id!;

  if (kind === 'catalog_change') {
    applyCatalogChange(t, ws, project_id, p.payload as CatalogChangePayload, p.uncertainty, who);
  } else if (kind === 'catalog_subject') {
    const c = p.payload as CatalogSubjectPayload;
    const ex = c.expansion_name
      ? attachedExpansions(t, project_id).find((e) => e.name.trim().toLowerCase() === c.expansion_name!.trim().toLowerCase())
      : undefined;
    const { id } = insertSubject(t, ws, {
      project_id, expansion_id: ex?.id ?? null, name: c.name, grouping: c.grouping,
      physical_count: c.grouping === 'single' ? 1 : c.physical_count, category_label: c.category_label,
      count_basis: c.count_basis, grouping_basis: c.grouping_basis,
      uncertainty: [
        ...p.uncertainty,
        ...(c.expansion_name && !ex ? [{ path: 'expansion', reason: `Utvidelsen «${c.expansion_name}» er ikke med i prosjektet` }] : []),
      ],
    }, who);
    linkEvidence(t, ws, c.sources ?? [], id, who);
    // From a game survey: who the figure is (still to be confirmed), and the pages that probably show it.
    if (c.identity) t.miniature_subject[id]!.identity = { ...structuredClone(c.identity), status: 'proposed', found_by_task_id: p.task_id, updated_at: now() };
    for (const url of c.shown_on ?? []) {
      const src = Object.values(t.source).find((x) => !x.deleted_at && x.url === url);
      if (!src || Object.values(t.source_link).some((l) => l.source_id === src.id && l.target_type === 'subject' && l.target_id === id && l.use === 'evidence')) continue;
      const lid = newId();
      t.source_link[lid] = { id: lid, source_id: src.id, target_type: 'subject', target_id: id, use: 'evidence', layer_id: null, deleted_at: null, suggested_by_task_id: p.task_id };
      recordBy(t, ws, 'source_link', lid, 'attach', who);
    }
  } else if (kind === 'reference_selection') {
    const r = p.payload as ReferenceSelectionPayload;
    const s = t.miniature_subject[r.subject_id]!;
    const chosen = r.images.filter((i) => !opts.image_urls || opts.image_urls.includes(i.image_url));
    const assets = attachImages(t, ws, s.id, chosen, files, p.task_id, (tt, id, a) => recordBy(t, ws, tt, id, a, who));
    const keptPages = new Set(chosen.map((i) => i.page_url));
    addSourceLayers(t, (r.sources_read ?? []).filter((x) => keptPages.has(x.url)), project_id);
    const firstAsset = chosen[0] ? assets[chosen[0].image_url] : undefined;
    if (opts.cover_image_url && assets[opts.cover_image_url]) {
      setCover(t, s.id, assets[opts.cover_image_url]!, (tt, id, a) => recordBy(t, ws, tt, id, a, who));
      recordBy(t, ws, 'miniature_subject', s.id, 'update', { ...who, initiated_by: 'user' });
    } else if (opts.set_cover && firstAsset && !s.official_asset_id) {
      s.official_asset_id = firstAsset;
    }
  } else {
    const plan = p.payload as PaintPlanPayload;
    const s = t.miniature_subject[plan.subject_id]!;
    // Stale base: a newer version was approved meanwhile; it stays (skjema §8 step 4).
    if (scope.result_type === 'plan_revision' && s.current_plan_version_id !== p.base_version_id) {
      throw new CommandError('En nyere versjon av planen er lagret etter at forslaget ble laget. Be agenten om et nytt forslag.');
    }
    const products = resolveProducts(t, ws, planProductRefs(plan), opts.product_choices ?? {}, who);
    // Ticks, group counts and the deviations the user did not bake in follow (beslutning 24.11.2026).
    writePlanVersion(t, {
      subject: s, payload: plan, products, origin: 'proposal', baked: opts.baked_deviation_ids ?? [], ready: false,
      record: (tt, id, a, from, to) => recordBy(t, ws, tt, id, a, tt === 'local_deviation' ? { ...who, initiated_by: 'user' } : who, from, to),
    });
    addPalette(t, ws, project_id, s.id, plan.palette ?? [], products, who);
    for (const src of plan.sources ?? []) {
      const source_id = sourceFor(t, ws, { url: src.url, title: src.title, creator: src.author, kind: 'article' }, p.task_id, (tt, id, a) => recordBy(t, ws, tt, id, a, who));
      if (!Object.values(t.source_link).some((l) => !l.deleted_at && l.source_id === source_id && l.target_type === 'subject' && l.target_id === s.id && l.use === 'method')) {
        const id = newId();
        t.source_link[id] = { id, source_id, target_type: 'subject', target_id: s.id, use: 'method', layer_id: null, deleted_at: null };
        recordBy(t, ws, 'source_link', id, 'attach', who);
      }
    }
    addSourceLayers(t, plan.sources_read ?? [], project_id);
  }

  p.decision = 'approved';
  p.updated_at = now();
  p.last_error = null;
}

/**
 * Applies catalog operations in the same transaction as the approval.
 * Deletes are soft (restorable); split and merge create new miniatures and
 * soft-delete the originals, carrying the illustration over.
 */
function applyCatalogChange(t: Tables, ws: Id, project_id: Id, payload: CatalogChangePayload, uncertainty: Uncertainty[], who: Who) {
  const expansions = attachedExpansions(t, project_id);
  const expansionId = (name: string | null | undefined, fallback: Id | null): Id | null => {
    if (name === undefined) return fallback;
    if (name === null) return null;
    return expansions.find((e) => e.name.trim().toLowerCase() === name.trim().toLowerCase())?.id ?? fallback;
  };
  const apply = (s: MiniatureSubject, f: SubjectFields) => {
    if (f.name !== undefined) s.name = f.name;
    if (f.grouping !== undefined) s.grouping = f.grouping;
    if (f.physical_count !== undefined) s.physical_count = f.physical_count;
    if (f.expansion_name !== undefined) s.expansion_id = expansionId(f.expansion_name, s.expansion_id);
    if (f.category_label !== undefined) s.category_label = f.category_label;
    if (s.grouping === 'single') s.physical_count = 1;
    if (s.physical_count < 1) s.physical_count = 1;
    if (s.finished_count > s.physical_count) s.finished_count = s.physical_count;
  };
  const create = (f: SubjectFields & { name: string }, from?: MiniatureSubject): Id => {
    const s = insertSubject(t, ws, {
      project_id, expansion_id: from?.expansion_id ?? null, name: f.name,
      category_label: from?.category_label ?? null, official_asset_id: from?.official_asset_id ?? null,
      uncertainty: uncertainty.length ? uncertainty : null,
    }, who);
    apply(s, f);
    return s.id;
  };
  const remove = (s: MiniatureSubject) => {
    s.deleted_at = now();
    recordBy(t, ws, 'miniature_subject', s.id, 'delete', who);
  };
  for (const o of payload.operations) {
    if (o.op === 'create') { create(o.fields); continue; }
    if (o.op === 'merge') {
      const olds = o.subject_ids.map((id) => t.miniature_subject[id]!).filter((x) => !x.deleted_at);
      create(o.into, olds[0]);
      olds.forEach(remove);
      continue;
    }
    const s = t.miniature_subject[o.subject_id];
    if (!s || s.deleted_at) throw new CommandError('En miniatyr i endringen er allerede slettet');
    if (o.op === 'update') { apply(s, o.set); recordBy(t, ws, 'miniature_subject', s.id, 'update', who); }
    else if (o.op === 'delete') remove(s);
    else if (o.op === 'split') { o.into.forEach((f) => create(f, s)); remove(s); }
  }
}

/**
 * The miniature's palette (datamodell v3 §8): one palette entry per product,
 * scoped to this subject. Existing entries for the same product and subject
 * are kept; the project's content revision goes up when anything is added.
 */
function addPalette(t: Tables, ws: Id, project_id: Id, subject_id: Id, items: PaletteItem[], products: Record<string, Id>, who: Who) {
  let added = 0;
  for (const it of items) {
    const product_id = products[productKey(it.product)];
    if (!product_id) continue;
    const exists = Object.values(t.palette_entry).some((e) => !e.deleted_at && e.project_id === project_id && e.product_id === product_id
      && e.scope_kind === 'subjects' && t.palette_entry_subject.some((x) => x.palette_entry_id === e.id && x.subject_id === subject_id));
    if (exists) continue;
    insertPaletteEntry(t, ws, { project_id, subject_id, product_id, role_label: it.role_label, note: it.part }, who);
    added++;
  }
  if (added && t.project[project_id]) t.project[project_id]!.content_revision++;
}
