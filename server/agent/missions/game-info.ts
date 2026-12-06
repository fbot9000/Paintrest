/** Mission: facts and a picture for a game. (R-5: moved from server/research-agent.ts.) */
import type { PageResult } from '../../fetch-page.ts';
import type { SearchHit } from '../../search.ts';
import type { GameInfoFocus, GameFact, GameInfoImage, GameInfo, ImageHit } from '../../../shared/agent.ts';
import { MAX_LOOK } from '../common.ts';
import type { WebMode } from '../common.ts';
import { knownPages } from '../mission.ts';
import type { MissionRun, Run } from '../mission.ts';
import { normUrl, pickImages } from '../verify.ts';

export const MAX_GAME_INFO_STEPS = 10;

const MAX_GAME_IMAGES = 8;
/** Product picture: a few searches and product pages are enough. */

/**
 * Game lookup from the game page: the official name, year, publisher, official website and
 * pictures for the game's illustration. The user picks what to use; nothing is stored by the agent.
 */
export function gameInfoInstructions(focus: GameInfoFocus, mode: WebMode, look = false, img = false): string {
  const now = [
    `utgitt: ${focus.year ?? 'ukjent'}`,
    `utgiver: ${focus.publishers.length ? focus.publishers.join(', ') : 'ukjent'}`,
    `offisiell nettside: ${focus.website ?? 'ukjent'}`,
    ...(focus.expansions.length ? [`utvidelser i prosjektet: ${focus.expansions.slice(0, 12).join(', ')}`] : []),
  ].join('; ');
  const known = focus.known_pages.slice(0, 8);
  const tools = mode === 'hosted'
    ? `Du har et innebygd nettsøk-verktøy (web_search) som du bruker direkte. I tillegg kan Paintrest åpne sider for deg. Hvert svar fra deg er ETT JSON-objekt:
  {"action": "open", "url": "https://…", "why": "kort grunn"} – Paintrest leser siden og gir deg teksten og bildelisten`
    : mode === 'search'
      ? `Du har nettilgang gjennom verktøy. Hvert svar fra deg er ETT JSON-objekt:
  {"action": "search", "query": "…", "why": "kort grunn"}   – nettsøk (bruk gjerne engelske søkeord)
  {"action": "open", "url": "https://…", "why": "kort grunn"} – les én side og få tekst og bildeliste`
      : '';
  const extra = mode === 'none' ? '' : `${img ? `
  {"action": "image_search", "query": "…", "why": "kort grunn"} – bildesøk, gir bilde-URL-er med siden de kommer fra` : ''}${look ? `
  {"action": "look", "image_urls": ["https://…"], "question": "…", "why": "kort grunn"} – Paintrest viser deg bildene (høyst ${MAX_LOOK}, fra en åpnet side${img ? ' eller et bildesøk' : ''})` : ''}
  {"action": "final", "message": "…", "game": { … }}           – ferdig svar til brukeren`;
  return `Du er researchagenten i Paintrest, et personlig arbeidsverktøy for miniatyrmaling.
Brukeren setter opp brettspillet «${focus.game}» i Paintrest og vil ha fakta om spillet og et bilde til spillets illustrasjon. Brukeren velger selv hva som tas i bruk.
Svar alltid på norsk bokmål.

OPPDRAG: FAKTA OG ILLUSTRASJON for brettspillet «${focus.game}».
Paintrest har nå: ${now}.
Finn:
1. Hvilket spill det er, med det offisielle navnet slik utgiveren skriver det. Finnes det flere utgaver (for eksempel 2. utgave eller en nyutgivelse), velg den som passer navnet og utvidelsene, og si i meldingen hvilken du valgte.
2. Utgivelsesåret for denne utgaven.
3. Utgiveren: forlaget som gir ut spillet. Ikke distributører eller oversettere, med mindre det er alt som finnes.
4. Den offisielle nettsiden: utgiverens side for spillet, eller spillets egen side. Ikke BoardGameGeek, Wikipedia, nettbutikker eller kampanjesider, med mindre det ikke finnes noe annet; si det da i "why".
5. Bildeforslag til illustrasjonen, høyst ${MAX_GAME_IMAGES}: forsiden av esken ("box") eller hovedillustrasjonen uten eske ("cover_art"), helst store bilder. Ikke logoer alene, komponenter, spillbrett eller malte miniatyrer. Ta bare med bilder av akkurat dette spillet og denne utgaven.

${mode === 'none' ? `Du har ikke nettilgang i dette oppsettet. Svar direkte med final. Alt bygger da på det du vet fra før: sett "source": null på hver opplysning, ta ikke med bilder, og si tydelig i meldingen at ingenting er sjekket mot kilder.` : `${tools}${extra}
Du har høyst ${MAX_GAME_INFO_STEPS} verktøysteg.

Arbeid slik:
${known.length ? `- Kartleggingen av spillet fant disse offisielle sidene. Åpne de som passer, før du søker:\n${known.map((k) => `  - ${k.url} — ${k.title}`).join('\n')}\n` : ''}${focus.website ? `- Brukeren har lagret ${focus.website} som nettside. Åpne den og sjekk at den er riktig.\n` : ''}- Søk etter spillet og utgiveren. Åpne utgiverens side for spillet, og gjerne BoardGameGeek eller Wikipedia for år og utgiver.
- ${img ? `Bruk bildesøk for esken (for eksempel «${focus.game} board game box»). ` : ''}Bilder kan også komme fra bildelisten på sidene du åpner (produktsiden har ofte esken).
${look ? '- Bruk «look» når du er usikker på om et bilde viser esken eller illustrasjonen til riktig spill og utgave.\n' : ''}
Kildekrav:
- Oppgi siden hver opplysning bygger på i "source" (eksakt URL til en side du har åpnet eller fått i et søk). Paintrest sjekker at verdien står på siden.
- Står ikke opplysningen i en kilde, sett "source": null. Da vises den som ikke sjekket.
- Nettsiden må være en side du har åpnet eller fått i et søk, med eksakt adresse. Gjett ikke adresser.
- Bilder: eksakt bilde-URL og side-URL fra bildelisten på en side du har åpnet${img ? ' eller fra et bildesøk' : ''}. Lag ikke bilde-URL-er.
- Søk med korte søk (3–6 ord) uten anførselstegn.`}

Avslutt med ett JSON-objekt:
{"action": "final", "message": "kort norsk oppsummering: hvilket spill og hvilken utgave du fant, og hva du er usikker på",
 "game": {"official_name": "…",
  "year_published": {"value": 2019, "source": "https://…"},
  "publishers": {"value": ["…"], "source": "https://…"},
  "website": {"url": "https://…", "why": "hvorfor dette er den offisielle siden"},
  "images": [{"image_url": "https://…", "page_url": "https://…", "kind": "box|cover_art|other", "caption": "hva bildet viser", "confidence": "high|medium|low"}],
  "sources": [{"url": "https://…", "title": "…"}],
  "uncertainty": "kort norsk om det du er usikker på, eller null"}}
Det du ikke fant, setter du til null (bilder: tom liste).`;
}

