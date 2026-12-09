/** The agent's drafts for the library (bit 7.4, 7.6 and O-6): a technique or a recipe, new or improved, and the paints they name. R-5: moved from research-commands.ts. */
import { CommandError } from '../domain/commands';
import { newId, now } from '../domain/ids';
import { productKey, recipeProductRefs, variantsText } from '../domain/agent';
import { matchProduct } from '../domain/paints';
import { guessKind } from '../domain/paint-import';
import type { KnowledgeImage, ProductRef, RecipePayload, SourceRead, SourceRef, TechniquePayload } from '../domain/agent';
import type { Id, ResearchProposal, Tables } from '../domain/types';
import { addSourceLayers, sourceFor } from './images-tx';
import { must, recordBy } from './tx-helpers';
import { insertProduct, insertRecipe, insertTechnique } from './rows';
import type { Who } from './tx-helpers';

/**
 * A library task may add summaries only to sources it found itself, or to sources
 * already linked to the library. Sources of a game are left untouched (grunnregel 1 for agentens frihet).
 */
export function libraryMayWrite(t: Tables, task_id: Id, url: string): boolean {
  const s = Object.values(t.source).find((x) => !x.deleted_at && x.url === url);
  if (!s) return false;
  if (s.created_by_task_id === task_id) return true;
  return Object.values(t.source_link).some((l) => !l.deleted_at && l.source_id === s.id && (l.target_type === 'technique' || l.target_type === 'recipe'));
}

/** Links the draft's sources to the new technique or recipe (use = method), with the agent's summaries. */
export function linkMethodSources(t: Tables, ws: Id, target_type: 'technique' | 'recipe', target_id: Id, sources: SourceRef[], read: SourceRead[] | undefined, who: Who) {
  const linked = new Set<string>();
  // Decided before linking: a page that already belongs to a game keeps its content (grunnregel 1 for agentens frihet).
  const writable = new Set((read ?? []).map((r) => r.url).filter((url) =>
    !Object.values(t.source).some((x) => !x.deleted_at && x.url === url) || libraryMayWrite(t, who.task_id ?? '', url)));
  for (const s of sources) {
    if (linked.has(s.url)) continue;
    linked.add(s.url);
    const source_id = sourceFor(t, ws, { url: s.url, title: s.title, creator: s.author, kind: 'article' }, who.task_id ?? null, (tt, id, a) => recordBy(t, ws, tt, id, a, who));
    const id = newId();
    t.source_link[id] = { id, source_id, target_type, target_id, use: 'method', layer_id: null, deleted_at: null };
    recordBy(t, ws, 'source_link', id, 'attach', who);
  }
  // Summaries only for the pages that are now linked to the library.
  addSourceLayers(t, (read ?? []).filter((r) => linked.has(r.url) && writable.has(r.url)));
}

export function chosenImages(images: KnowledgeImage[] | undefined, chosen: string[] | undefined): KnowledgeImage[] {
  return (images ?? []).filter((i) => !chosen || chosen.includes(i.image_url));
}

/** The technique (bit 7.6) or recipe (O-6) an improvement task is about, if any. */
export function libraryRevisionTarget(t: Tables, task_id: Id) {
  return Object.values(t.task_revision_target).find((r) => r.task_id === task_id && (r.target_type === 'technique' || r.target_type === 'recipe'));
}

/**
 * Writes an approved improvement into the technique (no versions, brukerbeslutning 11.11.2026).
 * Refuses when the technique was changed after the draft was made; nothing is overwritten then.
 * Status and experiences stay. New sources are added; existing ones stay.
 */
