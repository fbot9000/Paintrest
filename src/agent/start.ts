/**
 * Every agent mission is started from here (R-5): the image hunt, the paint plan and the game survey
 * from the workspace, library research, the game lookup and product pictures. Each run lives in the
 * shared run registry (runs.ts), so it keeps going when the user switches tab or leaves the page.
 * What a finished run gives, and how the user's choice is stored, is in apply.ts.
 */
import type { useApp } from '../app/context';
import { runs } from './runs';
import { runAgentTurn } from './runner';
import { buildAgentContext, knownSources } from '../domain/agent';
import type { AiGateway, RunHint } from '../domain/ai';
import type { Commands } from '../domain/commands';
import type { AgentCommands, ResearchCommands } from '../domain/research';
import type { Game, Id, MiniatureSubject, PaintProduct, SubjectFocus, Tables } from '../domain/types';
import { gameTask, subjectTask } from '../domain/tasks';
import { attachedExpansions, linkedSources, liveSubjects, subjectReferences, suggestedSources } from '../domain/views';
import { knowledgeTaskView } from '../domain/library';
import { paintLabel } from '../domain/paints';
import { newId } from '../domain/ids';
import type { Store } from '../data/store';
import { imageDataUrl } from '../ui/imageData';
import { getPasted } from '../features/workspace/pasted';

type App = ReturnType<typeof useApp>;

// The workspace: image hunt, paint plan and game survey.

/** Pictures the user already found (saved with a web address, or pasted): the agent starts from them. */
function userImages(app: App, s: MiniatureSubject) {
  const saved = subjectReferences(app.store.getTables(), s).flatMap((r) => (r.asset.locator && /^https?:/.test(r.asset.locator)
    ? [{ image_url: r.asset.locator, page_url: r.source.url ?? r.asset.locator, title: r.source.title }] : []));
  const pasted = getPasted(s.id).map((p) => ({ image_url: p.image_url, page_url: p.page_url, title: p.page_title }));
  const seen = new Set<string>();
  return [...pasted, ...saved].filter((i) => !seen.has(i.image_url) && !!seen.add(i.image_url)).slice(0, 12);
}

/**
 * Pages linked to the miniature, with the agent's Norwegian summary when there is one:
 * 'evidence' tagged by the user, 'suggested' found by a game survey, 'method' saved guides,
 * and 'game_guides' the guides a survey found for the whole game.
 */
function pagesFor(app: App, s: MiniatureSubject, use: 'evidence' | 'method' | 'suggested' | 'game_guides') {
  const t = app.store.getTables();
  const known = knownSources(t, s.project_id);
  const summaries = new Map(known.map((k) => [k.source.id, k.summary]));
  const list = use === 'suggested' ? suggestedSources(t, s.id)
    : use === 'game_guides' ? known.filter((k) => k.source.role === 'guide').map((k) => k.source)
    : linkedSources(t, s.id, use);
  return list.slice(0, 12).map((x) => ({ url: x.url!, title: x.title, ...(summaries.get(x.id) ? { summary: summaries.get(x.id)!.slice(0, 300) } : {}) }));
}

/** The running image hunt for each miniature, so what the user tags reaches the agent while it works. */
const huntChannels = new Map<Id, string>();

/**
 * Tells a running image hunt for this miniature what the user just did (for example tagged a source).
 * Nothing happens when no hunt is running: the next hunt reads the tag from the data.
 */
export async function hintHunt(app: App, subject_id: Id, hint: RunHint): Promise<void> {
  const run_id = huntChannels.get(subject_id);
  if (!run_id) return;
  try { await app.ai.sendHint(run_id, hint); } catch { /* the tag is saved; the next hunt gets it */ }
}

/**
 * The workspace's own open task for this miniature and kind of run, or a new one.
 * Never the agent panel's task, so a panel turn and a workspace run never share a conversation.
 */
