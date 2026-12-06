/** Mission: the image hunt for one miniature, in three phases (identify, painted, guides). (R-5: moved from server/research-agent.ts.) */
import type { PageResult, VideoInfo } from '../../fetch-page.ts';
import { youtubeId } from '../../fetch-page.ts';
import type { SearchHit } from '../../search.ts';
import { hostOf } from '../../../shared/url.ts';
import type { KnownIdentity, ImageFocus, HuntPhase, IdentityImage, SubjectIdentity, ImageHit } from '../../../shared/agent.ts';
import { MAX_LOOK } from '../common.ts';
import type { WebMode } from '../common.ts';
import type { IdentifyAction } from '../actions.ts';
import { normUrl, isSel, checkSourcesRead, verifyProposals } from '../verify.ts';
import { generalInstructions } from '../instructions.ts';
import { knownImages, knownPages } from '../mission.ts';
import type { MissionRun, Run } from '../mission.ts';
import type { Sel } from '../verify.ts';

export interface HuntState {
  phase: HuntPhase;
  identity: SubjectIdentity | null;
  /** True when the identity was confirmed by the user before this run (phase 1 skipped). */
  confirmed: boolean;
}

/** A painting guide found in phase 3: a page that explains how the figure (or its faction) is painted. */

interface GuideFound {
  url: string;
  title: string;
  site: string;
  /** Whether the agent read the page (Paintrest or UiB opened it), or only saw it in a search. */
  read: boolean;
  why: string | null;
  /** Paints the guide names, as written there. */
  paints: string[];
  language: string | null;
}

/** A video the agent found, confirmed by YouTube. */

interface VideoFound {
  url: string;
  video_id: string;
  title: string;
  channel: string | null;
  thumbnail_url: string | null;
  why: string | null;
}

export const MAX_IMAGE_STEPS = 30;
/** Steps for phase 1 of an image hunt (identify the figure); skipped when the user has confirmed who it is. */

export const IDENTIFY_STEPS = 10;
/** Steps kept for phase 3 (painting guides); phase 2 ends when only these are left, or earlier when the agent says so. */

export const GUIDE_STEPS = 8;

const MAX_VIDEOS = 8;

const MAX_GUIDES = 8;
/** Game survey: more steps, since it covers every miniature; the first ones go to finding the sources. */

export function identityText(id: SubjectIdentity): string {
  const lines = [
    `- Offisielt navn: ${id.official_name ?? 'ukjent'}${id.aliases.length ? ` (også kalt: ${id.aliases.join(', ')})` : ''}`,
    id.edition ? `- Hører til: ${id.edition}` : '',
    id.faction ? `- Rolle eller fraksjon: ${id.faction}` : '',
    id.description ? `- Slik ser den ut: ${id.description}` : '',
    ...id.images.map((i) => `- Offisielt bilde (${i.kind === 'concept_art' ? 'konseptkunst' : i.kind === 'render' ? 'render' : 'offisielt foto av miniatyren'}): ${i.image_url} (side: ${i.page_url})`),
    id.painter ? `- Offisielt malt av: ${id.painter}` : '',
  ];
  return lines.filter(Boolean).join('\n');
}

/** The names to search with: the official name and other names first, then the user's own. */

function searchNames(focus: ImageFocus, id: SubjectIdentity | null): string[] {
  const all = [id?.official_name, ...(id?.aliases ?? []), focus.subject_name].filter((x): x is string => !!x && !!x.trim());
  const seen = new Set<string>();
  return all.filter((n) => !seen.has(n.toLowerCase()) && !!seen.add(n.toLowerCase())).slice(0, 4);
}

/**
 * The image hunt, in three phases that Paintrest switches between:
 * 1 identify the figure, 2 find how others painted it, 3 find painting guides.
 * What phase 1 finds (name, other names, description, official pictures) is used in phases 2 and 3.
 */
