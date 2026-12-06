/**
 * The research loop with web access. The model works in steps and answers each
 * step with one JSON action: search, open a page, or final. The server runs
 * the tools, reports each step as it happens, and at the end checks that
 * every image and source in the proposals came from a page the agent
 * actually opened in this turn. Nothing is written here; the client stores
 * drafts after its own scope check.
 *
 * A JSON action protocol is used instead of native function calling because
 * it only relies on plain text responses, which are confirmed to work against
 * UiB's endpoint for all its model families.
 *
 * R-5: moved from server/research-agent.ts. The missions' own parts are in missions/.
 */
import { UserError } from '../credential-store.ts';
import type { PageResult } from '../fetch-page.ts';
import { HostedToolError, VisionUnsupportedError } from '../provider.ts';
import type { ResponsesMessage } from '../provider.ts';
import type { SearchHit } from '../search.ts';
import { hostOf } from '../../shared/url.ts';
import type { ResearchEvent, PageSeen, TraceStep, ResearchInput, SubjectIdentity, ImageHit } from '../../shared/agent.ts';
import { MAX_TOOL_STEPS, MAX_LOOK, MAX_MESSAGES } from './common.ts';
import type { ResearchDeps, WebMode } from './common.ts';
import { MAX_IMAGE_STEPS, IDENTIFY_STEPS, GUIDE_STEPS, PHASE_TEXT, emptyIdentity, withoutStatus, identityFrom, mergeHeld, finishHunt } from './missions/images.ts';
import type { HuntState } from './missions/images.ts';
import { MAX_GAME_STEPS, GAME_SOURCE_STEPS, MAX_COMPARE, SURVEY_TEXT, finishSurvey, checkNewMiniatures, mergeSurvey, verifyGameSources } from './missions/game-survey.ts';
import type { SurveyState } from './missions/game-survey.ts';
import { MAX_PLAN_STEPS } from './missions/plan.ts';
import { MAX_KNOWLEDGE_STEPS } from './missions/knowledge.ts';
import { MAX_GAME_INFO_STEPS, websiteUrlOf, verifyGameInfo } from './missions/game-info.ts';
import { MAX_PAINT_IMAGE_STEPS, paintTitle, verifyPaintImages } from './missions/paint-image.ts';
import { researchInstructions } from './instructions.ts';
import { parseAction, isRefusal, unquote } from './actions.ts';
import { normUrl, verifyProposals, isSel } from './verify.ts';