export async function ensureTask(app: App, s: MiniatureSubject, kind: SubjectFocus['kind']): Promise<Id> {
  return subjectTask(app.store.getTables(), { subject_id: s.id, kind })?.id ?? app.research.startTask(s.project_id, { subject_id: s.id, kind });
}

function refOf(app: App, task: Id, subject_id: Id, fallback: string): string {
  return Object.entries(buildAgentContext(app.store.getTables(), task).subjectRefs).find(([, id]) => id === subject_id)?.[0] ?? fallback;
}

export function startImageHunt(app: App, s: MiniatureSubject, game: string, referenceFileId: Id | null) {
  runs.start(s.id, 'images', async (onEvent, signal) => {
    const task = await ensureTask(app, s, 'images');
    const ref = refOf(app, task, s.id, s.name);
    const reference = await imageDataUrl(app.store.getTables(), app.cmd, referenceFileId);
    const known = s.identity?.status === 'confirmed';
    const prompt = `Finn bilder av miniatyren «${s.name}» fra spillet «${game}». `
      + (known ? `Figuren er allerede identifisert som «${s.identity!.official_name ?? s.name}»; bygg på det. `
        : 'Finn først ut nøyaktig hvilken figur det er: offisielt navn, andre navn, beskrivelse og offisiell konseptkunst eller tilsvarende. ')
      + 'Let så bredt etter bilder fra andre som har malt den, på flere språk, og til slutt etter maleguider og malevideoer. '
      + 'Foreslå kandidater med begrunnelse; jeg vurderer bildene selv.';
    const run_id = newId();
    huntChannels.set(s.id, run_id);
    try {
      await runAgentTurn({ store: app.store, research: app.research, agent: app.agent, ai: app.ai }, task, prompt, onEvent, signal,
        { kind: 'images', subject_ref: ref, subject_name: s.name, game, reference_image: reference, user_images: userImages(app, s),
          identity: s.identity ?? null, rejected: s.identity_rejected ?? [], tagged_sources: pagesFor(app, s, 'evidence'),
          suggested_sources: pagesFor(app, s, 'suggested') }, run_id);
    } finally {
      if (huntChannels.get(s.id) === run_id) huntChannels.delete(s.id);
    }
  }, { label: `Bilder til ${s.name}`, href: `/p/${s.project_id}/m/${s.id}/bilder` });
}

/** O-13 «Planen virker ikke»: what the user says is wrong, and which part (null: the whole plan). */
export interface PlanProblem {
  text: string;
  part: string | null;
}

/**
 * paints: the user's active choice (brukerbeslutning 11.11.2026); the agent has no hidden preference.
 * problem (O-13): the plan does not work. The current plan is opened as revision target, so the
 * proposal is a new version of exactly that plan, and is refused if a newer version is approved first.
 */
export function startPlan(app: App, s: MiniatureSubject, game: string, fileIds: (Id | null)[], paints: 'owned' | 'best', problem?: PlanProblem) {
  runs.start(s.id, 'plan', async (onEvent, signal) => {
    const task = await ensureTask(app, s, 'plan');
    if (problem && s.current_plan_version_id) await app.research.openRevisionTarget(task, s.id);
    const ref = refOf(app, task, s.id, s.name);
    const reference_images = (await Promise.all(fileIds.map((f) => imageDataUrl(app.store.getTables(), app.cmd, f)))).filter((x): x is string => !!x);
    const choice = paints === 'owned' ? 'Bruk bare malinger jeg har.' : 'Velg de malingene som gir best resultat, uansett hva jeg har.';
    const prompt = problem
      ? `Maleplanen for «${s.name}» virker ikke${problem.part ? ` for «${problem.part}»` : ''}: ${problem.text}\nLag et forslag til en ny versjon av planen som løser dette, og behold resten. ${choice}`
      : `Lag en maleplan for «${s.name}» fra «${game}» som gjenskaper uttrykket i bildene jeg har valgt: arbeidsmåte, deler og steg med eksakte malinger, og en palett. ${choice}`;
    await runAgentTurn({ store: app.store, research: app.research, agent: app.agent, ai: app.ai }, task, prompt, onEvent, signal,
      { kind: 'plan', subject_ref: ref, subject_name: s.name, game, reference_images, revision: !!s.current_plan_version_id, paints,
        identity: s.identity?.status === 'confirmed' ? s.identity : null, guides: pagesFor(app, s, 'method'), game_guides: pagesFor(app, s, 'game_guides'),
        tagged_sources: pagesFor(app, s, 'evidence'), problem: problem ?? null });
  }, { label: problem ? `Ny versjon av planen for ${s.name}` : `Maleplan for ${s.name}`, href: `/p/${s.project_id}/m/${s.id}/maleplan` });
}