export function huntInstructions(focus: ImageFocus, hunt: HuntState, mode: WebMode, vision: boolean, img: boolean): string {
  const lookIt = vision && mode !== 'none';
  const mine = (focus.user_images ?? []).slice(0, 12);
  const tagged = (focus.tagged_sources ?? []).slice(0, 12);
  const rejected = (focus.rejected ?? []).slice(0, 5);
  const id = hunt.identity;
  const names = searchNames(focus, id);
  const name = names[0] ?? focus.subject_name;
  const userBlock = mine.length ? `
Brukeren har allerede funnet ${mine.length === 1 ? 'dette bildet' : 'disse bildene'} av figuren selv (for eksempel i Google Bilder):
${mine.map((u) => `- ${u.image_url} (side: ${u.page_url}${u.title ? ` — ${u.title}` : ''})`).join('\n')}
Bruk dem som fasit og som spor: ${lookIt ? 'se på dem med «look» for å vite hvordan figuren ser ut, ' : ''}bruk sidene, nettstedene og titlene til å finne flere bilder (samme maler, samme tråd, samme butikk, lignende søkeord), og let etter andre vinkler og andre maleres versjoner. Ikke foreslå disse bildene på nytt.` : '';
  const taggedBlock = tagged.length ? `
Brukeren har merket ${tagged.length === 1 ? 'denne siden' : 'disse sidene'} som at de viser figuren («Viser figuren»):
${tagged.map((t) => `- ${t.url} — ${t.title}${t.summary ? ` (${t.summary.slice(0, 200)})` : ''}`).join('\n')}
${hunt.phase === 'identify' ? 'Åpne dem FØRST. De er det sikreste sporet til hvem figuren er og hvordan den ser ut.' : 'Bruk dem som spor (samme maler, samme tråd, samme nettsted), og ta med bildene derfra som viser figuren.'}` : '';
  const rejectedBlock = rejected.length ? `
Brukeren har sagt at dette IKKE er figuren. Ikke velg det igjen:
${rejected.map((r) => `- ${r.official_name ?? 'uten navn'}${r.image_urls.length ? ` (bilder: ${r.image_urls.slice(0, 3).join(', ')})` : ''}`).join('\n')}` : '';
  const head = `OPPDRAG: BILDEJAKT for miniatyren «${focus.subject_name}» (${focus.subject_ref}) fra spillet «${focus.game}».
Slike bilder er vanskelige å finne og ofte dårlig merket. Jakten har tre faser, og Paintrest styrer overgangen mellom dem:
1. identifiser figuren (navn, beskrivelse og offisielle bilder), 2. finn bilder fra andre som har malt den, 3. finn maleguider.
Det du finner i fase 1, bruker du i fase 2 og 3. Åpne sider i known_sources direkte når de er relevante, i stedet for å søke dem fram på nytt.`;
  const suggested = (focus.suggested_sources ?? []).filter((x) => !tagged.some((t) => t.url === x.url)).slice(0, 12);
  const suggestedBlock = suggested.length ? `
Kartleggingen av spillet fant ${suggested.length === 1 ? 'denne siden' : 'disse sidene'}, som trolig viser figuren (ikke bekreftet av brukeren):
${suggested.map((t) => `- ${t.url} — ${t.title}${t.summary ? ` (${t.summary.slice(0, 200)})` : ''}`).join('\n')}
${hunt.phase === 'identify' ? 'Åpne dem tidlig, og kontroller at de viser riktig figur.' : 'Bruk dem som spor, og ta med bildene derfra som faktisk viser figuren.'}` : '';
  const context = `${userBlock}${taggedBlock}${suggestedBlock}${rejectedBlock}`;

  if (hunt.phase === 'identify') {
    const earlier = focus.identity && focus.identity.status === 'proposed' ? `
En tidligere jakt foreslo dette, men brukeren har ikke bekreftet det:
${identityText(focus.identity)}
Kontroller det: åpne kildene eller se på bildene. Stemmer det, bruk det (gjerne med det samme), og rett eller utfyll det som mangler.` : '';
    return `

${head}${context}${earlier}

FASE 1 AV 3: IDENTIFISER FIGUREN (høyst ${IDENTIFY_STEPS} verktøysteg)
Før du leter etter malte bilder, må du vite nøyaktig hvilken figur dette er. Navnet «${focus.subject_name}» er brukerens eget, og det kan være kort, uoffisielt, på norsk eller feilstavet.
Finn:
1. Spillet: hvilken utgave, utvidelse, Kickstarter-tillegg eller kampanje figuren hører til. Bruk "project" i konteksten (utgiver, år og utvidelser).
2. Figurens offisielle navn, og andre navn den går under: navnet på kortet eller i regelboka, navnet i kampanjen, navnet på skulpturen og oversettelser.
3. Beskrivelse: rolle eller fraksjon, og hvordan figuren ser ut (positur, våpen, klær eller rustning, vesen, base og særtrekk). Bygg på regelbok, komponentliste, kort og kampanjetekst.
4. Offisielle bilder, høyst 3: helst konseptkunst eller illustrasjonen av figuren, som viser fargene og uttrykket designeren tenkte. Ta også gjerne med et bilde av selve miniatyren (offisielt malt, eller render eller 3D-modell), som viser formen.
${img ? `Begynn gjerne med bildesøk, for eksempel «${focus.game} ${focus.subject_name}», «${focus.game} ${focus.subject_name} miniature» og «${focus.game} concept art». Utgiverens og kampanjens bilder dukker ofte opp der.
` : ''}Let i denne rekkefølgen:
${tagged.length ? '- sidene brukeren har merket (over),\n' : ''}- utgiverens nettside og nettbutikk: produktsiden for spillet, utvidelsen eller figuren,
- kampanjen på Kickstarter eller Gamefound: hovedsiden, oppdateringene («updates») og tilleggene («add-ons»), som ofte har konseptkunst og malte figurer,
- BoardGameGeek: spillets side, bildegalleriet og filene (regelbok og komponentliste),
- spillets wiki eller fan-wiki.
Kampanjer får ofte en profesjonell maler til å male figurene («painted by …», «miniatures painted by …», «paintwork by …»). Noter navnet; det er et spor i fase 2.
Avgjør hvilke bilder som faktisk viser figuren${lookIt ? ' (bruk «look»)' : ' ut fra teksten rundt bildene'}.
Avslutt fasen med ETT JSON-objekt:
  {"action": "identify", "official_name": "…", "aliases": ["…"], "edition": "grunnspill, utvidelse eller tillegg", "faction": "rolle eller fraksjon",
   "description": "hvordan figuren ser ut: positur, våpen, klær, base, særtrekk",
   "images": [{"image_url": "https://…", "page_url": "https://…", "kind": "concept_art|official|render"}],
   "painter": "navn eller null", "confidence": "high|medium|low", "why": "hvorfor du er sikker på at dette er riktig figur",
   "sources": [{"url": "https://…", "title": "…"}]}
Bildene må være fra bildelisten på en side du har åpnet${img ? ' eller fra et bildesøk' : ''}. Kildene må være søkt fram eller åpnet.
Finner du ikke alt, svar med det du fant: sett ukjente felt til null, og la "images" være tom hvis du ikke fant offisielle bilder. Si i "why" hva du prøvde.
Ikke svar med final i fase 1.`;
  }

  const idText = id && (id.official_name || id.description || id.images.length)
    ? `Figuren er identifisert${hunt.confirmed ? ' (bekreftet av brukeren)' : ''}:
${identityText(id)}
Bruk dette i resten av jakten: søk med det offisielle navnet og de andre navnene, ikke bare med brukerens navn. Avgjør om et bilde viser figuren ut fra beskrivelsen og de offisielle bildene${lookIt && id.images.length ? '. Når du bruker «look», viser Paintrest det offisielle bildet først som referanse' : ''}.`
    : `Figuren ble ikke sikkert identifisert${id?.description ? `. Det som er kjent: ${id.description}` : ''}. Vær ekstra nøye med å avgjøre om et bilde viser riktig figur.`;
  const format = `For hvert bilde i "images" i reference_selection, legg til:
  "confidence": "high|medium|low", "reason": "norsk begrunnelse", "original_text": "kort utdrag på originalspråket eller null"
og legg til i payload:
  "sources_read": [{"url": "https://…", "language": "ko", "summary": "norsk sammendrag av hva siden viser og sier om figuren", "original_excerpt": "kort utdrag på originalspråket"}],
  "videos": [{"url": "https://www.youtube.com/watch?v=…", "why": "norsk: hva videoen trolig viser"}],
  "guides": [{"url": "https://…", "title": "…", "why": "norsk: hva guiden viser", "paints": ["produsent og navn, slik guiden skriver dem"], "language": "en"}]
Lag ETT reference_selection-forslag for ${focus.subject_ref}. Lag ikke andre forslagstyper i dette oppdraget.`;

  if (hunt.phase === 'painted') {
    const q = names.slice(0, 2);
    return `

${head}${context}

FASE 2 AV 3: MALT AV ANDRE
${idText}
Finn ut om noen har malt figuren, og samle de beste bildene. Arbeid slik:
${img ? `0. BILDESØK FØRST, bredt, slik en person gjør i Google Bilder: ${q.map((n) => `«${focus.game} ${n} painted»`).join(', ')}, «${focus.game} painted minis», «${focus.game} miniatures painted reddit». Korte søk uten anførselstegn. Gir et søk mange treff for hele spillet, er det bra: figuren er ofte med på bilder av flere figurer.
   ${lookIt ? `Se på kandidatene med «look» i bunker på ${MAX_LOOK}, og behold bare bilder der figuren faktisk er med. Åpne en side bare når du trenger teksten (maler, farger); mange sider kan ikke åpnes.` : 'Vurder kandidatene ut fra tittelen og siden de kommer fra.'}
` : ''}1. ${id?.painter ? `Maleren fra kampanjen, ${id.painter}: portefølje, blogg, Putty&Paint, CoolMiniOrNot.` : 'Maleren fra kampanjen, hvis navnet dukker opp: portefølje, blogg, Putty&Paint, CoolMiniOrNot.'}
2. Søk bredt og på flere språk. Malere legger ofte ut bilder på koreanske (Naver-blogg, Tistory), japanske, kinesiske, polske, spanske og tyske blogger og forum, og på Reddit (for eksempel r/minipainting) og BoardGameGeek. Søk med spillets navn og ${names.length > 1 ? `figurens navn (${names.map((n) => `«${n}»`).join(', ')})` : 'figurens navn'}, også translitterert, sammen med ord som «painted», «도색», «塗装», «malowanie» og «pintado».
3. Åpne mange sider: gallerier, malerapporter, Reddit-tråder og BGG-bilder. En side som viser hele fraksjonen kan ha figuren uten navn. Sammenlign med de offisielle bildene${lookIt ? ' med «look»' : ''}: form, positur, våpen og base, ikke farger.
4. Foreslå heller for mange enn for få: opptil 20 bilder, sortert etter sikkerhet. Ta med de offisielle bildene. Brukeren ser på bildene og avgjør.
5. Oversett: skriv på norsk hvorfor hvert bilde trolig viser figuren, og ta med den korte originalteksten (på kildens språk) som begrunnelsen bygger på.
6. Ser du en side som forklarer hvordan figuren er malt, eller som nevner malinger, noter den til fase 3.
Når du har nok bilder, gå videre med {"action": "next_phase", "why": "kort grunn"}. Paintrest flytter deg uansett til fase 3 når det er ${GUIDE_STEPS} verktøysteg igjen. Hold oversikt over bildene du har funnet; de skal med i forslaget til slutt.

Forslaget lager du til slutt i fase 3:
${format}`;
  }

  return `

${head}${context}

FASE 3 AV 3: MALEGUIDER (de siste verktøystegene)
${idText}
Finn guider for å male akkurat denne figuren, ellers for fraksjonen eller spillet:
1. Skrevne guider og malerapporter som oppgir malinger og fremgangsmåte: blogger, forum, Reddit, BGG-tråder og produsentenes egne artikler. Søk for eksempel «${name} painting guide», «how to paint ${name}», «${focus.game} painting guide», «${focus.game} paint scheme», «${name} 도색» og «${name} 塗装». Sider fra fase 2 som forklarer metode eller nevner malinger, teller også.
2. YouTube: malevideoer av figuren eller fraksjonen («${name} painting», «speed paint», «도색»). Du kan ikke se videoene. Skriv hva videoen trolig viser, ut fra tittel og søketreff. Paintrest henter tittel og kanal selv. Høyst ${MAX_VIDEOS}.
3. Åpne de 2–4 beste guidene, og noter hvilke malinger de bruker (eksakt som guiden skriver dem).
Avslutt med final, med ALT fra jakten i forslaget: bildene fra fase 2 (opptil 20, sortert etter sikkerhet, med de offisielle bildene), videoene og guidene (høyst ${MAX_GUIDES}).
${format}`;
}