export function reviseTechnique(t: Tables, ws: Id, p: ResearchProposal, technique_id: Id, primary: number | undefined, who: Who): Id {
  const tech = must(t.technique[technique_id], 'Teknikken');
  if (tech.deleted_at) throw new CommandError('Teknikken er slettet');
  if (tech.updated_at !== p.base_version_id) {
    throw new CommandError('Teknikken er endret etter at forslaget ble laget. Be agenten om et nytt forslag.');
  }
  const x = p.payload as TechniquePayload;
  Object.assign(tech, {
    name: x.name, tags: x.tags, desired_result: x.desired_result, use_area: x.use_area, materials: x.materials,
    variants: variantsText(x.comparison, primary) ?? x.variants, risk_note: x.risk_note,
    evidence: p.evidence, uncertainty: p.uncertainty, updated_at: now(),
  });
  for (const st of Object.values(t.technique_step)) if (st.technique_id === technique_id) delete t.technique_step[st.id];
  x.steps.forEach((st, position) => {
    const sid = newId();
    t.technique_step[sid] = { id: sid, technique_id, position, title: st.title, instruction: st.instruction, basis: st.basis };
  });
  recordBy(t, ws, 'technique', technique_id, 'update', who);
  // Only sources not already linked to the technique.
  const linked = new Set(Object.values(t.source_link)
    .filter((l) => !l.deleted_at && l.target_type === 'technique' && l.target_id === technique_id)
    .map((l) => t.source[l.source_id]?.url));
  linkMethodSources(t, ws, 'technique', technique_id, x.sources.filter((s) => !linked.has(s.url)), x.sources_read, who);
  return technique_id;
}

export function approveTechnique(t: Tables, ws: Id, p: ResearchProposal, primary: number | undefined, who: Who): Id {
  const x = p.payload as TechniquePayload;
  // The compared variants, with the user's choice first, replace the agent's free text.
  const variants = variantsText(x.comparison, primary) ?? x.variants;
  const taken = new Set(Object.values(t.technique).filter((r) => !r.deleted_at).map((r) => r.name.toLowerCase()));
  const { id } = insertTechnique(t, ws, {
    name: taken.has(x.name.toLowerCase()) ? `${x.name} (ny)` : x.name, tags: x.tags, status: 'draft',
    desired_result: x.desired_result, use_area: x.use_area, materials: x.materials, variants, risk_note: x.risk_note,
    evidence: p.evidence, uncertainty: p.uncertainty,
  }, who);
  x.steps.forEach((st, position) => {
    const sid = newId();
    t.technique_step[sid] = { id: sid, technique_id: id, position, title: st.title, instruction: st.instruction, basis: st.basis };
  });
  linkMethodSources(t, ws, 'technique', id, x.sources, x.sources_read, who);
  return id;
}

/**
 * Writes an approved improvement into the recipe (O-6), like reviseTechnique: refused when the recipe
 * was changed after the draft was made. The colour sequence and the steps are replaced; status,
 * pictures and existing sources stay. Plan steps that use the recipe keep pointing to it.
 */
export function reviseRecipe(t: Tables, ws: Id, p: ResearchProposal, recipe_id: Id, choices: Record<string, Id | 'create'>, primary: number | undefined, who: Who): Id {
  const recipe = must(t.recipe[recipe_id], 'Oppskriften');
  if (recipe.deleted_at) throw new CommandError('Oppskriften er slettet');
  if (recipe.updated_at !== p.base_version_id) {
    throw new CommandError('Oppskriften er endret etter at forslaget ble laget. Be agenten om et nytt forslag.');
  }
  const x = p.payload as RecipePayload;
  const variants = variantsText(x.comparison, primary);
  const note = [x.note, variants ? `Varianter:\n${variants}` : null].filter(Boolean).join('\n\n') || null;
  const products = resolveProducts(t, ws, recipeProductRefs(x), choices, who);
  Object.assign(recipe, { name: x.name, tags: x.tags, effect: x.effect, note, evidence: p.evidence, uncertainty: p.uncertainty, updated_at: now() });
  for (const r of Object.values(t.recipe_paint)) if (r.recipe_id === recipe_id) delete t.recipe_paint[r.id];
  for (const s of Object.values(t.recipe_step)) if (s.recipe_id === recipe_id) delete t.recipe_step[s.id];
  writeRecipeRows(t, recipe_id, x, products);
  recordBy(t, ws, 'recipe', recipe_id, 'update', who);
  const linked = new Set(Object.values(t.source_link)
    .filter((l) => !l.deleted_at && l.target_type === 'recipe' && l.target_id === recipe_id)
    .map((l) => t.source[l.source_id]?.url));
  linkMethodSources(t, ws, 'recipe', recipe_id, x.sources.filter((s) => !linked.has(s.url)), x.sources_read, who);
  return recipe_id;
}

