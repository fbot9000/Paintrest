/** Mission: the game survey, which finds the sources for a game and works out who is who. (R-5: moved from server/research-agent.ts.) */
import type { PageResult, VideoInfo } from '../../fetch-page.ts';
import type { SearchHit } from '../../search.ts';
import type { GameFocus, SurveyPhase, GameSource, SubjectIdentity, ImageHit } from '../../../shared/agent.ts';
import type { WebMode } from '../common.ts';
import { identityFrom, mergeHeld, completeSelection } from './images.ts';
import { toIdentifyAction } from '../actions.ts';
import { normUrl, isSel, verifyProposals } from '../verify.ts';
import type { Sel } from '../verify.ts';
import { generalInstructions } from '../instructions.ts';
import { knownImages, knownPages } from '../mission.ts';
import type { MissionRun, Run } from '../mission.ts';

export const MAX_GAME_STEPS = 50;

export const GAME_SOURCE_STEPS = 18;

const MAX_GAME_SOURCES = 40;
/** Pictures of other miniatures shown as references in one «look» (game survey). */

export const MAX_COMPARE = 4;

export interface SurveyState {
  phase: SurveyPhase;
  /** Identified in this run, by miniature ref. */
  identities: Map<string, SubjectIdentity>;
}

/**
 * Game survey: phase 1 finds the sources for the whole game; phase 2 works out which miniature is
 * which, and which pictures show which. Everything found is stored for the game.
 */
