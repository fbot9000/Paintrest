/** The JSON actions the model answers with, and how they are read. (R-5: moved from server/research-agent.ts.) */

export type Action =
  | { action: 'search'; query: string; why: string | null }
  | { action: 'open'; url: string; why: string | null }
  | { action: 'look'; image_urls: string[]; question: string; why: string | null; compare_with: string[] }
  | { action: 'image_search'; query: string; why: string | null }
  | IdentifyAction
  | { action: 'next_phase'; why: string | null }
  | { action: 'final'; message: string; proposals: unknown[]; game_sources: unknown[];
      /** Game lookup: the facts and pictures, checked by verifyGameInfo. */
      game: unknown;
      /** Product picture: the pictures, checked by verifyPaintImages. */
      paint: unknown };

/** Phase 1's answer, before it is checked against the pages and searches of this run. */

export interface IdentifyAction {
  action: 'identify';
  /** Game survey: which miniature (M1, M2 …). Not used in a single-miniature hunt. */
  subject: string | null;
  official_name: string | null;
  aliases: string[];
  edition: string | null;
  faction: string | null;
  description: string | null;
  images: { image_url: string; page_url: string | null; kind: string | null }[];
  painter: string | null;
  confidence: string | null;
  why: string | null;
  sources: { url: string; title: string | null }[];
}

/** An identification as the model wrote it: the «identify» action, or the «identity» inside a proposed new miniature. */

export function toIdentifyAction(v: Record<string, unknown>): IdentifyAction {
  const s = (x: unknown) => (typeof x === 'string' && x.trim() ? x.trim() : null);
  const list = (x: unknown) => (Array.isArray(x) ? x : []);
  const images = list(v.images).flatMap((i) => {
    const o = (i && typeof i === 'object' ? i : {}) as Record<string, unknown>;
    const url = s(typeof i === 'string' ? i : o.image_url);
    return url ? [{ image_url: url, page_url: s(o.page_url), kind: s(o.kind) }] : [];
  });
  // The older one-picture form ("anchor" with image_url) is still understood.
  const single = s(v.image_url);
  if (single && !images.some((i) => i.image_url === single)) images.unshift({ image_url: single, page_url: s(v.page_url), kind: s(v.kind) });
  return {
    action: 'identify', subject: s(v.subject), official_name: s(v.official_name) ?? s(v.name), aliases: list(v.aliases).flatMap((a) => (s(a) ? [s(a)!] : [])),
    edition: s(v.edition), faction: s(v.faction), description: s(v.description), images, painter: s(v.painter), confidence: s(v.confidence),
    why: typeof v.why === 'string' ? v.why : null,
    sources: list(v.sources).flatMap((x) => {
      const o = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
      const url = s(typeof x === 'string' ? x : o.url);
      return url ? [{ url, title: s(o.title) }] : [];
    }),
  };
}

/** Finds the JSON action in a reply, also inside a code fence or surrounding prose. */

export function parseAction(text: string): Action | null {
  const candidates: string[] = [];
  for (const m of text.matchAll(/```(?:json)?\s*([\s\S]*?)```/gi)) if (m[1]) candidates.push(m[1]);
  candidates.push(text);
  const first = text.indexOf('{');
  const last = text.lastIndexOf('}');
  if (first >= 0 && last > first) candidates.push(text.slice(first, last + 1));
  for (const c of candidates) {
    let v: Record<string, unknown>;
    try { v = JSON.parse(c.trim()); } catch { continue; }
    if (!v || typeof v !== 'object' || Array.isArray(v)) continue;
    const why = typeof v.why === 'string' ? v.why : null;
    if (v.action === 'search' && typeof v.query === 'string') return { action: 'search', query: v.query, why };
    if (v.action === 'open' && typeof v.url === 'string') return { action: 'open', url: v.url, why };
    if (v.action === 'image_search' && typeof v.query === 'string') return { action: 'image_search', query: v.query, why };
    if (v.action === 'look' && Array.isArray(v.image_urls)) {
      return { action: 'look', image_urls: v.image_urls.filter((x): x is string => typeof x === 'string'), question: typeof v.question === 'string' ? v.question : '', why,
        compare_with: (Array.isArray(v.compare_with) ? v.compare_with : []).filter((x): x is string => typeof x === 'string') };
    }
    if (v.action === 'identify' || v.action === 'anchor') return toIdentifyAction(v);
    if (v.action === 'next_phase') return { action: 'next_phase', why };
    if (v.action === 'final' || 'message' in v || 'proposals' in v) {
      return { action: 'final', message: typeof v.message === 'string' ? v.message : '', proposals: Array.isArray(v.proposals) ? v.proposals : [],
        game_sources: Array.isArray(v.game_sources) ? v.game_sources : [], game: v.game ?? null, paint: v.paint ?? (Array.isArray(v.images) ? { images: v.images } : null) };
    }
  }
  return null;
}

export function isRefusal(text: string): boolean {
  return /^\s*(i'?m sorry|sorry,|i can(no|')t (assist|help)|i am unable|i'?m unable|beklager, men jeg kan ikke|jeg kan ikke hjelpe)/i.test(text.trim())
    && text.trim().length < 400;
}

export function unquote(q: string): string {
  return q.replace(/["«»“”]/g, ' ').replace(/\s+/g, ' ').trim();
}