/** A short, readable account of who the figure is, for the instructions. */

export function websiteUrlOf(game: unknown): string | null {
  if (!game || typeof game !== 'object') return null;
  const w = (game as Record<string, unknown>).website;
  const u = typeof w === 'string' ? w : w && typeof w === 'object' ? (w as Record<string, unknown>).url : null;
  return typeof u === 'string' && u.trim() ? u.trim() : null;
}

/** Lower case, without accents and punctuation, so «Asmodée» is found in «ASMODEE Group» (and «&amp;» in a snippet is «&»). */

function plain(s: string): string {
  return ` ${s.replace(/&(amp|#38|#0?39|apos|quot|#34|nbsp);/gi, ' ').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `;
}

const GAME_IMAGE_KIND: Record<string, GameInfoImage['kind']> = {
  box: 'box', box_art: 'box', boxart: 'box', cover: 'box', esken: 'box',
  cover_art: 'cover_art', key_art: 'cover_art', keyart: 'cover_art', illustration: 'cover_art', concept_art: 'cover_art', art: 'cover_art',
};

/**
 * Checks a game lookup's answer against this run, like verifyProposals does for drafts:
 * - each fact keeps its page only when the agent opened it or got it in a search, and is «checked» when the value
 *   stands in the page's text (or the search hit's title and snippet); a page the agent never saw is removed;
 * - the website must be a page the agent opened or found, with its exact address;
 * - pictures must be on the image list of an opened page or come from an image search.
 * Everything removed is listed in the warnings.
 */