/** «Viser figuren»: saves the tag on the miniature, and tells a running hunt for it at once. */
export async function tagPage(app: App, subject_id: Id, page: { url: string; title: string }, on: boolean): Promise<void> {
  await app.cmd.tagSource(subject_id, page, on);
  await hintHunt(app, subject_id, { kind: on ? 'tagged_source' : 'untagged_source', url: page.url, title: page.title });
}

/**
 * Game survey, from the miniature list: one run finds the sources for the whole game and works out which
 * miniature is which. Its own task, so it never shares a conversation with the panel or the workspace.
 */
/** Which miniature each ref (M1 …) of a running survey is, so the list can show who is identified as it happens. */
export const surveyRefs = new Map<Id, Record<string, Id>>();

export function startGameSurvey(app: App, project_id: Id, game: string) {
  runs.start(project_id, 'game', async (onEvent, signal) => {
    const task = gameTask(app.store.getTables(), project_id)?.id ?? await app.research.startTask(project_id, 'game');
    const t = app.store.getTables();
    const refs = buildAgentContext(t, task).subjectRefs;
    surveyRefs.set(project_id, refs);
    const miniatures = liveSubjects(t, project_id).flatMap((s) => {
      const ref = Object.entries(refs).find(([, id]) => id === s.id)?.[0];
      return ref ? [{ ref, name: s.name, images: subjectReferences(t, s).length, identity: s.identity ?? null, rejected: s.identity_rejected ?? [] }] : [];
    });
    const prompt = `Kartlegg spillet «${game}» for alle miniatyrene: finn de beste kildene for hele spillet (offisielle sider, gallerier med malte figurer og maleguider), `
      + 'finn ut hvem hver miniatyr er, og hvilke bilder som viser hvilken. Foreslå bilder til hver miniatyr med begrunnelse; jeg vurderer dem selv.';
    await runAgentTurn({ store: app.store, research: app.research, agent: app.agent, ai: app.ai }, task, prompt, onEvent, signal,
      { kind: 'game', game, miniatures });
  }, { label: `Kartlegging av ${game}`, href: `/p/${project_id}/miniatyrer` });
}

// Library research.
/**
 * Library research turns, kind 'knowledge', id = research task id: a turn keeps going and its
 * progress stays visible when the user moves between pages. Holds no state.
 */
type Deps = { store: Store; research: ResearchCommands; agent: AgentCommands; ai: AiGateway; cmd?: Commands };

export function startRun(deps: Deps, task_id: Id, text: string): void {
  const msg = text.trim();
  if (!msg) return;
  // The task's title comes from its first message, which is not saved yet on the first turn.
  const view = knowledgeTaskView(deps.store.getTables(), task_id);
  const title = view?.revision_of || view?.messages.length ? view.title : msg.split('\n')[0]!.slice(0, 80);
  runs.start(task_id, 'knowledge', async (onEvent, signal) => {
    // «Fra bilde»: the pictures go with every turn, scaled down for the model.
    const ids = deps.store.getTables().task_scope[task_id]?.image_file_ids ?? [];
    const pictures = deps.cmd && ids.length
      ? (await Promise.all(ids.map((id) => imageDataUrl(deps.store.getTables(), deps.cmd!, id, 1024)))).filter((x): x is string => !!x)
      : [];
    await runAgentTurn(deps, task_id, msg, onEvent, signal,
      pictures.length ? { kind: 'knowledge', target: 'image', reference_images: pictures } : null);
  },
    { label: `Research: ${title}`, href: `/bibliotek/research/${task_id}` });
}