/** The colour sequence and steps of a recipe from a draft. */
export function writeRecipeRows(t: Tables, recipe_id: Id, x: RecipePayload, products: Record<string, Id>): void {
  const paintIds = x.paints.map((pe, position) => {
    const pid = newId();
    t.recipe_paint[pid] = { id: pid, recipe_id, position, product_id: products[productKey(pe.product)]!, role: pe.role, note: pe.note };
    return pid;
  });
  x.steps.forEach((st, position) => {
    const sid = newId();
    const tech = st.technique_id ? t.technique[st.technique_id] : undefined;
    t.recipe_step[sid] = {
      id: sid, recipe_id, position, instruction: st.instruction,
      paint_ids: st.paints.map((i) => paintIds[i]).filter((v): v is Id => !!v),
      technique_id: tech && !tech.deleted_at ? tech.id : null,
    };
  });
}

export function approveRecipe(t: Tables, ws: Id, p: ResearchProposal, choices: Record<string, Id | 'create'>, primary: number | undefined, who: Who): Id {
  const x = p.payload as RecipePayload;
  // A recipe has no variants field: the compared variants go into the note.
  const variants = variantsText(x.comparison, primary);
  const note = [x.note, variants ? `Varianter:\n${variants}` : null].filter(Boolean).join('\n\n') || null;
  const products = resolveProducts(t, ws, recipeProductRefs(x), choices, who);
  const taken = new Set(Object.values(t.recipe).filter((r) => !r.deleted_at).map((r) => r.name.toLowerCase()));
  const { id } = insertRecipe(t, ws, {
    name: taken.has(x.name.toLowerCase()) ? `${x.name} (ny)` : x.name, tags: x.tags, status: 'draft',
    effect: x.effect, note, evidence: p.evidence, uncertainty: p.uncertainty,
  }, who);
  writeRecipeRows(t, id, x, products);
  linkMethodSources(t, ws, 'recipe', id, x.sources, x.sources_read, who);
  return id;
}

/** Every product must be an existing id, an unambiguous match, or created by the user here (skjema §8 step 3). */
export function resolveProducts(t: Tables, ws: Id, refs: ProductRef[], choices: Record<string, Id | 'create'>, who: Who): Record<string, Id> {
  const out: Record<string, Id> = {};
  const missing: string[] = [];
  for (const ref of refs) {
    const key = productKey(ref);
    const choice = choices[key];
    if (choice === 'create') {
      // The user chose to create it; the colour is the agent's estimate, and the type is read from the range.
      out[key] = insertProduct(t, ws, {
        manufacturer: ref.manufacturer, range_name: ref.range, name: ref.name,
        product_kind: ref.range ? guessKind(ref.range) : 'other', swatch_hex: ref.hex, swatch_estimated: true,
      }, { ...who, initiated_by: 'user' }).id;
    } else if (choice) {
      if (!t.paint_product[choice] || t.paint_product[choice]!.deleted_at) throw new CommandError(`Valgt produkt for «${ref.name}» finnes ikke`);
      out[key] = choice;
    } else {
      const m = matchProduct(t, ref);
      if (m) out[key] = m.id;
      else missing.push(ref.name);
    }
  }
  if (missing.length) throw new CommandError(`Velg eller opprett produkt for: ${missing.join(', ')}`);
  return out;
}
