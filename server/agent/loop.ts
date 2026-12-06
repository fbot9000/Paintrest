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
 * The loop knows no mission: what is special about each one is in missions/ (see mission.ts).
 */
import { UserError } from '../credential-store.ts';
import type { PageResult } from '../fetch-page.ts';
import { HostedToolError, VisionUnsupportedError } from '../provider.ts';
import type { ResponsesMessage } from '../provider.ts';
import type { SearchHit } from '../search.ts';
import type { ResearchEvent, PageSeen, TraceStep, ResearchInput, SubjectIdentity, ImageHit } from '../../shared/agent.ts';
import { MAX_LOOK, MAX_MESSAGES } from './common.ts';
import type { ResearchDeps, WebMode } from './common.ts';
import { webStatus } from './mission.ts';
import type { MissionRun, Run } from './mission.ts';
import { startMission } from './missions/index.ts';
import { parseAction, isRefusal, unquote } from './actions.ts';
import { normUrl } from './verify.ts';

export async function runResearch(deps: ResearchDeps, input: ResearchInput, emit: (e: ResearchEvent) => void): Promise<void> {
  const history = input.messages
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .slice(-MAX_MESSAGES);
  if (!history.length || history.at(-1)!.role !== 'user') throw new UserError('Siste melding må være fra brukeren');

  let mode: WebMode = deps.hostedSearch ? 'hosted' : deps.search?.configured() ? 'search' : 'none';
  let vision = false;
  let imagesAttached = false;
  let imageSearchOn = false;
  let instructions = '';
  let steps = 0;
  let model = input.model ?? '';
  const imageHits = new Map<string, ImageHit>();
  const searched = new Map<string, SearchHit>();
  const opened = new Map<string, PageResult>();
  const hostedOpened = new Set<string>();
  const trace: TraceStep[] = [];
  const work: { role: 'user' | 'assistant'; content: string }[] = [];

  /** Tells the agent something new, in the same turn as the last tool result when there is one. */
  const tell = (text: string) => {
    const last = work.at(-1);
    if (last?.role === 'user') last.content += `\n\n${text}`;
    else work.push({ role: 'user', content: text });
  };
  const run: Run = {
    deps, input, emit, tell,
    say: (text) => { work.push({ role: 'user', content: text }); },
    rebuild: () => { instructions = build(); },
    get mode() { return mode; },
    get vision() { return vision; },
    get imageSearch() { return imageSearchOn; },
    get imagesAttached() { return imagesAttached; },
    get steps() { return steps; },
    get maxSteps() { return maxSteps; },
    opened, hostedOpened, searched, imageHits, trace,
    final: (message, proposals, warnings, identity) =>
      finalEvent(message, proposals, model, warnings, trace, opened, identity) as Extract<ResearchEvent, { type: 'final' }>,
  };
  const mission: MissionRun = startMission(run, input.focus);
  const maxSteps = mission.maxSteps;
  vision = !!deps.lookAtImages && mission.look !== false;
  // Pictures the mission sends with the message; dropped if the model refuses images.
  const pictures = mission.pictures ?? [];
  imagesAttached = pictures.length > 0;
  // Image search needs a Tavily or Brave key; it works next to UiB's own web search too.
  imageSearchOn = !!deps.search?.configured() && mission.imageSearch !== false;
  const build = () => mission.instructions({
    context: input.context, resultTypes: input.result_types, mode, vision, imagesAttached, imageSearch: imageSearchOn,
    direct: !!input.direct_apply && !input.focus,
  });
  const withImages = (): ResponsesMessage[] => {
    if (!imagesAttached) return history;
    const last = history.at(-1)!;
    return [...history.slice(0, -1), {
      role: 'user',
      content: [{ type: 'input_text', text: last.content }, ...pictures.map((u) => ({ type: 'input_image' as const, image_url: u }))],
    }];
  };
  let nudged = false;

  /** What the user did while the agent worked (tagged or untagged a source). */
  const takeHints = () => {
    for (const h of deps.takeHints?.() ?? []) {
      if (!/^https?:\/\//.test(h.url)) continue;
      const title = h.title.slice(0, 200) || h.url;
      const key = normUrl(h.url);
      const tagged = h.kind === 'tagged_source';
      const more = mission.onHint?.(h.url, title, tagged) ?? '';
      if (tagged) {
        searched.set(key, { title, url: h.url, snippet: '' });
        tell(`Brukeren har nå merket denne siden som at den viser figuren: ${h.url} (${title}). `
          + (opened.has(key) ? 'Du har allerede åpnet den; bruk bildene og teksten derfra.' : 'Åpne den med "open" nå, og bruk den.')
          + more);
        emit({ type: 'hint', text: `Agenten fikk beskjed: «${title}» viser figuren` });
        trace.push({ action: 'hint', target: h.url, result: 'Merket av brukeren: viser figuren' });
      } else {
        tell(`Brukeren har fjernet merket fra ${h.url} (${title}). Den viser ikke figuren likevel; ikke bruk bilder derfra.`);
        emit({ type: 'hint', text: `Agenten fikk beskjed: «${title}» viser ikke figuren` });
        trace.push({ action: 'hint', target: h.url, result: 'Merke fjernet av brukeren' });
      }
      instructions = build();
    }
  };

  await mission.begin?.();
  instructions = build();
  emit({ type: 'status', text: mission.status?.() ?? webStatus(mode) });

  for (let round = 0; round < maxSteps + (mission.extraRounds ?? 4); round++) {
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
        const what = mission.picturesLabel ?? 'bildene av miniatyren';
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
    if (mission.onAction && await mission.onAction(action)) continue;
    if (action.action === 'identify' || action.action === 'next_phase') {
      tell(`"${action.action}" brukes bare i bildejakt. Svar med et verktøy eller final.`);
      continue;
    }
    if (action.action === 'final') {
      await mission.finish(action);
      return;
    }
    const allowed = action.action === 'look'
      ? vision && mode !== 'none'
      : action.action === 'image_search'
        ? imageSearchOn && mode !== 'none'
        : mode === 'search' || (mode === 'hosted' && action.action === 'open');
    if (allowed && steps < maxSteps && mission.beforeTool && await mission.beforeTool()) continue;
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
        const references = await mission.compare?.(action.compare_with) ?? [];
        const verdict = await deps.lookAtImages!(fetchable, action.question || (mission.lookQuestion?.() ?? 'Viser bildene figuren?'),
          mission.lookReference?.() ?? null, references.length ? references : undefined);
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
  // Out of rounds: a mission with phases still delivers what it found.
  if (await mission.outOfRounds?.()) return;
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