/** Bit 7.6: opens an improvement task for a technique and starts the first turn. Returns the task id. */
export async function startImprovement(deps: Deps, technique_id: Id, text: string): Promise<Id> {
  const task = await deps.research.startTechniqueRevision(technique_id);
  startRun(deps, task, text);
  return task;
}

/** O-6: opens an improvement task for a recipe and starts the first turn. Returns the task id. */
export async function startRecipeImprovement(deps: Deps, recipe_id: Id, text: string): Promise<Id> {
  const task = await deps.research.startRecipeRevision(recipe_id);
  startRun(deps, task, text);
  return task;
}

// The game page.

/**
 * «Finn med AI» on the game page (brukerønske 11.11.2026): the agent looks up the game's year,
 * publisher and official website, and suggests pictures for its illustration. The run lives in the
 * shared registry, so it keeps going when the user leaves the page. Nothing is stored before the
 * user chooses what to use (applyGameInfo).
 */

/** Official pages a game survey already found for the project: the agent opens them first. */
function officialPages(t: Tables, project_id: Id) {
  return knownSources(t, project_id)
    .filter((k) => k.source.role === 'official' && !!k.source.url)
    .slice(0, 8)
    .map((k) => ({ url: k.source.url!, title: k.source.title, ...(k.summary ? { summary: k.summary.slice(0, 300) } : {}) }));
}

export function startGameLookup(app: App, project_id: Id, game: Game) {
  runs.start(game.id, 'gameinfo', async (onEvent, signal) => {
    const t = app.store.getTables();
    const g = t.game[game.id] ?? game;
    const prompt = `Finn fakta om brettspillet «${g.primary_name}»: utgivelsesår, utgiver og offisiell nettside. `
      + 'Foreslå også bilder til spillets illustrasjon: forsiden av esken eller hovedillustrasjonen. '
      + 'Oppgi kilden for hver opplysning; jeg velger selv hva som tas i bruk.';
    await app.ai.runAgent({
      context: {},
      messages: [{ role: 'user', content: prompt }],
      result_types: [],
      focus: {
        kind: 'game_info', game: g.primary_name, year: g.year_published, publishers: g.publishers, website: g.website_url ?? null,
        expansions: attachedExpansions(t, project_id).map((e) => e.name), known_pages: officialPages(t, project_id),
      },
    }, onEvent, signal);
  }, { label: `Fakta og illustrasjon for ${game.primary_name}`, href: `/p/${project_id}/spill` });
}

// The paint collection.

/**
 * Product pictures (O-15, brukerbeslutning 24.11.2026): the agent finds pictures of a paint at
 * the maker or a shop, and the user picks one. The run lives in the shared registry; nothing is
 * stored before the user presses «Bruk bildet» (applyProductImage).
 */
export function startProductImageSearch(app: App, p: PaintProduct) {
  runs.start(p.id, 'paintimage', async (onEvent, signal) => {
    const prompt = `Finn et produktbilde av malingen «${paintLabel(p)}»${p.product_code ? ` (${p.product_code})` : ''}, `
      + 'hos produsenten eller en nettbutikk. Jeg velger selv hvilket bilde som lagres.';
    await app.ai.runAgent({
      context: {},
      messages: [{ role: 'user', content: prompt }],
      result_types: [],
      focus: { kind: 'paint_image', maker: p.manufacturer, range: p.range_name, name: p.name, code: p.product_code ?? null, paint_kind: p.product_kind },
    }, onEvent, signal);
  }, { label: `Produktbilde av ${p.name}`, href: '/malinger' });
}