export function surveyInstructions(game: GameFocus, state: SurveyState, mode: WebMode, vision: boolean, img: boolean): string {
  const lookIt = vision && mode !== 'none';
  const list = game.miniatures.map((m) => {
    const found = state.identities.get(m.ref);
    const known = m.identity;
    const status = found ? `identifisert i denne kjøringen som «${found.official_name ?? '?'}»`
      : known?.status === 'confirmed' ? `bekreftet av brukeren som «${known.official_name ?? m.name}»${known.images.length ? ` (offisielt bilde: ${known.images[0]!.image_url})` : ''}`
      : known ? `foreslått tidligere som «${known.official_name ?? '?'}», ikke bekreftet`
      : 'ikke identifisert';
    const wrong = (m.rejected ?? []).map((r) => r.official_name).filter(Boolean);
    return `- ${m.ref} «${m.name}»: ${status}; ${m.images ? `${m.images} lagrede bilder` : 'ingen bilder'}${wrong.length ? `; IKKE: ${wrong.join(', ')}` : ''}`;
  }).join('\n');
  const head = `OPPDRAG: KARTLEGG SPILLET «${game.game}»: kilder og hvem er hvem, for alle miniatyrene samtidig.
Miniatyrene i prosjektet (ref, brukerens navn og det som er kjent):
${list}
Kartleggingen har to faser, og Paintrest styrer overgangen. Det du finner, lagres for spillet: kildene med hva de viser, hvem hver miniatyr er, og bildeforslag til hver miniatyr. Senere agenter (bildejakt og maleplan for hver miniatyr) bygger på det, så de slipper å finne det på nytt.
"known_sources" i konteksten er sider som allerede er funnet for spillet, med rolle ("role") og hvilke miniatyrer de viser ("shows_confirmed" er bekreftet av brukeren, "shows_suggested" er en tidligere agents vurdering). Åpne dem i stedet for å søke dem fram på nytt.`;
  const identify = `Identifiser en miniatyr med ETT JSON-objekt per miniatyr, når du vet nok (det går i begge faser):
  {"action": "identify", "subject": "M2", "official_name": "…", "aliases": ["…"], "edition": "…", "faction": "…", "description": "hvordan figuren ser ut",
   "images": [{"image_url": "https://…", "page_url": "https://…", "kind": "concept_art|official|render"}], "painter": null, "confidence": "high|medium|low", "why": "…",
   "sources": [{"url": "https://…", "title": "…"}]}
Navnet i Paintrest er brukerens eget og kan være kort, uoffisielt eller på norsk. Bilder må være fra en side du har åpnet${img ? ' eller fra et bildesøk' : ''}. Ikke identifiser miniatyrer som er bekreftet av brukeren på nytt, og velg aldri det som står som «IKKE».`;
  if (state.phase === 'sources') {
    return `

${head}

FASE 1 AV 2: KILDER FOR SPILLET (høyst ${GAME_SOURCE_STEPS} verktøysteg)
Finn de beste kildene for HELE spillet, ikke for én figur. Sider som viser mange figurer samtidig, er mest verdt.
${img ? `Begynn med bredt bildesøk: «${game.game} miniatures», «${game.game} painted», «${game.game} painted miniatures reddit» og «${game.game} concept art».
` : ''}Let etter:
- Offisielle kilder: utgiverens produktsider, kampanjen på Kickstarter eller Gamefound (hovedside, oppdateringer og tillegg), BoardGameGeek (bildegalleri og filer: regelbok og komponentliste) og spillets wiki. De viser ofte alle figurene med navn, og konseptkunst.
- Malt av andre: gallerier, malerapporter og tråder som viser mange av figurene malt, på flere språk (Reddit, BGG, blogger, Putty&Paint, koreanske og japanske blogger).
- Maleguider: guider og videoer for spillet, fraksjonene eller figurene.
Åpne sidene som viser flest figurer. Noter hvilke miniatyrer (ref) hver side viser.
Sammenlign også med listen over: finn figurer i spillet som MANGLER i prosjektet, helst fra komponentlisten, regelboka eller kampanjen. Ta bare med figurer fra grunnspillet og utvidelsene i prosjektet ("project.expansions_in_project").
${identify}
Gå videre med {"action": "next_phase", "why": "kort grunn"} når du har gode kilder. Paintrest flytter deg uansett etter ${GAME_SOURCE_STEPS} steg.`;
  }
  return `

${head}

FASE 2 AV 2: HVEM ER HVEM
Bruk kildene fra fase 1. Gå gjennom miniatyrene, helst de som ikke er identifisert eller mangler bilder:
1. Identifiser hver miniatyr du kan, med "identify" (én gang per miniatyr).
2. Finn ut hvilke bilder som viser hvilken miniatyr${lookIt ? `: bruk «look» med "compare_with" for å få de offisielle bildene vist først, og spør hvilke kandidater som viser hvilken miniatyr. Sammenlign form, positur, våpen og base, ikke farger` : ', ut fra teksten rundt bildene'}.
3. Bruk flere språk og spillets egne navn når du søker. Gruppebilder er bra: en figur er ofte med på bilder av flere.
${identify}
Avslutt med ETT JSON-objekt:
  {"action": "final", "message": "kort norsk oppsummering: hva du fant, og hva som mangler", "proposals": [ … ], "game_sources": [ … ]}
"proposals": ETT reference_selection-forslag per miniatyr du fant bilder, videoer eller maleguider til, med "subject" (ref), og ETT catalog_subject-forslag per miniatyr som MANGLER i prosjektet (se under). For hvert bilde: "confidence": "high|medium|low", "reason": "norsk begrunnelse", "original_text": "kort utdrag på originalspråket eller null", og "kind". I payload kan du også ha "videos" og "guides" (som i bildejakten) og "sources_read" med norsk sammendrag. Ta bare med bilder du har grunn til å tro viser akkurat den miniatyren.
"game_sources": kildene for hele spillet, høyst ${MAX_GAME_SOURCES}:
  [{"url": "https://…", "title": "…", "role": "official|painted|guide|other", "shows": ["M1", "M3", "N1"], "summary": "norsk: hva siden viser, og hvorfor den er nyttig"}]
  "shows" er miniatyrene siden viser, så langt du kan avgjøre, også nye ("N1" …). Ta med sider du har åpnet eller sett i søk.
Miniatyrer som MANGLER i prosjektet, foreslår du som catalog_subject, med kilder som viser at figuren finnes:
  {"type": "catalog_subject", "evidence": "documented|synthesized", "uncertainty": [{"path": "physical_count", "reason": "…"}],
   "payload": {"key": "N1", "name": "offisielt navn", "grouping": "single|group", "physical_count": 1, "expansion_name": "navn fra project.expansions_in_project, eller null for grunnspillet",
    "category_label": null, "count_basis": "documented|inferred", "grouping_basis": "documented|inferred", "note": "hvor du fant den",
    "sources": [{"url": "https://…", "title": "…"}],
    "identity": {"official_name": "…", "aliases": [], "edition": "…", "faction": "…", "description": "…", "images": [{"image_url": "https://…", "page_url": "https://…", "kind": "concept_art|official|render"}], "why": "…"}}}
  - "key" (N1, N2 …) bruker du i "shows" for sider som viser den nye miniatyren. "identity" er valgfri, men gjør senere bildejakt raskere.
  - Malegruppe ("group") når flere like figurer males likt (for eksempel 6 soldater); ellers enkeltfigur.
  - Ikke foreslå miniatyrer som allerede finnes i listen (sammenlign navnene og de offisielle navnene), eller som står i "your_pending_proposals". Er du usikker på om en figur i listen er den samme, la den være.
  - Figurer fra utvidelser som ikke er med i prosjektet, foreslår du ikke; nevn dem kort i meldingen.
Lag ikke andre forslagstyper enn reference_selection og catalog_subject i dette oppdraget.`;
}

