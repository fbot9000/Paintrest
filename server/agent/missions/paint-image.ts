/** Mission: a product picture for a paint. (R-5: moved from server/research-agent.ts.) */
import type { PageResult } from '../../fetch-page.ts';
import type { PaintImageFocus, PaintImage, ImageHit } from '../../../shared/agent.ts';
import { MAX_LOOK } from '../common.ts';
import type { WebMode } from '../common.ts';
import type { MissionRun, Run } from '../mission.ts';
import { pickImages } from '../verify.ts';

export const MAX_PAINT_IMAGE_STEPS = 8;

const MAX_PAINT_IMAGES = 6;

export function paintTitle(f: PaintImageFocus): string {
  return [f.maker, f.range, f.name].filter(Boolean).join(' ') + (f.code ? ` (${f.code})` : '');
}

/**
 * Product picture for one paint (O-15): pictures of the bottle or pot at the maker or a shop.
 * The user picks one; nothing is stored by the agent.
 */
export function paintImageInstructions(focus: PaintImageFocus, mode: WebMode, look = false, img = false): string {
  const title = paintTitle(focus);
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
  {"action": "final", "message": "…", "paint": { … }}          – ferdig svar til brukeren`;
  return `Du er researchagenten i Paintrest, et personlig arbeidsverktøy for miniatyrmaling.
Brukeren vil ha et produktbilde av en maling i samlingen sin. Brukeren velger selv hvilket bilde som lagres, for personlig bruk, med lenke til kilden.
Svar alltid på norsk bokmål.

OPPDRAG: PRODUKTBILDE av malingen «${title}».
Produsent: ${focus.maker ?? 'ukjent'}. Serie: ${focus.range ?? 'ukjent'}. Navn: ${focus.name}. Kode: ${focus.code ?? 'ukjent'}. Type: ${focus.paint_kind ?? 'ukjent'}.
Finn høyst ${MAX_PAINT_IMAGES} bilder av akkurat dette produktet: flasken, potten eller tuben slik den selges, helst på hvit bakgrunn. Helst fra produsentens egen side ("maker"), ellers fra en nettbutikk ("shop"). Ikke fargeprøver alene, malte figurer, sett med mange flasker, eller en annen farge eller serie. Er produktet gitt ut i ny utgave med ny flaske, si det i meldingen.

${mode === 'none' ? 'Du har ikke nettilgang i dette oppsettet. Svar direkte med final uten bilder, og si i meldingen at nettsøk må slås på.' : `${tools}${extra}
Du har høyst ${MAX_PAINT_IMAGE_STEPS} verktøysteg.

Arbeid slik:
- Søk etter produktet med produsent, serie, navn og kode (for eksempel «${[focus.maker, focus.range, focus.name, focus.code].filter(Boolean).join(' ')}»).
- Åpne produsentens produktside, eller en butikk, og ta bilder fra bildelisten på siden.
${img ? `- Bruk gjerne bildesøk (for eksempel «${[focus.maker, focus.name, focus.code].filter(Boolean).join(' ')} paint bottle»).\n` : ''}${look ? '- Bruk «look» når du er usikker på om bildet viser riktig farge og flaske.\n' : ''}
Kildekrav:
- Bilder: eksakt bilde-URL og side-URL fra bildelisten på en side du har åpnet${img ? ' eller fra et bildesøk' : ''}. Lag ikke bilde-URL-er.
- Søk med korte søk (3–6 ord) uten anførselstegn.`}

Avslutt med ett JSON-objekt:
{"action": "final", "message": "kort norsk oppsummering av hva du fant, og hva du er usikker på",
 "paint": {"images": [{"image_url": "https://…", "page_url": "https://…", "source_kind": "maker|shop|other", "caption": "hva bildet viser", "confidence": "high|medium|low"}],
  "uncertainty": "kort norsk om det du er usikker på, eller null"}}
Fant du ingenting, er "images" en tom liste.`;
}

/**
 * Checks the answer of a product-picture run (O-15): only pictures from a page the agent opened
 * or an image search are kept, the maker's own pictures first, then by how sure the agent is.
 */
export function verifyPaintImages(raw: unknown, opened: Map<string, PageResult>, imageHits: Map<string, ImageHit> = new Map()):
  { images: PaintImage[]; uncertainty: string | null; warnings: string[] } {
  const warnings: string[] = [];
  const o = (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}) as Record<string, unknown>;
  const picked = pickImages(Array.isArray(o.images) ? o.images : [], opened, imageHits);
  if (picked.dropped > 0) warnings.push(`Fjernet ${picked.dropped} bilde(r) som ikke fantes på en side agenten åpnet eller i et bildesøk.`);
  const order = { high: 0, medium: 1, low: 2 } as Record<string, number>;
  const kindOrder = { maker: 0, shop: 1, other: 2 } as const;
  const images = picked.images.map(({ x, ...img }): PaintImage => {
    const k = String(x.source_kind ?? x.kind ?? '').toLowerCase();
    return { ...img, source_kind: k === 'maker' || k === 'manufacturer' || k === 'produsent' ? 'maker' : k === 'shop' || k === 'store' || k === 'butikk' ? 'shop' : 'other' };
  }).sort((a, b) => kindOrder[a.source_kind] - kindOrder[b.source_kind] || (order[a.confidence ?? ''] ?? 3) - (order[b.confidence ?? ''] ?? 3));
  const uncertainty = typeof o.uncertainty === 'string' && o.uncertainty.trim() ? o.uncertainty.trim().slice(0, 400) : null;
  return { images: images.slice(0, MAX_PAINT_IMAGES), uncertainty, warnings };
}

/** A product picture for a paint: the pictures must come from a page or an image search. */
export function paintImageSearch(run: Run, focus: PaintImageFocus): MissionRun {
  let readNudged = false;
  return {
    maxSteps: MAX_PAINT_IMAGE_STEPS,
    instructions: (o) => paintImageInstructions(focus, o.mode, o.vision && o.mode !== 'none', o.imageSearch && o.mode !== 'none'),
    status: () => `Produktbilde av ${paintTitle(focus)}`,
    lookQuestion: () => `Viser bildene flasken eller potten til ${paintTitle(focus)}?`,
    onAction: async (action) => {
      // The agent gets one reminder to open a page or search for pictures.
      if (action.action !== 'final' || run.mode === 'none' || readNudged || run.opened.size || run.hostedOpened.size || run.imageHits.size
        || run.steps >= run.maxSteps) return false;
      readNudged = true;
      run.tell(`Du har verken åpnet en side eller gjort et bildesøk. Åpne produsentens produktside eller en butikk med {"action": "open", …}${run.imageSearch ? ', eller bruk {"action": "image_search", …}' : ''}, og svar så med final. Paintrest godtar bare bilder fra sider du har åpnet${run.imageSearch ? ' eller et bildesøk' : ''}.`);
      return true;
    },
    finish: async (a) => {
      const checked = verifyPaintImages(a.paint, run.opened, run.imageHits);
      if (run.mode === 'none') checked.warnings.unshift('Uten nettsøk kan agenten ikke finne bilder. Slå på nettsøk under «AI og nettsøk».');
      run.emit({ ...run.final(a.message || '', [], checked.warnings), paint_images: { images: checked.images, uncertainty: checked.uncertainty } });
    },
  };
}
