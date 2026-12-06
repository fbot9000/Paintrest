/** What the agent may read for a task: the context it gets, and the sources already known (datamodell v3 §12 «Lesing»). R-5: moved from agent.ts. */
import type { Id, ResultType, Tables } from './types';
import { attachedExpansions, liveSubjects, ownershipOf } from './views';
import { describeDeviation, deviationPlace, openDeviations } from './plan-versions';
import { proposalTitle, fullName } from './agent';

export interface AgentContext {
  /** Sent to the model as JSON. */
  data: Record<string, unknown>;
  subjectRefs: Record<string, Id>;
  /** Library tasks: the short refs (T1, T2 …) shown for techniques. */
  techniqueRefs?: Record<string, Id>;
  allowedTypes: ResultType[];
}

/** What the agent may read for this task (datamodell v3 §12 «Lesing»). */
export function buildAgentContext(t: Tables, task_id: Id): AgentContext {
  const scope = t.task_scope[task_id];
  const project = scope?.work_project_id ? t.project[scope.work_project_id] : undefined;
  const game = project ? t.game[project.game_id] : undefined;
  const allowedTypes = t.task_result_type.filter((r) => r.task_id === task_id).map((r) => r.result_type);
  if (scope?.area_kind === 'new_knowledge') return knowledgeContext(t, task_id, allowedTypes);
  if (!project || !game) return { data: {}, subjectRefs: {}, allowedTypes };

  const subjects = liveSubjects(t, project.id);
  const subjectRefs: Record<string, Id> = {};
  const expansions = attachedExpansions(t, project.id);

  const subjectData = subjects.map((s, i) => {
    const ref = `M${i + 1}`;
    subjectRefs[ref] = s.id;
    const pv = s.current_plan_version_id ? t.paint_plan_version[s.current_plan_version_id] : undefined;
    const elements = pv ? Object.values(t.plan_element).filter((e) => e.plan_version_id === pv.id).sort((a, b) => a.position - b.position) : [];
    return {
      ref,
      name: s.name,
      grouping: s.grouping,
      physical_count: s.physical_count,
      expansion: expansions.find((e) => e.id === s.expansion_id)?.name ?? null,
      category: s.category_label,
      // Who the figure is, from an image hunt; «confirmed» means the user said it is right.
      ...(s.identity ? { identity: {
        status: s.identity.status, official_name: s.identity.official_name, aliases: s.identity.aliases,
        edition: s.identity.edition, description: s.identity.description,
      } } : {}),
      reference_images: Object.values(t.source_link).filter((l) => !l.deleted_at && l.target_type === 'subject' && l.target_id === s.id && l.use === 'visual_reference').length
        + (s.official_asset_id ? 1 : 0),
      plan: pv
        ? {
            version: pv.version_number,
            elements: elements.map((e) => ({
              kind: e.kind,
              name: e.name,
              steps: Object.values(t.plan_step).filter((st) => st.element_id === e.id).sort((a, b) => a.position - b.position).map((st) => ({
                instruction: st.instruction,
                materials: Object.values(t.step_material).filter((m) => m.step_id === st.id).map((m) => {
                  const p = t.paint_product[m.product_id];
                  return { product: p ? fullName(p) : '?', role: m.role };
                }),
                // O-2: the technique and recipe from the library the step uses.
                ...(st.technique_version_id && t.technique[st.technique_version_id] ? { technique: t.technique[st.technique_version_id]!.name } : {}),
                ...(st.recipe_version_id && t.recipe[st.recipe_version_id] ? { recipe: t.recipe[st.recipe_version_id]!.name } : {}),
              })),
            })),
            // What the user changed while painting (Painting Mode). A new version lets the user choose which become part of the plan.
            open_deviations: openDeviations(t, pv.id).map((d) => ({ where: deviationPlace(t, d), what: describeDeviation(t, d) })),
          }
        : null,
    };
  });

  const paints = Object.values(t.paint_product)
    .filter((p) => !p.deleted_at)
    .map((p) => ({ manufacturer: p.manufacturer, range: p.range_name, name: p.name, kind: p.product_kind, ownership: ownershipOf(t, p.id) }))
    .sort((a, b) => Number(b.ownership === 'owns') - Number(a.ownership === 'owns'))
    .slice(0, 300);

  const pending = Object.values(t.research_proposal)
    .filter((p) => p.task_id === task_id && p.decision === 'pending')
    .map((p) => ({ ref: p.ref, type: p.result_type, summary: proposalTitle(t, p.result_type, p.payload) }));

  return {
    subjectRefs,
    allowedTypes,
    data: {
      project: {
        game: game.primary_name,
        year: game.year_published,
        publishers: game.publishers,
        // The official website the user saved on the game page: a good first source for every run.
        ...(game.website_url ? { website: game.website_url } : {}),
        expansions_in_project: expansions.map((e) => e.name),
      },
      miniatures: subjectData,
      paints,
      your_pending_proposals: pending,
      // Which miniatures each page shows, and what it is good for, so no agent has to find it again.
      known_sources: knownSources(t, project.id).slice(0, 80).map((k) => {
        const refOf = (id: Id) => Object.entries(subjectRefs).find(([, sid]) => sid === id)?.[0];
        const confirmed = k.shows_confirmed.map(refOf).filter(Boolean);
        const suggested = k.shows_suggested.map(refOf).filter(Boolean);
        return {
          url: k.source.url, title: k.source.title, status: k.status, saved_images: k.asset_count,
          ...(k.source.role ? { role: k.source.role } : {}),
          ...(confirmed.length ? { shows_confirmed: confirmed } : {}),
          ...(suggested.length ? { shows_suggested: suggested } : {}),
          ...(k.summary ? { summary: k.summary.slice(0, 300) } : {}),
        };
      }),
    },
  };
}