export const PHASE_TEXT: Record<HuntPhase, string> = {
  identify: 'Fase 1 av 3: identifiserer figuren (navn, beskrivelse og offisielle bilder)',
  painted: 'Fase 2 av 3: leter etter bilder fra andre som har malt den',
  guides: 'Fase 3 av 3: leter etter maleguider og videoer',
};

export function emptyIdentity(why: string): SubjectIdentity {
  return { official_name: null, aliases: [], edition: null, faction: null, description: null, images: [], painter: null, confidence: null, why, sources: [] };
}

export function withoutStatus(k: KnownIdentity): SubjectIdentity {
  const { status: _status, ...rest } = k;
  return rest;
}

/**
 * Phase 1's answer, checked: pictures must be on a page opened in this run or in an image search
 * (or carried over from an earlier identification), and not among those the user rejected. Sources
 * must be opened or found by a search. What fails the check is left out and listed in `dropped`.
 */
export function identityFrom(a: IdentifyAction, opened: Map<string, PageResult>, searched: Map<string, SearchHit>,
  imageHits: Map<string, ImageHit> = new Map(), hostedOpened: Set<string> = new Set(), rejectedUrls: Set<string> = new Set()): { identity: SubjectIdentity; dropped: string[] } {
  const dropped: string[] = [];
  const images: IdentityImage[] = [];
  for (const i of a.images.slice(0, 8)) {
    if (images.length >= 3) break;
    const img = normUrl(i.image_url);
    if (rejectedUrls.has(img)) { dropped.push(i.image_url); continue; }
    if (images.some((x) => normUrl(x.image_url) === img)) continue;
    const kind = i.kind === 'concept_art' ? 'concept_art' as const : i.kind === 'render' ? 'render' as const : 'official' as const;
    let page = i.page_url ? opened.get(normUrl(i.page_url)) : undefined;
    if (!page || !page.images.some((x) => normUrl(x.url) === img)) page = [...opened.values()].find((pg) => pg.images.some((x) => normUrl(x.url) === img));
    const hit = imageHits.get(img);
    if (page) {
      const found = page.images.find((x) => normUrl(x.url) === img)!;
      images.push({ image_url: found.url, page_url: page.url, page_title: page.title, site: page.site, kind, thumbnail_url: hit?.thumbnail_url ?? null });
    } else if (hit) {
      images.push({ image_url: hit.image_url, page_url: hit.page_url, page_title: hit.title || hit.site, site: hit.site, kind, thumbnail_url: hit.thumbnail_url });
    } else {
      dropped.push(i.image_url);
    }
  }
  const sources = a.sources.flatMap((s) => {
    const u = normUrl(s.url);
    const page = opened.get(u);
    const hit = searched.get(u);
    if (!page && !hit && !hostedOpened.has(u)) return [];
    return [{ url: page?.url ?? hit?.url ?? s.url, title: page?.title ?? hit?.title ?? s.title ?? s.url }];
  });
  // The pages behind the pictures are sources too.
  for (const i of images) if (!sources.some((s) => normUrl(s.url) === normUrl(i.page_url))) sources.push({ url: i.page_url, title: i.page_title ?? i.page_url });
  const cut = (x: string | null, n: number) => (x ? x.slice(0, n) : null);
  const aliases = [...new Set(a.aliases.map((x) => x.slice(0, 120)))].filter((x) => x.toLowerCase() !== a.official_name?.toLowerCase()).slice(0, 8);
  return {
    identity: {
      official_name: cut(a.official_name, 160), aliases, edition: cut(a.edition, 200), faction: cut(a.faction, 160), description: cut(a.description, 800),
      images, painter: cut(a.painter, 120), confidence: (['high', 'medium', 'low'] as const).find((c) => c === a.confidence) ?? null,
      why: cut(a.why, 600), sources: sources.slice(0, 10),
    },
    dropped,
  };
}