export const SURVEY_TEXT: Record<SurveyPhase, string> = {
  sources: 'Fase 1 av 2: finner kilder for hele spillet',
  match: 'Fase 2 av 2: finner ut hvem som er hvem',
};

export async function finishSurvey(checked: { proposals: unknown[]; warnings: string[] }, raw: unknown[], game: GameFocus, survey: SurveyState,
  opened: Map<string, PageResult>, searched: Map<string, SearchHit>, hostedOpened: Set<string>, videoInfo: ((url: string) => Promise<VideoInfo>) | undefined, imageHits: Map<string, ImageHit>) {
  const all = checked.proposals as Sel[];
  for (const m of game.miniatures) {
    const rawSel = raw.filter(isSel).filter((p) => String(p.payload.subject ?? '') === m.ref);
    const found = survey.identities.get(m.ref) ?? null;
    if (!rawSel.length && !found?.images.length) continue;
    const mine = all.filter((p) => isSel(p) && String(p.payload.subject ?? '') === m.ref);
    await completeSelection(mine, rawSel, m, found, checked.warnings, opened, searched, hostedOpened, videoInfo, imageHits);
    for (const p of mine) if (!all.includes(p)) all.push(p);
  }
}

/**
 * Missing miniatures the survey proposes (catalog_subject): «key» is kept only in the form N1, N2 …;
 * «identity» is checked like phase 1's (pictures from opened pages or image searches, sources seen) and
 * removed when nothing in it holds. Returns the keys, which game sources may refer to.
 */
export function checkNewMiniatures(proposals: unknown[], opened: Map<string, PageResult>, searched: Map<string, SearchHit>,
  imageHits: Map<string, ImageHit>, hostedOpened: Set<string>): string[] {
  const keys: string[] = [];
  for (const raw of proposals) {
    const p = raw as { type?: string; payload?: Record<string, unknown> };
    if (p?.type !== 'catalog_subject' || !p.payload) continue;
    const key = typeof p.payload.key === 'string' && /^N\d{1,3}$/.test(p.payload.key) ? p.payload.key : null;
    if (key && !keys.includes(key)) keys.push(key);
    else delete p.payload.key;
    const v = p.payload.identity;
    if (!v || typeof v !== 'object') { delete p.payload.identity; continue; }
    const { identity } = identityFrom(toIdentifyAction(v as Record<string, unknown>), opened, searched, imageHits, hostedOpened);
    if (identity.official_name || identity.description || identity.images.length) p.payload.identity = identity;
    else delete p.payload.identity;
  }
  return keys;
}

/** Joins the survey's final answer with one given earlier, per miniature. */

export function mergeSurvey(final: unknown[], held: unknown[]): unknown[] {
  if (!held.length) return final;
  const subjects = new Set([...final, ...held].filter(isSel).map((p) => String(p.payload.subject ?? '')));
  // Other proposals (missing miniatures) from the earlier answer are kept, unless the final answer has one with the same name.
  const nameOf = (p: unknown) => String((p as { payload?: { name?: unknown } })?.payload?.name ?? '').trim().toLowerCase();
  const finalNames = new Set(final.filter((p) => !isSel(p)).map(nameOf));
  const others = [...final.filter((p) => !isSel(p)), ...held.filter((p) => !isSel(p) && !finalNames.has(nameOf(p)))];
  return [...others, ...[...subjects].flatMap((ref) => mergeHeld(final.filter(isSel).filter((p) => String(p.payload.subject ?? '') === ref),
    held.filter(isSel).filter((p) => String(p.payload.subject ?? '') === ref)))];
}

/**
 * The survey's sources for the whole game: only pages opened or found by a search in this run,
 * roles from a fixed list, and «shows» limited to the project's miniatures. At most MAX_GAME_SOURCES.
 */