/**
 * What the agent reads in a library task (bit 7.4): the library itself (to avoid
 * duplicates and to refer to techniques), the paint catalogue for recipes, its own
 * pending drafts, and sources already found for the library. No project data.
 */
export function knowledgeContext(t: Tables, task_id: Id, allowedTypes: ResultType[]): AgentContext {
  const techniqueRefs: Record<string, Id> = {};
  const techniques = Object.values(t.technique).filter((x) => !x.deleted_at)
    .sort((a, b) => a.name.localeCompare(b.name, 'nb'))
    .map((x, i) => {
      const ref = `T${i + 1}`;
      techniqueRefs[ref] = x.id;
      return { ref, name: x.name, tags: x.tags, desired_result: x.desired_result, materials: x.materials };
    });
  const recipes = Object.values(t.recipe).filter((x) => !x.deleted_at).map((x) => ({
    name: x.name, tags: x.tags, effect: x.effect,
    paints: Object.values(t.recipe_paint).filter((p) => p.recipe_id === x.id).sort((a, b) => a.position - b.position)
      .map((p) => { const pr = t.paint_product[p.product_id]; return pr ? fullName(pr) : '?'; }),
  }));
  const paints = Object.values(t.paint_product)
    .filter((p) => !p.deleted_at)
    .map((p) => ({ manufacturer: p.manufacturer, range: p.range_name, name: p.name, kind: p.product_kind, ownership: ownershipOf(t, p.id) }))
    .sort((a, b) => Number(b.ownership === 'owns') - Number(a.ownership === 'owns'))
    .slice(0, 300);
  const pending = Object.values(t.research_proposal)
    .filter((p) => p.task_id === task_id && p.decision === 'pending')
    .map((p) => ({ ref: p.ref, type: p.result_type, summary: proposalTitle(t, p.result_type, p.payload) }));
  // Improvement task (bit 7.6): the whole technique and what the user experienced with it.
  const target = Object.values(t.task_revision_target).find((r) => r.task_id === task_id && r.target_type === 'technique');
  const tech = target ? t.technique[target.target_id] : undefined;
  const revision = tech && !tech.deleted_at ? {
    name: tech.name, tags: tech.tags, status: tech.status, desired_result: tech.desired_result, use_area: tech.use_area,
    materials: tech.materials, variants: tech.variants, risk_note: tech.risk_note,
    steps: Object.values(t.technique_step).filter((st) => st.technique_id === tech.id).sort((a, b) => a.position - b.position)
      .map((st) => ({ title: st.title, instruction: st.instruction, basis: st.basis })),
    experiences: Object.values(t.technique_experience).filter((e) => e.technique_id === tech.id && !e.deleted_at)
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((e) => ({ outcome: e.outcome === 'worked' ? 'fungerte' : 'trenger justering', note: e.note, date: e.created_at.slice(0, 10),
        ...(e.subject_id && t.miniature_subject[e.subject_id] ? { miniature: t.miniature_subject[e.subject_id]!.name } : {}) })),
    sources: Object.values(t.source_link).filter((l) => !l.deleted_at && l.target_type === 'technique' && l.target_id === tech.id)
      .map((l) => t.source[l.source_id]).filter((x): x is NonNullable<typeof x> => !!x && !!x.url).map((x) => ({ url: x.url, title: x.title })),
  } : null;
  // Improvement of a recipe (O-6): the whole colour sequence with roles, the steps and the sources.
  const rtarget = Object.values(t.task_revision_target).find((r) => r.task_id === task_id && r.target_type === 'recipe');
  const recipe = rtarget ? t.recipe[rtarget.target_id] : undefined;
  const recipeRevision = recipe && !recipe.deleted_at ? (() => {
    const rows = Object.values(t.recipe_paint).filter((r) => r.recipe_id === recipe.id).sort((a, b) => a.position - b.position);
    const index = new Map(rows.map((r, i) => [r.id, i + 1]));
    return {
      name: recipe.name, tags: recipe.tags, status: recipe.status, effect: recipe.effect, note: recipe.note,
      paints: rows.flatMap((r) => {
        const p = t.paint_product[r.product_id];
        return p ? [{ product: { manufacturer: p.manufacturer, range: p.range_name, name: p.name }, role: r.role, note: r.note, ownership: ownershipOf(t, p.id) }] : [];
      }),
      steps: Object.values(t.recipe_step).filter((st) => st.recipe_id === recipe.id).sort((a, b) => a.position - b.position)
        .map((st) => ({ instruction: st.instruction, paints: st.paint_ids.map((id) => index.get(id)).filter((n): n is number => !!n) })),
      sources: Object.values(t.source_link).filter((l) => !l.deleted_at && l.target_type === 'recipe' && l.target_id === recipe.id)
        .map((l) => t.source[l.source_id]).filter((x): x is NonNullable<typeof x> => !!x && !!x.url).map((x) => ({ url: x.url, title: x.title })),
    };
  })() : null;
  return {
    subjectRefs: {},
    techniqueRefs,
    allowedTypes,
    data: {
      ...(revision ? { technique_to_improve: revision } : {}),
      ...(recipeRevision ? { recipe_to_improve: recipeRevision } : {}),
      ...(t.task_scope[task_id]?.paint_choice ? { paint_choice: t.task_scope[task_id]!.paint_choice } : {}),
      library: { techniques, recipes },
      paints,
      your_pending_proposals: pending,
      known_sources: libraryKnownSources(t).slice(0, 60).map((k) => ({
        url: k.source.url, title: k.source.title, status: k.status, ...(k.summary ? { summary: k.summary.slice(0, 300) } : {}),
      })),
    },
  };
}