/**
 * The final answer at the end of phase 3, joined with one given earlier in phase 2:
 * pictures, videos, guides and pages read from both, the final answer's first.
 */
export function mergeHeld(final: unknown[], held: unknown[]): unknown[] {
  const h = held.find(isSel);
  if (!h) return final;
  const f = final.find(isSel);
  if (!f) return [...final, h];
  const list = (p: Sel, k: string) => (Array.isArray(p.payload[k]) ? p.payload[k] as unknown[] : []);
  const key = (x: unknown, field: string) => (x && typeof x === 'object' ? String((x as Record<string, unknown>)[field] ?? '') : String(x));
  const join = (k: string, field: string) => {
    const seen = new Set<string>();
    return [...list(f, k), ...list(h, k)].filter((x) => { const id = normUrl(key(x, field)); return !seen.has(id) && !!seen.add(id); });
  };
  const merged: Sel = { ...f, payload: { ...f.payload, images: join('images', 'image_url'), videos: join('videos', 'url'), guides: join('guides', 'url'), sources_read: join('sources_read', 'url') } };
  return final.map((p) => (p === f ? merged : p));
}

/** Keeps the painting guides the agent opened or found in a search in this run; at most MAX_GUIDES. */

function verifyGuides(raw: unknown[], opened: Map<string, PageResult>, searched: Map<string, SearchHit>, hostedOpened: Set<string>, warnings: string[]): GuideFound[] {
  const out: GuideFound[] = [];
  const seen = new Set<string>();
  let dropped = 0;
  const str = (x: unknown, n: number) => (typeof x === 'string' && x.trim() ? x.trim().slice(0, n) : null);
  for (const r of raw) {
    if (out.length >= MAX_GUIDES) break;
    const o = (r && typeof r === 'object' ? r : {}) as Record<string, unknown>;
    const url = typeof r === 'string' ? r : typeof o.url === 'string' ? o.url : '';
    if (!/^https?:\/\//.test(url)) { dropped++; continue; }
    const key = normUrl(url);
    if (seen.has(key)) continue;
    seen.add(key);
    const page = opened.get(key);
    const hit = searched.get(key);
    const viaUib = hostedOpened.has(key);
    if (!page && !hit && !viaUib) { dropped++; continue; }
    out.push({
      url: page?.url ?? hit?.url ?? url, title: page?.title ?? hit?.title ?? str(o.title, 200) ?? url, site: page?.site ?? hostOf(url, ''),
      read: !!page || viaUib, why: str(o.why, 400),
      paints: (Array.isArray(o.paints) ? o.paints : []).flatMap((p) => { const v = str(p, 120); return v ? [v] : []; }).slice(0, 20),
      language: str(o.language, 12) ?? page?.language ?? null,
    });
  }
  if (dropped) warnings.push(`Fjernet ${dropped} maleguide(r) som agenten ikke hadde søkt fram eller åpnet.`);
  return out;
}

/** Pages read, with the agent's summary; only pages Paintrest opened in this run. */

/**
 * Completes one miniature's proposal: the official pictures from the identification go first,
 * videos are kept only when YouTube or the search confirms them, and guides only when the
 * agent opened them or found them in a search. Works from the raw answer, so a proposal with
 * only videos or guides is not lost. Used by the image hunt (one miniature) and the game survey (each).
 */
export async function completeSelection(all: Sel[], rawSel: Sel[], subject: { ref: string; name: string }, id: SubjectIdentity | null, warnings: string[],
  opened: Map<string, PageResult>, searched: Map<string, SearchHit>, hostedOpened: Set<string>, videoInfo: ((url: string) => Promise<VideoInfo>) | undefined,
  imageHits: Map<string, ImageHit>, mine: Set<string> = new Set()) {
  const rawGuides = rawSel.flatMap((p) => (Array.isArray(p.payload.guides) ? p.payload.guides as unknown[] : []));
  const urlOf = (g: unknown) => (typeof g === 'string' ? g : g && typeof g === 'object' && typeof (g as { url?: unknown }).url === 'string' ? (g as { url: string }).url : '');
  const rawVideos = [...rawSel.flatMap((p) => (Array.isArray(p.payload.videos) ? p.payload.videos as unknown[] : [])), ...rawGuides.filter((g) => youtubeId(urlOf(g)))];
  const videos = await verifyVideos(rawVideos, opened, searched, videoInfo, warnings);
  const guides = verifyGuides(rawGuides.filter((g) => !youtubeId(urlOf(g))), opened, searched, hostedOpened, warnings);
  // The caller passes only this miniature's proposals (the hunt has one miniature).
  let sel = all.find((p) => p.type === 'reference_selection');
  if (!sel && (id?.images.length || videos.length || guides.length)) {
    const first = rawSel[0]?.payload;
    sel = { type: 'reference_selection', evidence: 'documented', uncertainty: [], payload: {
      subject: subject.ref, note: typeof first?.note === 'string' ? first.note : null, images: [], sources_read: checkSourcesRead(first?.sources_read, opened),
    } };
    all.push(sel);
  }
  if (!sel) return;
  const images = (Array.isArray(sel.payload.images) ? sel.payload.images : []) as Record<string, unknown>[];
  for (const i of [...(id?.images ?? [])].reverse()) {
    if (images.some((x) => normUrl(String(x.image_url)) === normUrl(i.image_url))) continue;
    const page = opened.get(normUrl(i.page_url));
    const img = page?.images.find((x) => normUrl(x.url) === normUrl(i.image_url));
    const what = i.kind === 'concept_art' ? 'Konseptkunst' : i.kind === 'render' ? 'Render' : 'Offisielt bilde';
    images.unshift({
      image_url: i.image_url, thumbnail_url: i.thumbnail_url ?? imageHits.get(normUrl(i.image_url))?.thumbnail_url ?? null,
      page_url: i.page_url, page_title: i.page_title ?? i.page_url, site: i.site ?? hostOf(i.page_url, ''), creator: page?.author ?? null,
      caption: img?.caption ?? img?.alt ?? `${what} av ${id?.official_name ?? subject.name}`, kind: i.kind === 'concept_art' ? 'concept_art' : 'official',
      confidence: 'high', reason: id?.why ?? null, original_text: img?.context ?? null, page_language: page?.language ?? null,
    });
  }
  // The user's own finds are already theirs; they are not suggested back.
  sel.payload.images = images.filter((i) => !mine.has(normUrl(String(i.image_url))));
  delete sel.payload.anchor;
  sel.payload.videos = videos;
  sel.payload.guides = guides;
}

export async function finishHunt(checked: { proposals: unknown[]; warnings: string[] }, raw: unknown[], focus: ImageFocus, hunt: HuntState,
  opened: Map<string, PageResult>, searched: Map<string, SearchHit>, hostedOpened: Set<string>, videoInfo?: (url: string) => Promise<VideoInfo>, imageHits: Map<string, ImageHit> = new Map()) {
  const mine = new Set((focus.user_images ?? []).map((u) => normUrl(u.image_url)));
  await completeSelection(checked.proposals as Sel[], raw.filter(isSel), { ref: focus.subject_ref, name: focus.subject_name }, hunt.identity, checked.warnings,
    opened, searched, hostedOpened, videoInfo, imageHits, mine);
}

/** The game survey's proposals, one per miniature, each completed as in the image hunt. */

async function verifyVideos(raw: unknown[], opened: Map<string, PageResult>, searched: Map<string, SearchHit>,
  videoInfo: ((url: string) => Promise<VideoInfo>) | undefined, warnings: string[]): Promise<VideoFound[]> {
  const out: VideoFound[] = [];
  const seen = new Set<string>();
  let dropped = 0;
  for (const r of raw) {
    if (out.length >= MAX_VIDEOS) break;
    const o = (r && typeof r === 'object' ? r : {}) as Record<string, unknown>;
    const url = typeof r === 'string' ? r : typeof o.url === 'string' ? o.url : '';
    const id = youtubeId(url);
    if (!id) { dropped++; continue; }
    if (seen.has(id)) continue;
    seen.add(id);
    const why = typeof o.why === 'string' && o.why.trim() ? o.why.trim().slice(0, 400) : null;
    const page = [...opened.values()].find((p) => p.video?.video_id === id);
    if (page?.video) { out.push({ url: page.video.url, video_id: id, title: page.video.title, channel: page.video.channel, thumbnail_url: page.video.thumbnail_url, why }); continue; }
    if (videoInfo) {
      try {
        const v = await videoInfo(url);
        out.push({ url: v.url, video_id: id, title: v.title, channel: v.channel, thumbnail_url: v.thumbnail_url, why });
        continue;
      } catch { /* fall back to the search hit */ }
    }
    const hit = [...searched.values()].find((h) => youtubeId(h.url) === id);
    if (hit) { out.push({ url: `https://www.youtube.com/watch?v=${id}`, video_id: id, title: hit.title, channel: null, thumbnail_url: null, why }); continue; }
    dropped++;
  }
  if (dropped) warnings.push(`Fjernet ${dropped} video(er) som verken YouTube eller søket kunne bekrefte.`);
  return out;
}

/**
 * The image hunt for one miniature, in three phases: identify the figure, find painted versions, find
 * painting guides. A figure the user has confirmed is not identified again: the hunt starts in phase 2.
 */
export function imageHunt(run: Run, focus: ImageFocus): MissionRun {
  const given = focus.identity ?? null;
  const confirmedId = given?.status === 'confirmed' ? withoutStatus(given) : null;
  const hunt: HuntState = { phase: confirmedId ? 'painted' : 'identify', identity: confirmedId, confirmed: !!confirmedId };
  const rejectedUrls = new Set((focus.rejected ?? []).flatMap((r) => r.image_urls.map(normUrl)));
  // Tagged while the agent works: the instructions are rebuilt with the new list.
  let live = focus;
  /** The picture «look» compares with, as a data URL. */
  let identityRef: string | null = null;
  let foundIdentity: SubjectIdentity | null = null;
  // A final answer given in phase 2 is kept, in case the one at the end of phase 3 leaves the pictures out.
  let held: { message: string; proposals: unknown[] } | null = null;
  let phaseStart = 0;
  let nudges = 0;

  // The user's own finds count as seen: the agent may look at them and use them in the identification.
  for (const u of (focus.user_images ?? []).slice(0, 12)) {
    if (!/^https?:\/\//.test(u.image_url) || !/^https?:\/\//.test(u.page_url)) continue;
    run.imageHits.set(normUrl(u.image_url), { image_url: u.image_url, thumbnail_url: null, page_url: u.page_url, title: String(u.title ?? '').slice(0, 200), site: hostOf(u.page_url, '') });
  }
  // So do the pictures and pages of an identification from an earlier hunt, and the pages the user tagged.
  knownImages(run, given?.images ?? []);
  knownPages(run, [...(given?.sources ?? []), ...(focus.tagged_sources ?? []), ...(focus.suggested_sources ?? [])]);

  /** The picture «look» compares with: the figure itself (photo or render) before concept art. */
  const loadIdentityRef = async (id: SubjectIdentity) => {
    if (focus.reference_image || !run.deps.imageAsDataUrl) return;
    const best = [...id.images].sort((a, b) => Number(a.kind === 'concept_art') - Number(b.kind === 'concept_art'));
    for (const i of best) {
      for (const u of [i.image_url, i.thumbnail_url].filter((x): x is string => !!x)) {
        try { identityRef = await run.deps.imageAsDataUrl(u); return; } catch { /* next */ }
      }
    }
    if (best.length) run.emit({ type: 'tool_error', action: 'look', target: 'det offisielle bildet', error: '«look» sammenligner uten referanse, fordi bildet ikke kunne hentes.' });
  };
  const startPainted = async (identity: SubjectIdentity, note: string) => {
    hunt.identity = identity;
    hunt.phase = 'painted';
    phaseStart = run.steps;
    nudges = 0;
    if (identity.official_name || identity.description || identity.images.length) {
      foundIdentity = identity;
      run.emit({ type: 'identity', identity });
    }
    await loadIdentityRef(identity);
    run.rebuild();
    run.emit({ type: 'phase', phase: 'painted', text: PHASE_TEXT.painted });
    run.trace.push({ action: 'identify', target: identity.official_name ?? 'ikke identifisert', result: (identity.why ?? '').slice(0, 160) });
    run.tell(`${note} Fase 2 starter nå. Du har ${Math.max(0, run.maxSteps - run.steps)} verktøysteg igjen, og fase 3 (maleguider) starter når ${GUIDE_STEPS} gjenstår. Følg instruksene for fase 2.`);
  };
  const startGuides = (note: string) => {
    hunt.phase = 'guides';
    phaseStart = run.steps;
    nudges = 0;
    run.rebuild();
    run.emit({ type: 'phase', phase: 'guides', text: PHASE_TEXT.guides });
    run.tell(`${note} Fase 3 starter nå: maleguider og videoer. Du har ${Math.max(0, run.maxSteps - run.steps)} verktøysteg igjen. Avslutt med final, med alt fra jakten i forslaget.`);
  };
  /** Checks the answer, with what the hunt found along the way, and sends it. */
  const finish: MissionRun['finish'] = async (a) => {
    const raw = mergeHeld(a.proposals, held?.proposals ?? []);
    const checked = verifyProposals(raw, run.opened, run.searched, run.imageHits, run.hostedOpened);
    await finishHunt(checked, raw, focus, hunt, run.opened, run.searched, run.hostedOpened, run.deps.videoInfo, run.imageHits);
    run.emit(run.final(a.message || held?.message || '', checked.proposals, checked.warnings, foundIdentity));
  };

  return {
    maxSteps: MAX_IMAGE_STEPS,
    extraRounds: 14,
    instructions: (o) => generalInstructions(o, {
      maxSteps: MAX_IMAGE_STEPS,
      lookReference: !!(live.reference_image || hunt.identity?.images.length),
      task: huntInstructions(live, hunt, o.mode, o.vision, o.imageSearch && o.mode !== 'none'),
    }),
    status: () => `Bildejakt for ${focus.subject_name}`,
    begin: async () => {
      run.emit({ type: 'phase', phase: hunt.phase, text: hunt.confirmed ? `${PHASE_TEXT.painted} (figuren er bekreftet, så fase 1 hoppes over)` : PHASE_TEXT.identify });
      if (confirmedId) await loadIdentityRef(confirmedId);
    },
    onHint: (url, title, tagged) => {
      const rest = (live.tagged_sources ?? []).filter((t) => normUrl(t.url) !== normUrl(url));
      live = { ...live, tagged_sources: tagged ? [...rest, { url, title }] : rest };
      return tagged && hunt.phase === 'identify' ? ' Den er det sikreste sporet til hvem figuren er.' : '';
    },
    onAction: async (action) => {
      if (action.action === 'identify') {
        if (hunt.phase !== 'identify') {
          run.tell('Figuren er allerede identifisert. Fortsett med verktøyene for denne fasen.');
          return true;
        }
        const checked = identityFrom(action, run.opened, run.searched, run.imageHits, run.hostedOpened, rejectedUrls);
        const rejectedName = (focus.rejected ?? []).find((r) => r.official_name && checked.identity.official_name
          && r.official_name.trim().toLowerCase() === checked.identity.official_name.trim().toLowerCase());
        if (rejectedName && ++nudges <= 2) {
          run.tell(`Brukeren har sagt at «${rejectedName.official_name}» ikke er figuren. Finn riktig figur, eller svar med det du vet og sett "official_name" til null.`);
          return true;
        }
        if (action.images.length && !checked.identity.images.length && ++nudges <= 2) {
          run.tell(`Bildene (${checked.dropped.slice(0, 3).join(', ')}) finnes ikke i bildelisten på en side du har åpnet${run.imageSearch ? ' eller i et bildesøk' : ''}, eller brukeren har avvist dem. Bruk eksakte bilde-URL-er fra en bildeliste, eller la "images" være tom.`);
          return true;
        }
        await startPainted(checked.identity, checked.identity.images.length || checked.identity.official_name ? 'Identifiseringen er registrert.' : 'Figuren er ikke sikkert identifisert; det er registrert.');
        return true;
      }
      if (action.action === 'next_phase') {
        if (hunt.phase === 'painted') startGuides('Greit.');
        else run.tell(hunt.phase === 'identify' ? 'Avslutt fase 1 med {"action": "identify", …}.' : 'Dette er siste fase. Avslutt med final.');
        return true;
      }
      if (action.action === 'final' && hunt.phase === 'identify' && nudges < 2) {
        nudges++;
        run.tell('Du er fortsatt i fase 1. Svar først med {"action": "identify", …} (ukjente felt kan være null). Deretter starter fase 2.');
        return true;
      }
      // A final answer in phase 2 is kept, and the hunt goes on to the painting guides.
      if (action.action === 'final' && hunt.phase === 'painted' && run.mode !== 'none' && run.steps < run.maxSteps) {
        held = { message: action.message, proposals: action.proposals };
        startGuides('Forslaget ditt er tatt vare på.');
        return true;
      }
      return false;
    },
    beforeTool: async () => {
      if (hunt.phase === 'identify' && run.steps - phaseStart >= IDENTIFY_STEPS) {
        if (++nudges <= 2) {
          run.tell(`Fase 1 har brukt sine ${IDENTIFY_STEPS} steg. Svar nå med {"action": "identify", …} med det du har funnet, og null for det du ikke vet.`);
          return true;
        }
        await startPainted(emptyIdentity('Agenten identifiserte ikke figuren i tide.'), 'Fase 1 er over uten identifisering.');
        return true;
      }
      if (hunt.phase === 'painted' && run.steps >= run.maxSteps - GUIDE_STEPS) {
        startGuides('Fase 2 har brukt stegene sine.');
        return true;
      }
      return false;
    },
    lookQuestion: () => `Viser bildene ${focus.subject_name ?? 'figuren'}?`,
    lookReference: () => focus.reference_image ?? identityRef ?? null,
    finish,
    // Out of rounds: the hunt still delivers what it found (the identification, and an answer kept earlier).
    outOfRounds: async () => {
      if (!held && !foundIdentity) return false;
      await finish({ message: held?.message || 'Agenten ble ikke ferdig innen grensen for antall steg, men dette ble funnet.', proposals: [] });
      return true;
    },
  };
}