export async function runResearch(deps: ResearchDeps, input: ResearchInput, emit: (e: ResearchEvent) => void): Promise<void> {
  const history = input.messages
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .slice(-MAX_MESSAGES);
  if (!history.length || history.at(-1)!.role !== 'user') throw new UserError('Siste melding må være fra brukeren');

  let mode: WebMode = deps.hostedSearch ? 'hosted' : deps.search?.configured() ? 'search' : 'none';
  const focus = input.focus?.kind === 'images' ? input.focus : null;
  const plan = input.focus?.kind === 'plan' ? input.focus : null;
  const knowledge = input.focus?.kind === 'knowledge' ? input.focus : null;
  const game = input.focus?.kind === 'game' ? input.focus : null;
  const gameInfo = input.focus?.kind === 'game_info' ? input.focus : null;
  const paintImage = input.focus?.kind === 'paint_image' ? input.focus : null;
  // Library research has no use for looking at images.
  let vision = !!deps.lookAtImages && !knowledge;
  // The plan request carries the chosen pictures as input_image; dropped if the model refuses images.
  // «Fra bilde» research carries the user's pictures the same way as a plan.
  const pictures = (plan?.reference_images ?? knowledge?.reference_images ?? []).slice(0, 4);
  let imagesAttached = pictures.length > 0;
  const maxSteps = focus ? MAX_IMAGE_STEPS : plan ? MAX_PLAN_STEPS : knowledge ? MAX_KNOWLEDGE_STEPS : game ? MAX_GAME_STEPS : gameInfo ? MAX_GAME_INFO_STEPS : paintImage ? MAX_PAINT_IMAGE_STEPS : MAX_TOOL_STEPS;
  // Game survey: phase 1 finds the sources for the whole game, phase 2 works out who is who.
  const survey: SurveyState | null = game ? { phase: 'sources', identities: new Map() } : null;
  const gameRefs = new Map((game?.miniatures ?? []).map((m) => [m.ref, m]));
  /** Data URLs of each miniature's official picture, for «look» with compare_with. */
  const refImages = new Map<string, string | null>();
  // Image hunt in three phases: identify the figure, find painted versions, find painting guides.
  // A figure the user has confirmed is not identified again: the hunt starts in phase 2 with it.
  const given = focus?.identity ?? null;
  const confirmedId = given?.status === 'confirmed' ? withoutStatus(given) : null;
  const hunt: HuntState | null = focus ? { phase: confirmedId ? 'painted' : 'identify', identity: confirmedId, confirmed: !!confirmedId } : null;
  const rejectedUrls = new Set((focus?.rejected ?? []).flatMap((r) => r.image_urls.map(normUrl)));
  let identityRef: string | null = null;
  let foundIdentity: SubjectIdentity | null = null;
  // A final answer given in phase 2 is kept, in case the one at the end of phase 3 leaves the pictures out.
  let held: { message: string; proposals: unknown[]; game_sources?: unknown[] } | null = null;
  let phaseSteps = 0;
  let huntNudges = 0;
  // Image search needs a Tavily or Brave key; it works next to UiB's own web search too.
  // Image search (Tavily/Brave key) also finds example pictures for the library.
  const imageSearchOn = !!deps.search?.configured() && !plan;
  const imageHits = new Map<string, ImageHit>();
  const searched = new Map<string, SearchHit>();
  // The user's own finds count as seen: the agent may look at them and use them in the identification.
  for (const u of (focus?.user_images ?? []).slice(0, 12)) {
    if (!/^https?:\/\//.test(u.image_url) || !/^https?:\/\//.test(u.page_url)) continue;
    imageHits.set(normUrl(u.image_url), { image_url: u.image_url, thumbnail_url: null, page_url: u.page_url, title: String(u.title ?? '').slice(0, 200), site: hostOf(u.page_url, '') });
  }
  // So do the pictures and pages of an identification from an earlier hunt, and the pages the user tagged.
  for (const i of given?.images ?? []) {
    if (!/^https?:\/\//.test(i.image_url) || !/^https?:\/\//.test(i.page_url)) continue;
    imageHits.set(normUrl(i.image_url), { image_url: i.image_url, thumbnail_url: i.thumbnail_url ?? null, page_url: i.page_url, title: i.page_title ?? '', site: i.site ?? hostOf(i.page_url, '') });
  }
  // A survey's miniatures: pictures from earlier identifications count as seen.
  for (const m of game?.miniatures ?? []) {
    for (const i of m.identity?.images ?? []) {
      if (!/^https?:\/\//.test(i.image_url) || !/^https?:\/\//.test(i.page_url)) continue;
      imageHits.set(normUrl(i.image_url), { image_url: i.image_url, thumbnail_url: i.thumbnail_url ?? null, page_url: i.page_url, title: i.page_title ?? '', site: i.site ?? hostOf(i.page_url, '') });
    }
  }
  for (const s of [...(given?.sources ?? []), ...(focus?.tagged_sources ?? []), ...(focus?.suggested_sources ?? []), ...(plan?.tagged_sources ?? []), ...(plan?.guides ?? []), ...(plan?.game_guides ?? []),
    ...(game?.miniatures ?? []).flatMap((m) => m.identity?.sources ?? []),
    // Game lookup: the official pages a survey found, and the website the user saved, count as found.
    ...(gameInfo?.known_pages ?? []), ...(gameInfo?.website ? [{ url: gameInfo.website, title: gameInfo.website }] : [])]) {
    if (/^https?:\/\//.test(s.url)) searched.set(normUrl(s.url), { title: s.title, url: s.url, snippet: '' });
  }
  // Tagged while the agent works: the instructions are rebuilt with the new list.
  let liveFocus = input.focus ?? null;
  const build = () => researchInstructions(input.context, input.result_types, mode, liveFocus, vision, imagesAttached, !!input.direct_apply && !input.focus, hunt, imageSearchOn, survey);
  const withImages = (): ResponsesMessage[] => {
    if (!imagesAttached) return history;
    const last = history.at(-1)!;
    return [...history.slice(0, -1), {
      role: 'user',
      content: [{ type: 'input_text', text: last.content }, ...pictures.map((u) => ({ type: 'input_image' as const, image_url: u }))],
    }];
  };
  let instructions = build();
  const work: { role: 'user' | 'assistant'; content: string }[] = [];
  const opened = new Map<string, PageResult>();
  const hostedOpened = new Set<string>();
  const trace: TraceStep[] = [];
  let steps = 0;
  let nudged = false;
  let readNudged = false;
  let websiteNudged = false;
  let model = input.model ?? '';

  /** Tells the agent something new, in the same turn as the last tool result when there is one. */
  const tell = (text: string) => {
    const last = work.at(-1);
    if (last?.role === 'user') last.content += `\n\n${text}`;
    else work.push({ role: 'user', content: text });
  };
  /** The picture «look» compares with: the figure itself (photo or render) before concept art. */
  const loadIdentityRef = async (id: SubjectIdentity) => {
    if (focus?.reference_image || !deps.imageAsDataUrl) return;
    const best = [...id.images].sort((a, b) => Number(a.kind === 'concept_art') - Number(b.kind === 'concept_art'));
    for (const i of best) {
      for (const u of [i.image_url, i.thumbnail_url].filter((x): x is string => !!x)) {
        try { identityRef = await deps.imageAsDataUrl(u); return; } catch { /* next */ }
      }
    }
    if (best.length) emit({ type: 'tool_error', action: 'look', target: 'det offisielle bildet', error: '«look» sammenligner uten referanse, fordi bildet ikke kunne hentes.' });
  };
  const startPainted = async (identity: SubjectIdentity, note: string) => {
    hunt!.identity = identity;
    hunt!.phase = 'painted';
    phaseSteps = 0;
    huntNudges = 0;
    if (identity.official_name || identity.description || identity.images.length) {
      foundIdentity = identity;
      emit({ type: 'identity', identity });
    }
    await loadIdentityRef(identity);
    instructions = build();
    emit({ type: 'phase', phase: 'painted', text: PHASE_TEXT.painted });
    trace.push({ action: 'identify', target: identity.official_name ?? 'ikke identifisert', result: (identity.why ?? '').slice(0, 160) });
    tell(`${note} Fase 2 starter nå. Du har ${Math.max(0, maxSteps - steps)} verktøysteg igjen, og fase 3 (maleguider) starter når ${GUIDE_STEPS} gjenstår. Følg instruksene for fase 2.`);
  };
  const startGuides = (note: string) => {
    hunt!.phase = 'guides';
    phaseSteps = 0;
    huntNudges = 0;
    instructions = build();
    emit({ type: 'phase', phase: 'guides', text: PHASE_TEXT.guides });
    tell(`${note} Fase 3 starter nå: maleguider og videoer. Du har ${Math.max(0, maxSteps - steps)} verktøysteg igjen. Avslutt med final, med alt fra jakten i forslaget.`);
  };
  /** Checks the answer and sends it as the final event. An image hunt also gets what it found along the way. */
  const finish = async (message: string, proposals: unknown[], gameSources: unknown[] = [], gameRaw: unknown = null, paintRaw: unknown = null) => {
    if (paintImage) {
      const checked = verifyPaintImages(paintRaw, opened, imageHits);
      if (mode === 'none') checked.warnings.unshift('Uten nettsøk kan agenten ikke finne bilder. Slå på nettsøk under «AI og nettsøk».');
      emit({ ...finalEvent(message, [], model, checked.warnings, trace, opened) as Extract<ResearchEvent, { type: 'final' }>,
        paint_images: { images: checked.images, uncertainty: checked.uncertainty } });
      return;
    }
    if (gameInfo) {
      const checked = verifyGameInfo(gameRaw, opened, searched, imageHits, hostedOpened);
      if (mode === 'none') checked.warnings.unshift('Uten nettsøk: forslagene bygger bare på det modellen vet fra før, og ingenting er sjekket mot kilder. Slå på nettsøk under «AI og nettsøk».');
      emit({ ...finalEvent(message, [], model, checked.warnings, trace, opened) as Extract<ResearchEvent, { type: 'final' }>, game_info: checked.info });
      return;
    }
    if (survey && game) {
      const raw = mergeSurvey(proposals, held?.proposals ?? []);
      const checked = verifyProposals(raw, opened, searched, imageHits, hostedOpened);
      checked.proposals = checked.proposals.filter((p) => isSel(p) && gameRefs.has(String(p.payload.subject)) || !isSel(p));
      await finishSurvey(checked, raw, game, survey, opened, searched, hostedOpened, deps.videoInfo, imageHits);
      // Missing miniatures: their identification is checked like any other, and their keys (N1 …) may be used in «shows».
      const keys = checkNewMiniatures(checked.proposals, opened, searched, imageHits, hostedOpened);
      const sources = verifyGameSources([...gameSources, ...(held?.game_sources ?? [])], opened, searched, hostedOpened, new Set([...gameRefs.keys(), ...keys]), checked.warnings);
      emit({ ...finalEvent(message, checked.proposals, model, checked.warnings, trace, opened) as Extract<ResearchEvent, { type: 'final' }>,
        identities: [...survey.identities].map(([subject_ref, identity]) => ({ subject_ref, identity })), game_sources: sources });
      return;
    }
    const raw = hunt ? mergeHeld(proposals, held?.proposals ?? []) : proposals;
    const checked = verifyProposals(raw, opened, searched, imageHits, hostedOpened);
    if (knowledge && mode === 'none') checked.warnings.unshift('Uten nettsøk: utkastet bygger bare på det modellen vet fra før. Slå på nettsøk under «AI og nettsøk».');
    if (focus && hunt) await finishHunt(checked, raw, focus, hunt, opened, searched, hostedOpened, deps.videoInfo, imageHits);
    emit(finalEvent(message, checked.proposals, model, checked.warnings, trace, opened, hunt ? foundIdentity : undefined));
  };
  /** What the user did while the agent worked (tagged or untagged a source). */
  const takeHints = () => {
    for (const h of deps.takeHints?.() ?? []) {
      if (!/^https?:\/\//.test(h.url)) continue;
      const title = h.title.slice(0, 200) || h.url;
      const key = normUrl(h.url);
      const tagged = (liveFocus?.kind === 'images' || liveFocus?.kind === 'plan' ? liveFocus.tagged_sources ?? [] : []).filter((t) => normUrl(t.url) !== key);
      if (h.kind === 'tagged_source') {
        searched.set(key, { title, url: h.url, snippet: '' });
        if (liveFocus?.kind === 'images' || liveFocus?.kind === 'plan') liveFocus = { ...liveFocus, tagged_sources: [...tagged, { url: h.url, title }] };
        tell(`Brukeren har nå merket denne siden som at den viser figuren: ${h.url} (${title}). `
          + (opened.has(key) ? 'Du har allerede åpnet den; bruk bildene og teksten derfra.' : 'Åpne den med "open" nå, og bruk den.')
          + (hunt?.phase === 'identify' ? ' Den er det sikreste sporet til hvem figuren er.' : ''));
        emit({ type: 'hint', text: `Agenten fikk beskjed: «${title}» viser figuren` });
        trace.push({ action: 'hint', target: h.url, result: 'Merket av brukeren: viser figuren' });
      } else {
        if (liveFocus?.kind === 'images' || liveFocus?.kind === 'plan') liveFocus = { ...liveFocus, tagged_sources: tagged };
        tell(`Brukeren har fjernet merket fra ${h.url} (${title}). Den viser ikke figuren likevel; ikke bruk bilder derfra.`);
        emit({ type: 'hint', text: `Agenten fikk beskjed: «${title}» viser ikke figuren` });
        trace.push({ action: 'hint', target: h.url, result: 'Merke fjernet av brukeren' });
      }
      instructions = build();
    }
  };

  if (hunt) emit({ type: 'phase', phase: hunt.phase, text: hunt.confirmed ? `${PHASE_TEXT.painted} (figuren er bekreftet, så fase 1 hoppes over)` : PHASE_TEXT.identify });
  if (survey) emit({ type: 'phase', phase: 'sources', text: SURVEY_TEXT.sources });
  const startMatch = (note: string) => {
    survey!.phase = 'match';
    phaseSteps = 0;
    huntNudges = 0;
    instructions = build();
    emit({ type: 'phase', phase: 'match', text: SURVEY_TEXT.match });
    tell(`${note} Fase 2 starter nå: hvem er hvem. Du har ${Math.max(0, maxSteps - steps)} verktøysteg igjen. Avslutt med final, med forslag per miniatyr og "game_sources".`);
  };
  /** The official picture of a miniature, for «look» (found in this run, or known from before). */
  const refImage = async (ref: string): Promise<string | null> => {
    if (refImages.has(ref)) return refImages.get(ref)!;
    const id = survey?.identities.get(ref) ?? gameRefs.get(ref)?.identity ?? null;
    let out: string | null = null;
    if (id && deps.imageAsDataUrl) {
      const best = [...id.images].sort((a, b) => Number(a.kind === 'concept_art') - Number(b.kind === 'concept_art'));
      for (const u of best.flatMap((i) => [i.image_url, i.thumbnail_url]).filter((x): x is string => !!x)) {
        try { out = await deps.imageAsDataUrl(u); break; } catch { /* next */ }
      }
    }
    refImages.set(ref, out);
    return out;
  };
  if (confirmedId) await loadIdentityRef(confirmedId);
  instructions = build();
  emit({ type: 'status', text: paintImage ? `Produktbilde av ${paintTitle(paintImage)}` : gameInfo ? `Fakta og illustrasjon for ${gameInfo.game}` : knowledge ? (knowledge.revision ? `Forbedring av ${knowledge.revision.name}` : knowledge.target === 'image' ? `Research fra bilde${imagesAttached ? ` · ${pictures.length} ${pictures.length === 1 ? 'bilde' : 'bilder'}` : ''}` : knowledge.target === 'technique' ? 'Research: teknikk' : 'Research: oppskrift') : plan ? `Maleplan for ${plan.subject_name}${imagesAttached ? ` · ${plan.reference_images.length} bilder` : ''}` : focus ? `Bildejakt for ${focus.subject_name}` : mode === 'hosted' ? 'Agenten søker via UiB' : mode === 'search' ? 'Agenten planlegger søket' : 'Agenten svarer uten nettilgang' });

  for (let round = 0; round < maxSteps + (hunt || survey ? 14 : 4); round++) {
    if (deps.signal?.aborted) throw new UserError('Avbrutt');
    takeHints();
    let out;
    try {
      out = await deps.provider.respond([...withImages(), ...work], {
        model: input.model, instructions, timeoutMs: 180_000, hostedSearch: mode === 'hosted' ? deps.hostedSearch : null,
      });
    } catch (e) {
      if (imagesAttached && e instanceof UserError && !(e instanceof HostedToolError) && /feil (400|415|422)/i.test(e.message)) {
        imagesAttached = false;
        vision = false;
        instructions = build();
        const what = knowledge ? 'bildene dine' : 'bildene av miniatyren';
        emit({ type: 'tool_error', action: 'look', target: what, error: `Modellen godtok ikke bilder (${e.message}). Fortsetter uten bildene.` });
        trace.push({ action: 'look', target: what, result: 'Ikke støttet, fortsatte uten bilder' });
        round--;
        continue;
      }
      if (!(e instanceof HostedToolError) || mode !== 'hosted') throw e;
      // UiB rejected the built-in search: fall back to Paintrest's search, or none.
      mode = deps.search?.configured() ? 'search' : 'none';
      instructions = build();
      emit({ type: 'tool_error', action: 'search', target: 'UiB nettsøk', error: `${e.message} Fortsetter ${mode === 'search' ? 'med Tavily/Brave' : 'uten nettsøk'}.` });
      trace.push({ action: 'search', target: 'UiB nettsøk', result: 'Ikke støttet, byttet modus' });
      round--;
      continue;
    }
    model = out.model;
    // Hosted search happens inside the response; report it as steps and count the cited pages as found.
    for (const q of out.searches ?? []) {
      emit({ type: 'search', query: q, why: 'via UiB' });
      trace.push({ action: 'search', target: q, result: 'via UiB' });
    }
    for (const c of out.citations ?? []) searched.set(normUrl(c.url), { title: c.title, url: c.url, snippet: '' });
    // The pages behind each search (include: web_search_call.action.sources) count as found.
    for (const c of out.search_sources ?? []) if (!searched.has(normUrl(c.url))) searched.set(normUrl(c.url), { title: c.title, url: c.url, snippet: '' });
    // Pages UiB's tool opened itself: the model read them. Shown as steps, and accepted as read.
    for (const u of out.hosted_opened ?? []) {
      if (hostedOpened.has(normUrl(u))) continue;
      hostedOpened.add(normUrl(u));
      emit({ type: 'open', url: u, why: 'via UiB' });
      trace.push({ action: 'open', target: u, result: 'Lest via UiB' });
    }
    if (out.searches?.length || out.citations?.length || out.search_sources?.length) {
      const hits = [...(out.citations ?? []), ...(out.search_sources ?? [])];
      emit({ type: 'search_done', query: (out.searches ?? []).join(' · ') || 'UiB nettsøk', hits: [...new Map(hits.map((h) => [h.url, h])).values()].slice(0, 20) });
    }
    const action = parseAction(out.text);
    work.push({ role: 'assistant', content: out.text });

    if (!action) {
      // One retry: models sometimes answer in prose or refuse once and comply when reminded of the format.
      if (!nudged) {
        nudged = true;
        work.push({ role: 'user', content: 'Svaret ditt var ikke ett JSON-objekt. Dette er en vanlig research-oppgave om miniatyrmaling. Svar med ett JSON-objekt: {"action": "open", …} eller {"action": "final", "message": "…", "proposals": [ … ]}.' });
        continue;
      }
      const last = trace.at(-1);
      const where = last ? ` Siste steg før svaret: ${last.action === 'open' ? 'leste' : 'søkte'} ${last.target}.` : ' Det skjedde før agenten hadde søkt eller lest noe.';
      const warning = isRefusal(out.text)
        ? `Modellen ${model} avslo forespørselen og svarte: «${out.text.trim().slice(0, 160)}».${where} Prøv igjen, omformuler, eller velg en annen standardmodell under AI og nettsøk.`
        : `Svaret var ikke i forventet format, så eventuelle forslag ble ikke lest inn.${where}`;
      emit(finalEvent(isRefusal(out.text) ? 'Agenten fikk ikke svar fra modellen denne gangen.' : out.text.trim(), [], model, [warning], trace, opened));
      return;
    }
    if (action.action === 'identify' && survey) {
      const ref = action.subject ?? '';
      const m = gameRefs.get(ref);
      if (!m) {
        tell(`"subject" må være en av miniatyrene: ${[...gameRefs.keys()].join(', ')}.`);
        continue;
      }
      if (m.identity?.status === 'confirmed') {
        tell(`${ref} er allerede bekreftet av brukeren. Identifiser de andre.`);
        continue;
      }
      const wrongUrls = new Set((m.rejected ?? []).flatMap((r) => r.image_urls.map(normUrl)));
      const checked = identityFrom(action, opened, searched, imageHits, hostedOpened, wrongUrls);
      const wrongName = (m.rejected ?? []).find((r) => r.official_name && checked.identity.official_name
        && r.official_name.trim().toLowerCase() === checked.identity.official_name.trim().toLowerCase());
      if (wrongName) {
        tell(`Brukeren har sagt at «${wrongName.official_name}» ikke er ${ref}. Finn riktig figur, eller la den være.`);
        continue;
      }
      if (!(checked.identity.official_name || checked.identity.description || checked.identity.images.length)) {
        tell(`Identifiseringen av ${ref} var tom. Ta med navn, beskrivelse eller bilder, eller la den være.`);
        continue;
      }
      survey.identities.set(ref, checked.identity);
      refImages.delete(ref);
      instructions = build();
      emit({ type: 'identity', identity: checked.identity, subject_ref: ref });
      trace.push({ action: 'identify', target: `${ref}: ${checked.identity.official_name ?? 'uten navn'}`, result: (checked.identity.why ?? '').slice(0, 160) });
      tell(`Registrert: ${ref} er «${checked.identity.official_name ?? 'uten navn'}»${checked.identity.images.length ? ` med ${checked.identity.images.length} offisielle bilder` : ''}.`
        + (checked.dropped.length ? ` Disse bildene ble ikke godtatt (ikke fra en åpnet side eller et bildesøk): ${checked.dropped.slice(0, 3).join(', ')}.` : '') + ' Fortsett.');
      continue;
    }

    if (action.action === 'identify') {
      if (!hunt || hunt.phase !== 'identify') {
        tell(hunt ? 'Figuren er allerede identifisert. Fortsett med verktøyene for denne fasen.' : '"identify" brukes bare i bildejakt. Svar med et verktøy eller final.');
        continue;
      }
      const checked = identityFrom(action, opened, searched, imageHits, hostedOpened, rejectedUrls);
      const rejectedName = (focus!.rejected ?? []).find((r) => r.official_name && checked.identity.official_name
        && r.official_name.trim().toLowerCase() === checked.identity.official_name.trim().toLowerCase());
      if (rejectedName && ++huntNudges <= 2) {
        tell(`Brukeren har sagt at «${rejectedName.official_name}» ikke er figuren. Finn riktig figur, eller svar med det du vet og sett "official_name" til null.`);
        continue;
      }
      if (action.images.length && !checked.identity.images.length && ++huntNudges <= 2) {
        tell(`Bildene (${checked.dropped.slice(0, 3).join(', ')}) finnes ikke i bildelisten på en side du har åpnet${imageSearchOn ? ' eller i et bildesøk' : ''}, eller brukeren har avvist dem. Bruk eksakte bilde-URL-er fra en bildeliste, eller la "images" være tom.`);
        continue;
      }
      await startPainted(checked.identity, checked.identity.images.length || checked.identity.official_name ? 'Identifiseringen er registrert.' : 'Figuren er ikke sikkert identifisert; det er registrert.');
      continue;
    }

    if (action.action === 'next_phase' && survey) {
      if (survey.phase === 'sources') startMatch('Greit.');
      else tell('Dette er siste fase. Avslutt med final.');
      continue;
    }
    // A final answer while still finding sources is kept; the survey goes on to who is who.
    if (action.action === 'final' && survey?.phase === 'sources' && mode !== 'none' && steps < maxSteps) {
      held = { message: action.message, proposals: action.proposals, game_sources: action.game_sources };
      startMatch('Svaret ditt er tatt vare på.');
      continue;
    }
    if (action.action === 'next_phase') {
      if (hunt?.phase === 'painted') startGuides('Greit.');
      else tell(hunt?.phase === 'identify' ? 'Avslutt fase 1 med {"action": "identify", …}.' : hunt ? 'Dette er siste fase. Avslutt med final.' : '"next_phase" brukes bare i bildejakt. Svar med et verktøy eller final.');
      continue;
    }

    if (action.action === 'final' && hunt?.phase === 'identify' && huntNudges < 2) {
      huntNudges++;
      tell('Du er fortsatt i fase 1. Svar først med {"action": "identify", …} (ukjente felt kan være null). Deretter starter fase 2.');
      continue;
    }
    // A final answer in phase 2 is kept, and the hunt goes on to the painting guides.
    if (action.action === 'final' && hunt?.phase === 'painted' && mode !== 'none' && steps < maxSteps) {
      held = { message: action.message, proposals: action.proposals };
      startGuides('Forslaget ditt er tatt vare på.');
      continue;
    }
    // Library research and the game lookup must read something before they finish, when they can (once).
    if (action.action === 'final' && (knowledge && action.proposals.length > 0 || gameInfo && !!action.game) && mode !== 'none' && !readNudged
      && opened.size === 0 && hostedOpened.size === 0 && steps < maxSteps) {
      readNudged = true;
      work.push({ role: 'user', content: gameInfo
        ? 'Du har ikke åpnet noen sider ennå. Åpne utgiverens side for spillet, og gjerne en side med år og utgiver, med {"action": "open", …} før du svarer med final. Da kan Paintrest sjekke opplysningene.'
        : 'Du har ikke åpnet noen sider ennå. Åpne minst to relevante sider med {"action": "open", …}'
        + (imageSearchOn ? ', og gjerne et bildesøk med {"action": "image_search", …} for eksempelbilder,' : '')
        + ' før du svarer med final. Bruk kildene du faktisk leser.' });
      continue;
    }
    // Product picture: pictures must come from a page or an image search; the agent gets one reminder.
    if (action.action === 'final' && paintImage && mode !== 'none' && !readNudged && opened.size === 0 && hostedOpened.size === 0 && imageHits.size === 0 && steps < maxSteps) {
      readNudged = true;
      tell(`Du har verken åpnet en side eller gjort et bildesøk. Åpne produsentens produktside eller en butikk med {"action": "open", …}${imageSearchOn ? ', eller bruk {"action": "image_search", …}' : ''}, og svar så med final. Paintrest godtar bare bilder fra sider du har åpnet${imageSearchOn ? ' eller et bildesøk' : ''}.`);
      continue;
    }
    // Game lookup: a website the agent has neither opened nor found in a search would be dropped; it gets one chance to open it.
    if (action.action === 'final' && gameInfo && mode !== 'none' && !websiteNudged && steps < maxSteps) {
      const site = websiteUrlOf(action.game);
      const key = site ? normUrl(site) : '';
      if (site && /^https?:\/\//i.test(site) && !opened.has(key) && !hostedOpened.has(key) && !searched.has(key)) {
        websiteNudged = true;
        tell(`Nettsiden ${site} har du verken åpnet eller fått i et søk, så Paintrest kan ikke godta den. Åpne den med {"action": "open", …}, eller bruk eksakt adresse fra et søketreff. Svar så med final igjen.`);
        continue;
      }
    }
    if (action.action === 'final') {
      await finish(action.message || held?.message || '', action.proposals, action.game_sources, action.game, action.paint);
      return;
    }
    const allowed = action.action === 'look'
      ? vision && mode !== 'none'
      : action.action === 'image_search'
        ? imageSearchOn && mode !== 'none'
        : mode === 'search' || (mode === 'hosted' && action.action === 'open');
    if (allowed && survey?.phase === 'sources' && phaseSteps >= GAME_SOURCE_STEPS && steps < maxSteps) {
      startMatch(`Fase 1 har brukt sine ${GAME_SOURCE_STEPS} steg.`);
      continue;
    }
    if (allowed && hunt?.phase === 'identify' && phaseSteps >= IDENTIFY_STEPS && steps < maxSteps) {
      if (++huntNudges <= 2) {
        tell(`Fase 1 har brukt sine ${IDENTIFY_STEPS} steg. Svar nå med {"action": "identify", …} med det du har funnet, og null for det du ikke vet.`);
        continue;
      }
      await startPainted(emptyIdentity('Agenten identifiserte ikke figuren i tide.'), 'Fase 1 er over uten identifisering.');
      continue;
    }
    if (allowed && hunt?.phase === 'painted' && steps >= maxSteps - GUIDE_STEPS && steps < maxSteps) {
      startGuides(`Fase 2 har brukt stegene sine.`);
      continue;
    }
    if (!allowed || steps >= maxSteps) {
      work.push({ role: 'user', content: mode === 'none'
        ? 'Nettilgang er ikke tilgjengelig. Svar nå med {"action": "final", …}.'
        : steps >= maxSteps
          ? `Du har brukt alle ${maxSteps} verktøystegene. Svar nå med {"action": "final", …} basert på det du har funnet.`
          : action.action === 'look'
            ? 'Bildevisning er ikke tilgjengelig. Vurder bildene ut fra teksten rundt dem, og fortsett med open eller final.'
            : action.action === 'image_search'
              ? 'Bildesøk er ikke tilgjengelig i dette oppsettet. Fortsett med nettsøk og open, eller final.'
            : 'Bruk det innebygde web_search-verktøyet til å søke. Svar med {"action": "open", …} eller {"action": "final", …}.' });
      continue;
    }
    steps++;
    if (hunt || survey) phaseSteps++;

    if (action.action === 'look') {
      // Only images from pages opened in this turn: the model cannot make Paintrest fetch arbitrary files.
      const known = new Set([...opened.values()].flatMap((pg) => pg.images.map((i) => normUrl(i.url))));
      for (const k of imageHits.keys()) known.add(k);
      const urls = [...new Set(action.image_urls.map(normUrl))].filter((u) => known.has(u)).slice(0, MAX_LOOK);
      if (!urls.length) {
        work.push({ role: 'user', content: 'Ingen av bilde-URL-ene finnes på sidene du har åpnet. Bruk eksakte URL-er fra bildelistene.' });
        continue;
      }
      emit({ type: 'look', count: urls.length, why: action.why });
      try {
        // Image-search hits are shown from the search service's small copy: the original site often blocks other servers.
        const fetchable = urls.map((u) => imageHits.get(u)?.thumbnail_url ?? u);
        // Game survey: the official pictures of the miniatures asked about go first, labelled.
        const references: { label: string; image: string }[] = [];
        for (const ref of survey ? [...new Set(action.compare_with)].filter((r) => gameRefs.has(r)).slice(0, MAX_COMPARE) : []) {
          const image = await refImage(ref);
          const id = survey!.identities.get(ref) ?? gameRefs.get(ref)!.identity;
          if (image) references.push({ label: `${ref} «${id?.official_name ?? gameRefs.get(ref)!.name}»`, image });
        }
        const verdict = await deps.lookAtImages!(fetchable, action.question || (paintImage ? `Viser bildene flasken eller potten til ${paintTitle(paintImage)}?` : gameInfo ? `Viser bildene esken eller illustrasjonen til ${gameInfo.game}?` : `Viser bildene ${focus?.subject_name ?? 'figuren'}?`),
          focus?.reference_image ?? identityRef ?? plan?.reference_images[0] ?? null, references.length ? references : undefined);
        emit({ type: 'look_done', summary: verdict.slice(0, 300) });
        trace.push({ action: 'look', target: `${urls.length} bilder`, result: verdict.slice(0, 160) });
        work.push({ role: 'user', content: `Vurdering av bildene:\n${verdict}` });
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        if (e instanceof VisionUnsupportedError) {
          vision = false;
          instructions = build();
        }
        emit({ type: 'tool_error', action: 'look', target: `${urls.length} bilder`, error: msg });
        trace.push({ action: 'look', target: `${urls.length} bilder`, result: `Feil: ${msg}` });
        work.push({ role: 'user', content: `Kunne ikke vise bildene: ${msg}${vision ? '' : ' Bildevisning er slått av for resten av oppdraget; bruk teksten rundt bildene.'}` });
      }
      continue;
    }

    if (action.action === 'image_search') {
      emit({ type: 'image_search', query: action.query, why: action.why });
      try {
        let query = action.query;
        let hits = await deps.search!.imageSearch(query);
        if (!hits.length && /["«»“”]/.test(query)) {
          query = unquote(query);
          hits = await deps.search!.imageSearch(query);
        }
        for (const h of hits) {
          imageHits.set(normUrl(h.image_url), h);
          if (!searched.has(normUrl(h.page_url))) searched.set(normUrl(h.page_url), { title: h.title || h.site, url: h.page_url, snippet: '' });
        }
        emit({ type: 'image_search_done', query, images: hits });
        trace.push({ action: 'image_search', target: query, result: `${hits.length} bilder` });
        work.push({ role: 'user', content: `Bildesøk «${query}»${query !== action.query ? ' (uten anførselstegn, fordi søket med dem ga null treff)' : ''}:\n`
          + (hits.map((h, i) => `${i + 1}. ${h.image_url}\n   side: ${h.page_url} (${h.site})${h.title ? ` — ${h.title}` : ''}`).join('\n') || 'Ingen bilder. Prøv et kortere eller bredere søk.') });
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        emit({ type: 'tool_error', action: 'search', target: action.query, error: msg });
        trace.push({ action: 'image_search', target: action.query, result: `Feil: ${msg}` });
        work.push({ role: 'user', content: `Bildesøket feilet: ${msg}` });
      }
      continue;
    }

    if (action.action === 'search') {
      emit({ type: 'search', query: action.query, why: action.why });
      try {
        let hits = await deps.search!.search(action.query);
        if (!hits.length && /["«»“”]/.test(action.query)) hits = await deps.search!.search(unquote(action.query));
        hits.forEach((h) => searched.set(normUrl(h.url), h));
        emit({ type: 'search_done', query: action.query, hits: hits.map((h) => ({ title: h.title, url: h.url })) });
        trace.push({ action: 'search', target: action.query, result: `${hits.length} treff` });
        work.push({ role: 'user', content: `Søkeresultater for «${action.query}»:\n${hits.map((h, i) => `${i + 1}. ${h.title}\n   ${h.url}\n   ${h.snippet}`).join('\n') || 'Ingen treff.'}` });
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        emit({ type: 'tool_error', action: 'search', target: action.query, error: msg });
        trace.push({ action: 'search', target: action.query, result: `Feil: ${msg}` });
        work.push({ role: 'user', content: `Søket feilet: ${msg}` });
      }
    } else {
      emit({ type: 'open', url: action.url, why: action.why });
      try {
        const page = await deps.openPage(action.url);
        opened.set(normUrl(page.url), page);
        opened.set(normUrl(action.url), page);
        emit({ type: 'open_done', url: page.url, title: page.title, image_count: page.images.length, site: page.site, author: page.author,
          language: page.language, images: page.images.slice(0, 40) });
        trace.push({ action: 'open', target: page.url, result: `${page.title} · ${page.images.length} bilder` });
        work.push({ role: 'user', content: formatPage(page) });
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        emit({ type: 'tool_error', action: 'open', target: action.url, error: msg });
        trace.push({ action: 'open', target: action.url, result: `Feil: ${msg}` });
        work.push({ role: 'user', content: `Kunne ikke åpne ${action.url}: ${msg}` });
      }
    }
  }
  // Out of rounds: a survey or an image hunt still delivers what it found (identifications, and an answer kept earlier).
  if (survey && (held || survey.identities.size)) {
    await finish(held?.message || 'Agenten ble ikke ferdig innen grensen for antall steg, men dette ble funnet.', []);
    return;
  }
  if (hunt && (held || foundIdentity)) {
    await finish(held?.message || 'Agenten ble ikke ferdig innen grensen for antall steg, men dette ble funnet.', []);
    return;
  }
  emit(finalEvent('Agenten ble ikke ferdig innen grensen for antall steg.', [], model, [], trace, opened));
}

function formatPage(p: PageResult): string {
  return `Side: ${p.title} (${p.site})
URL: ${p.url}
${p.language ? `Språk: ${p.language}\n` : ''}${p.author ? `Forfatter/nettsted: ${p.author}\n` : ''}Tekst:
${p.text || '(ingen lesbar tekst)'}

Bilder på siden (bruk eksakt URL hvis du foreslår eller vil se på et bilde):
${p.images.map((i) => `- ${i.url}${i.alt ? ` — alt: ${i.alt}` : ''}${i.caption ? ` — bildetekst: ${i.caption}` : ''}${i.context ? ` — tekst rundt: ${i.context}` : ''}`).join('\n') || '(ingen bilder funnet)'}`;
}

/** Typical refusal phrasings (English and Norwegian). */

function finalEvent(message: string, proposals: unknown[], model: string, warnings: string[], trace: TraceStep[], opened: Map<string, PageResult>,
  identity?: SubjectIdentity | null): ResearchEvent {
  const pages = new Map<string, PageSeen>();
  for (const p of opened.values()) {
    pages.set(p.url, { url: p.url, title: p.title, site: p.site, author: p.author, language: p.language, image_count: p.images.length });
  }
  return { type: 'final', message: message || 'Agenten ga et tomt svar.', proposals, model, warnings, trace, pages: [...pages.values()],
    ...(identity !== undefined ? { identity } : {}) };
}