/** Sources for the library: linked to a technique or recipe, or read in a library task. */
export function libraryKnownSources(t: Tables): KnownSource[] {
  const ids = new Set(Object.values(t.source_link)
    .filter((l) => !l.deleted_at && (l.target_type === 'technique' || l.target_type === 'recipe'))
    .map((l) => l.source_id));
  for (const s of Object.values(t.source)) {
    if (s.created_by_task_id && t.task_scope[s.created_by_task_id]?.area_kind === 'new_knowledge') ids.add(s.id);
  }
  return [...ids]
    .map((id) => t.source[id])
    .filter((x): x is NonNullable<typeof x> => !!x && !x.deleted_at && !!x.url)
    .map((source) => ({
      source,
      asset_count: 0,
      status: source.retention === 'kept' ? 'kept' as const : 'found' as const,
      summary: Object.values(t.source_layer).find((l) => l.source_id === source.id && l.layer === 'translation' && !l.deleted_at)?.body ?? null,
      // The library has no miniatures.
      shows_confirmed: [], shows_suggested: [],
    }))
    .sort((a, b) => Number(b.status === 'kept') - Number(a.status === 'kept'));
}

export interface KnownSource {
  source: import('./types').Source;
  asset_count: number;
  /** kept: the user saved images or evidence from it; found: the agent read it (draft). */
  status: 'kept' | 'found';
  summary: string | null;
  /** Miniatures the page shows: confirmed by the user (tag or approval), or suggested by a game survey. */
  shows_confirmed: Id[];
  shows_suggested: Id[];
}

/**
 * Web sources for this game: kept sources linked to the project or its
 * miniatures, and draft sources the agent read in this project's tasks.
 */
export function knownSources(t: Tables, project_id: Id): KnownSource[] {
  const subjectIds = new Set(Object.values(t.miniature_subject).filter((s) => s.project_id === project_id).map((s) => s.id));
  const ids = new Set(Object.values(t.source_link)
    .filter((l) => !l.deleted_at && ((l.target_type === 'subject' && subjectIds.has(l.target_id)) || (l.target_type === 'project' && l.target_id === project_id)))
    .map((l) => l.source_id));
  for (const s of Object.values(t.source)) {
    if (s.created_by_task_id && t.task_scope[s.created_by_task_id]?.work_project_id === project_id) ids.add(s.id);
  }
  return [...ids]
    .map((id) => t.source[id])
    .filter((x): x is NonNullable<typeof x> => !!x && !x.deleted_at && !!x.url)
    .map((source) => ({
      source,
      asset_count: Object.values(t.source_asset).filter((a) => a.source_id === source.id && !a.deleted_at).length,
      status: source.retention === 'kept' ? 'kept' as const : 'found' as const,
      summary: Object.values(t.source_layer).find((l) => l.source_id === source.id && l.layer === 'translation' && !l.deleted_at)?.body ?? null,
      ...showsOf(t, source.id, subjectIds),
    }))
    .sort((a, b) => Number(b.status === 'kept') - Number(a.status === 'kept') || b.asset_count - a.asset_count);
}

export function showsOf(t: Tables, source_id: Id, subjectIds: Set<Id>): { shows_confirmed: Id[]; shows_suggested: Id[] } {
  const links = Object.values(t.source_link).filter((l) => !l.deleted_at && l.source_id === source_id && l.target_type === 'subject' && l.use === 'evidence' && subjectIds.has(l.target_id)
    && !t.miniature_subject[l.target_id]?.deleted_at);
  const confirmed = [...new Set(links.filter((l) => !l.suggested_by_task_id).map((l) => l.target_id))];
  return { shows_confirmed: confirmed, shows_suggested: [...new Set(links.filter((l) => l.suggested_by_task_id && !confirmed.includes(l.target_id)).map((l) => l.target_id))] };
}