export function verifyGameInfo(raw: unknown, opened: Map<string, PageResult>, searched: Map<string, SearchHit>,
  imageHits: Map<string, ImageHit> = new Map(), hostedOpened: Set<string> = new Set()): { info: GameInfo | null; warnings: string[] } {
  const warnings: string[] = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { info: null, warnings };
  const o = raw as Record<string, unknown>;
  const text = (v: unknown, max: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
  const used = new Map<string, { url: string; title: string; opened: boolean }>();

  /** The page behind a fact, and the text Paintrest has of it (none for pages only UiB read). */
  const pageOf = (u: unknown): { url: string; title: string; opened: boolean; text: string | null } | 'unseen' | null => {
    const url = text(u, 2000);
    if (!url) return null;
    if (!/^https?:\/\//i.test(url)) return 'unseen';
    const key = normUrl(url);
    const page = opened.get(key);
    if (page) return { url: page.url, title: page.title, opened: true, text: `${page.title}\n${page.text}` };
    const hit = searched.get(key);
    if (hostedOpened.has(key)) return { url: hit?.url ?? url, title: hit?.title || url, opened: true, text: null };
    if (hit) return { url: hit.url, title: hit.title || hit.url, opened: false, text: hit.snippet ? `${hit.title}\n${hit.snippet}` : null };
    return 'unseen';
  };
  const fact = <T>(label: string, v: unknown, read: (x: unknown) => T | null, inText: (value: T, hay: string) => boolean): GameFact<T> | null => {
    const f = (v && typeof v === 'object' && !Array.isArray(v) ? v : { value: v }) as Record<string, unknown>;
    const value = read(f.value);
    if (value === null) return null;
    const page = pageOf(f.source ?? f.source_url ?? f.url);
    if (page === 'unseen') {
      warnings.push(`Fjernet kilden for ${label} (${String(f.source ?? f.source_url ?? f.url).slice(0, 200)}): agenten hadde verken søkt den fram eller åpnet den. Opplysningen vises som ikke sjekket.`);
      return { value, source: null, basis: 'model' };
    }
    if (!page) return { value, source: null, basis: 'model' };
    used.set(normUrl(page.url), { url: page.url, title: page.title, opened: page.opened });
    return { value, source: { url: page.url, title: page.title }, basis: page.text && inText(value, page.text) ? 'checked' : 'source' };
  };

  const thisYear = new Date().getFullYear();
  const year_published = fact('utgivelsesåret', o.year_published ?? o.year, (x) => {
    const n = typeof x === 'number' ? x : typeof x === 'string' ? Number.parseInt(x, 10) : Number.NaN;
    return Number.isInteger(n) && n >= 1800 && n <= thisYear + 2 ? n : null;
  }, (n, hay) => new RegExp(`(^|\\D)${n}(\\D|$)`).test(hay));
  const publishers = fact('utgiveren', o.publishers ?? o.publisher, (x) => {
    const list = (Array.isArray(x) ? x : typeof x === 'string' ? [x] : []).flatMap((p) => (typeof p === 'string' && p.trim() ? [p.trim().slice(0, 120)] : []));
    return list.length ? [...new Set(list)].slice(0, 5) : null;
  }, (list, hay) => list.every((p) => plain(hay).includes(plain(p))));

  let website: GameInfo['website'] = null;
  const site = websiteUrlOf(o);
  if (site) {
    const key = normUrl(site);
    const page = opened.get(key);
    const hit = searched.get(key);
    const why = o.website && typeof o.website === 'object' ? text((o.website as Record<string, unknown>).why, 400) : null;
    if (!/^https?:\/\//i.test(site)) warnings.push(`Fjernet nettsiden «${site.slice(0, 200)}»: det er ikke en nettadresse.`);
    else if (page) website = { url: page.url, title: page.title, basis: 'read', why };
    else if (hostedOpened.has(key)) website = { url: hit?.url ?? site, title: hit?.title ?? null, basis: 'read', why };
    else if (hit) website = { url: hit.url, title: hit.title || null, basis: 'found', why };
    else warnings.push(`Fjernet nettsiden ${site.slice(0, 200)}: agenten hadde verken åpnet den eller fått den i et søk.`);
    if (website) used.set(normUrl(website.url), { url: website.url, title: website.title ?? website.url, opened: website.basis === 'read' });
  }

  const rawImages = Array.isArray(o.images) ? o.images : [];
  const picked = pickImages(rawImages, opened, imageHits);
  const images = picked.images.map(({ x, ...img }): GameInfoImage => ({ ...img, kind: GAME_IMAGE_KIND[String(x.kind ?? '').toLowerCase()] ?? 'other' }));
  if (picked.dropped > 0) warnings.push(`Fjernet ${picked.dropped} bilde(r) som ikke fantes på en side agenten åpnet eller i et bildesøk.`);
  const order = { high: 0, medium: 1, low: 2 } as Record<string, number>;
  // Box and cover art before other pictures, then by how sure the agent is.
  images.sort((a, b) => Number(a.kind === 'other') - Number(b.kind === 'other') || (order[a.confidence ?? ''] ?? 3) - (order[b.confidence ?? ''] ?? 3));

  const removed: string[] = [];
  for (const sx of Array.isArray(o.sources) ? o.sources : []) {
    const u = typeof sx === 'string' ? sx : sx && typeof sx === 'object' ? (sx as Record<string, unknown>).url : null;
    const page = pageOf(u);
    if (page === 'unseen') removed.push(String(u).slice(0, 200));
    else if (page && !used.has(normUrl(page.url))) used.set(normUrl(page.url), { url: page.url, title: page.title, opened: page.opened });
  }
  if (removed.length) warnings.push(`Fjernet ${removed.length} kilde(r) som agenten ikke hadde søkt fram eller åpnet: ${removed.slice(0, 5).join(' · ')}${removed.length > 5 ? ' …' : ''}`);

  return {
    info: {
      official_name: text(o.official_name ?? o.name, 200),
      year_published, publishers, website,
      images: images.slice(0, MAX_GAME_IMAGES),
      sources: [...used.values()].slice(0, 12),
      uncertainty: text(o.uncertainty, 600),
    },
    warnings,
  };
}

/** A query without quotation marks; exact phrases are the usual reason a search finds nothing. */

/** Facts and a picture for a game. The official pages a survey found, and the website the user saved, count as found. */
export function gameInfoLookup(run: Run, focus: GameInfoFocus): MissionRun {
  knownPages(run, [...(focus.known_pages ?? []), ...(focus.website ? [{ url: focus.website, title: focus.website }] : [])]);
  let readNudged = false;
  let websiteNudged = false;
  return {
    maxSteps: MAX_GAME_INFO_STEPS,
    instructions: (o) => gameInfoInstructions(focus, o.mode, o.vision && o.mode !== 'none', o.imageSearch && o.mode !== 'none'),
    status: () => `Fakta og illustrasjon for ${focus.game}`,
    lookQuestion: () => `Viser bildene esken eller illustrasjonen til ${focus.game}?`,
    onAction: async (action) => {
      if (action.action !== 'final' || run.mode === 'none' || run.steps >= run.maxSteps) return false;
      // The agent must read something before it finishes (once).
      if (!!action.game && !readNudged && !run.opened.size && !run.hostedOpened.size) {
        readNudged = true;
        run.say('Du har ikke åpnet noen sider ennå. Åpne utgiverens side for spillet, og gjerne en side med år og utgiver, med {"action": "open", …} før du svarer med final. Da kan Paintrest sjekke opplysningene.');
        return true;
      }
      // A website the agent has neither opened nor found in a search would be dropped; it gets one chance to open it.
      if (websiteNudged) return false;
      const site = websiteUrlOf(action.game);
      const key = site ? normUrl(site) : '';
      if (site && /^https?:\/\//i.test(site) && !run.opened.has(key) && !run.hostedOpened.has(key) && !run.searched.has(key)) {
        websiteNudged = true;
        run.tell(`Nettsiden ${site} har du verken åpnet eller fått i et søk, så Paintrest kan ikke godta den. Åpne den med {"action": "open", …}, eller bruk eksakt adresse fra et søketreff. Svar så med final igjen.`);
        return true;
      }
      return false;
    },
    finish: async (a) => {
      const checked = verifyGameInfo(a.game, run.opened, run.searched, run.imageHits, run.hostedOpened);
      if (run.mode === 'none') checked.warnings.unshift('Uten nettsøk: forslagene bygger bare på det modellen vet fra før, og ingenting er sjekket mot kilder. Slå på nettsøk under «AI og nettsøk».');
      run.emit({ ...run.final(a.message || '', [], checked.warnings), game_info: checked.info });
    },
  };
}