export function verifyGameSources(raw: unknown[], opened: Map<string, PageResult>, searched: Map<string, SearchHit>, hostedOpened: Set<string>,
  refs: Set<string>, warnings: string[]): GameSource[] {
  const out = new Map<string, GameSource>();
  let dropped = 0;
  const str = (x: unknown, n: number) => (typeof x === 'string' && x.trim() ? x.trim().slice(0, n) : null);
  for (const r of raw) {
    const o = (r && typeof r === 'object' ? r : {}) as Record<string, unknown>;
    const url = str(o.url, 2000);
    if (!url || !/^https?:\/\//.test(url)) { dropped++; continue; }
    const key = normUrl(url);
    const page = opened.get(key);
    const hit = searched.get(key);
    const viaUib = hostedOpened.has(key);
    if (!page && !hit && !viaUib) { dropped++; continue; }
    const shows = (Array.isArray(o.shows) ? o.shows : []).filter((x): x is string => typeof x === 'string' && refs.has(x));
    const prev = out.get(key);
    if (prev) { prev.shows = [...new Set([...prev.shows, ...shows])]; continue; }
    if (out.size >= MAX_GAME_SOURCES) continue;
    out.set(key, {
      url: page?.url ?? hit?.url ?? url, title: page?.title ?? hit?.title ?? str(o.title, 200) ?? url,
      role: (['official', 'painted', 'guide', 'other'] as const).find((x) => x === o.role) ?? 'other',
      shows: [...new Set(shows)], summary: str(o.summary, 600), read: !!page || viaUib,
    });
  }
  if (dropped) warnings.push(`Fjernet ${dropped} kilde(r) for spillet som agenten ikke hadde søkt fram eller åpnet.`);
  return [...out.values()];
}

/** Keeps YouTube videos that YouTube (oEmbed) or this turn's search confirms; at most MAX_VIDEOS. */

/** The game survey: phase 1 finds the sources for the whole game, phase 2 works out who is who. */
export function gameSurvey(run: Run, game: GameFocus): MissionRun {
  const survey: SurveyState = { phase: 'sources', identities: new Map() };
  const gameRefs = new Map((game.miniatures ?? []).map((m) => [m.ref, m]));
  /** Data URLs of each miniature's official picture, for «look» with compare_with. */
  const refImages = new Map<string, string | null>();
  // A final answer given while finding sources is kept; the survey goes on to who is who.
  let held: { message: string; proposals: unknown[]; game_sources?: unknown[] } | null = null;
  let phaseStart = 0;

  // Pictures and pages from earlier identifications count as seen.
  for (const m of game.miniatures ?? []) knownImages(run, m.identity?.images ?? []);
  knownPages(run, (game.miniatures ?? []).flatMap((m) => m.identity?.sources ?? []));

  const startMatch = (note: string) => {
    survey.phase = 'match';
    phaseStart = run.steps;
    run.rebuild();
    run.emit({ type: 'phase', phase: 'match', text: SURVEY_TEXT.match });
    run.tell(`${note} Fase 2 starter nå: hvem er hvem. Du har ${Math.max(0, run.maxSteps - run.steps)} verktøysteg igjen. Avslutt med final, med forslag per miniatyr og "game_sources".`);
  };
  /** The official picture of a miniature, for «look» (found in this run, or known from before). */
  const refImage = async (ref: string): Promise<string | null> => {
    if (refImages.has(ref)) return refImages.get(ref)!;
    const id = survey.identities.get(ref) ?? gameRefs.get(ref)?.identity ?? null;
    let out: string | null = null;
    if (id && run.deps.imageAsDataUrl) {
      const best = [...id.images].sort((a, b) => Number(a.kind === 'concept_art') - Number(b.kind === 'concept_art'));
      for (const u of best.flatMap((i) => [i.image_url, i.thumbnail_url]).filter((x): x is string => !!x)) {
        try { out = await run.deps.imageAsDataUrl(u); break; } catch { /* next */ }
      }
    }
    refImages.set(ref, out);
    return out;
  };
  const finish: MissionRun['finish'] = async (a) => {
    const raw = mergeSurvey(a.proposals, held?.proposals ?? []);
    const checked = verifyProposals(raw, run.opened, run.searched, run.imageHits, run.hostedOpened);
    checked.proposals = checked.proposals.filter((p) => isSel(p) && gameRefs.has(String(p.payload.subject)) || !isSel(p));
    await finishSurvey(checked, raw, game, survey, run.opened, run.searched, run.hostedOpened, run.deps.videoInfo, run.imageHits);
    // Missing miniatures: their identification is checked like any other, and their keys (N1 …) may be used in «shows».
    const keys = checkNewMiniatures(checked.proposals, run.opened, run.searched, run.imageHits, run.hostedOpened);
    const sources = verifyGameSources([...(a.game_sources ?? []), ...(held?.game_sources ?? [])], run.opened, run.searched, run.hostedOpened, new Set([...gameRefs.keys(), ...keys]), checked.warnings);
    run.emit({ ...run.final(a.message || held?.message || '', checked.proposals, checked.warnings),
      identities: [...survey.identities].map(([subject_ref, identity]) => ({ subject_ref, identity })), game_sources: sources });
  };

  return {
    maxSteps: MAX_GAME_STEPS,
    extraRounds: 14,
    instructions: (o) => generalInstructions(o, {
      maxSteps: MAX_GAME_STEPS,
      lookMore: o.vision && o.mode !== 'none' ? `
I kartleggingen kan "look" også ha "compare_with": ["M1", "M3"] (høyst ${MAX_COMPARE} miniatyrer). Da viser Paintrest de offisielle bildene av dem først, merket med ref og navn, og du kan spørre hvilke kandidater som viser hvilken miniatyr.` : '',
      task: surveyInstructions(game, survey, o.mode, o.vision, o.imageSearch && o.mode !== 'none'),
    }),
    begin: async () => run.emit({ type: 'phase', phase: 'sources', text: SURVEY_TEXT.sources }),
    onAction: async (action) => {
      if (action.action === 'identify') {
        const ref = action.subject ?? '';
        const m = gameRefs.get(ref);
        if (!m) {
          run.tell(`"subject" må være en av miniatyrene: ${[...gameRefs.keys()].join(', ')}.`);
          return true;
        }
        if (m.identity?.status === 'confirmed') {
          run.tell(`${ref} er allerede bekreftet av brukeren. Identifiser de andre.`);
          return true;
        }
        const wrongUrls = new Set((m.rejected ?? []).flatMap((r) => r.image_urls.map(normUrl)));
        const checked = identityFrom(action, run.opened, run.searched, run.imageHits, run.hostedOpened, wrongUrls);
        const wrongName = (m.rejected ?? []).find((r) => r.official_name && checked.identity.official_name
          && r.official_name.trim().toLowerCase() === checked.identity.official_name.trim().toLowerCase());
        if (wrongName) {
          run.tell(`Brukeren har sagt at «${wrongName.official_name}» ikke er ${ref}. Finn riktig figur, eller la den være.`);
          return true;
        }
        if (!(checked.identity.official_name || checked.identity.description || checked.identity.images.length)) {
          run.tell(`Identifiseringen av ${ref} var tom. Ta med navn, beskrivelse eller bilder, eller la den være.`);
          return true;
        }
        survey.identities.set(ref, checked.identity);
        refImages.delete(ref);
        run.rebuild();
        run.emit({ type: 'identity', identity: checked.identity, subject_ref: ref });
        run.trace.push({ action: 'identify', target: `${ref}: ${checked.identity.official_name ?? 'uten navn'}`, result: (checked.identity.why ?? '').slice(0, 160) });
        run.tell(`Registrert: ${ref} er «${checked.identity.official_name ?? 'uten navn'}»${checked.identity.images.length ? ` med ${checked.identity.images.length} offisielle bilder` : ''}.`
          + (checked.dropped.length ? ` Disse bildene ble ikke godtatt (ikke fra en åpnet side eller et bildesøk): ${checked.dropped.slice(0, 3).join(', ')}.` : '') + ' Fortsett.');
        return true;
      }
      if (action.action === 'next_phase') {
        if (survey.phase === 'sources') startMatch('Greit.');
        else run.tell('Dette er siste fase. Avslutt med final.');
        return true;
      }
      if (action.action === 'final' && survey.phase === 'sources' && run.mode !== 'none' && run.steps < run.maxSteps) {
        held = { message: action.message, proposals: action.proposals, game_sources: action.game_sources };
        startMatch('Svaret ditt er tatt vare på.');
        return true;
      }
      return false;
    },
    beforeTool: async () => {
      if (survey.phase !== 'sources' || run.steps - phaseStart < GAME_SOURCE_STEPS) return false;
      startMatch(`Fase 1 har brukt sine ${GAME_SOURCE_STEPS} steg.`);
      return true;
    },
    // The official pictures of the miniatures asked about go first, labelled.
    compare: async (refs) => {
      const references: { label: string; image: string }[] = [];
      for (const ref of [...new Set(refs)].filter((r) => gameRefs.has(r)).slice(0, MAX_COMPARE)) {
        const image = await refImage(ref);
        const id = survey.identities.get(ref) ?? gameRefs.get(ref)!.identity;
        if (image) references.push({ label: `${ref} «${id?.official_name ?? gameRefs.get(ref)!.name}»`, image });
      }
      return references;
    },
    finish,
    // Out of rounds: the survey still delivers its identifications, and an answer kept earlier.
    outOfRounds: async () => {
      if (!held && !survey.identities.size) return false;
      await finish({ message: held?.message || 'Agenten ble ikke ferdig innen grensen for antall steg, men dette ble funnet.', proposals: [] });
      return true;
    },
  };
}
