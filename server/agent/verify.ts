/** Checks that sources and pictures in an answer come from pages the agent opened or found in this run. (R-5: moved from server/research-agent.ts.) */
import type { PageResult } from '../fetch-page.ts';
import { youtubeId } from '../fetch-page.ts';
import type { SearchHit } from '../search.ts';
import { hostOf } from '../../shared/url.ts';
import type { GameInfoImage, ImageHit } from '../../shared/agent.ts';

export function normUrl(u: string): string {
  // youtu.be/ID, /shorts/ID and watch?v=ID&t=… are the same video.
  const yt = youtubeId(u);
  if (yt) return `https://www.youtube.com/watch?v=${yt}`;
  try {
    const x = new URL(u);
    x.hash = '';
    return x.toString().replace(/\/$/, '');
  } catch {
    return u.trim();
  }
}

/**
 * Keeps only images that appeared on a page opened in this turn and sources
 * that were opened or returned by search. Downgrades "documented" when
 * nothing was opened. Everything removed is reported as a warning.
 */
export function verifyProposals(proposals: unknown[], opened: Map<string, PageResult>, searched: Map<string, SearchHit>, imageHits: Map<string, ImageHit> = new Map(), hostedOpened: Set<string> = new Set()) {
  const warnings: string[] = [];
  const out: unknown[] = [];
  for (const raw of proposals) {
    if (!raw || typeof raw !== 'object') continue;
    const p = structuredClone(raw) as Record<string, unknown> & { payload?: Record<string, unknown> };
    const payload = (p.payload ?? {}) as Record<string, unknown>;

    if (Array.isArray(payload.sources)) {
      const removed: string[] = [];
      payload.sources = payload.sources.flatMap((s: Record<string, unknown>) => {
        const url = typeof s?.url === 'string' ? normUrl(s.url) : '';
        const page = opened.get(url);
        const hit = searched.get(url);
        // Opened by UiB's own search tool: the model read it, but Paintrest did not get the text.
        const viaUib = !page && hostedOpened.has(url);
        if (!page && !hit && !viaUib) {
          if (typeof s?.url === 'string') removed.push(s.url);
          return [];
        }
        const title = page?.title ?? hit?.title ?? (typeof s.title === 'string' && s.title.trim() ? s.title.trim() : String(s.url));
        return [{ url: page?.url ?? hit?.url ?? String(s.url), title, author: page?.author ?? null, opened: !!page || viaUib, ...(viaUib ? { via: 'uib' } : {}) }];
      });
      if (removed.length) {
        warnings.push(`Fjernet ${removed.length} kilde(r) som agenten ikke hadde søkt fram eller åpnet: ${removed.slice(0, 5).join(' · ')}${removed.length > 5 ? ' …' : ''}`);
      }
      if (p.evidence === 'documented' && !(payload.sources as { opened: boolean }[]).some((s) => s.opened)) {
        p.evidence = 'synthesized';
        warnings.push('Et forslag var merket «dokumentert» uten en åpnet kilde, og er endret til «foreslått av AI».');
      }
    } else if (p.evidence === 'documented' && p.type !== 'reference_selection') {
      p.evidence = 'synthesized';
    }

    if ((p.type === 'technique' || p.type === 'recipe') && payload.comparison && typeof payload.comparison === 'object') {
      // Variants may only point to the sources that were kept, by their canonical URL.
      const kept = new Map(((payload.sources as { url: string }[] | undefined) ?? []).map((x) => [normUrl(x.url), x.url]));
      const c = payload.comparison as { variants?: { sources?: unknown }[] };
      for (const v of Array.isArray(c.variants) ? c.variants : []) {
        if (!v || typeof v !== 'object') continue;
        const list = Array.isArray(v.sources) ? v.sources : [];
        v.sources = list.flatMap((u) => (typeof u === 'string' && kept.has(normUrl(u)) ? [kept.get(normUrl(u))!] : []));
      }
    }

    if ((p.type === 'technique' || p.type === 'recipe') && Array.isArray(payload.steps)) {
      // «Vist i kilde» needs at least one opened page behind the draft.
      const anyOpened = Array.isArray(payload.sources) && (payload.sources as { opened: boolean }[]).some((x) => x.opened);
      if (!anyOpened) {
        let changed = 0;
        for (const st of payload.steps as Record<string, unknown>[]) {
          if (st && st.basis === 'documented') { st.basis = 'synthesized'; changed++; }
        }
        if (changed) warnings.push(`${changed} steg var merket «vist i kilde» uten en åpnet kilde, og er endret til «forslag fra agenten».`);
      }
    }

    if ((p.type === 'technique' || p.type === 'recipe') && Array.isArray(payload.sources_read)) {
      // Pages read through UiB's tool may carry the agent's summary too (no original text from Paintrest).
      payload.sources_read = payload.sources_read.flatMap((x: Record<string, unknown>) => {
        const url = typeof x?.url === 'string' ? normUrl(x.url) : '';
        const page = opened.get(url);
        if (!page && !hostedOpened.has(url)) return [];
        const site = page?.site ?? hostOf(String(x.url), '');
        return [{ url: page?.url ?? String(x.url), title: page?.title ?? (typeof x.title === 'string' ? x.title : String(x.url)), site,
          language: typeof x.language === 'string' ? x.language.slice(0, 12) : page?.language ?? null,
          summary: typeof x.summary === 'string' ? x.summary.slice(0, 800) : null, original_excerpt: typeof x.original_excerpt === 'string' ? x.original_excerpt.slice(0, 600) : null }];
      });
    }

    if ((p.type === 'technique' || p.type === 'recipe') && Array.isArray(payload.images)) {
      // Example pictures: only from the image list of a page Paintrest opened, or from an image search.
      const imgs = payload.images as Record<string, unknown>[];
      const keptImages = imgs.flatMap((i) => {
        const imageUrl = typeof i?.image_url === 'string' ? normUrl(i.image_url) : '';
        const caption = typeof i?.caption === 'string' && i.caption.trim() ? i.caption.trim().slice(0, 300) : null;
        const page = [...opened.values()].find((pg) => pg.images.some((x) => normUrl(x.url) === imageUrl));
        const hit = imageHits.get(imageUrl);
        if (page) {
          const img = page.images.find((x) => normUrl(x.url) === imageUrl)!;
          return [{ image_url: img.url, thumbnail_url: hit?.thumbnail_url ?? null, page_url: page.url, page_title: page.title, site: page.site,
            caption: caption ?? img.caption ?? img.alt ?? null }];
        }
        if (hit) return [{ image_url: hit.image_url, thumbnail_url: hit.thumbnail_url, page_url: hit.page_url, page_title: hit.title || hit.site, site: hit.site, caption: caption ?? (hit.title || null) }];
        return [];
      }).slice(0, 12);
      if (keptImages.length < imgs.length) warnings.push(`Fjernet ${imgs.length - keptImages.length} bilde(r) som ikke fantes på en side agenten åpnet eller i et bildesøk.`);
      payload.images = keptImages;
    }

    if (p.type === 'paint_plan' && Array.isArray(payload.sources_read)) {
      payload.sources_read = payload.sources_read.flatMap((x: Record<string, unknown>) => {
        const page = typeof x?.url === 'string' ? opened.get(normUrl(x.url)) : undefined;
        if (!page) return [];
        return [{ url: page.url, title: page.title, site: page.site, language: typeof x.language === 'string' ? x.language.slice(0, 12) : page.language,
          summary: typeof x.summary === 'string' ? x.summary.slice(0, 800) : null, original_excerpt: typeof x.original_excerpt === 'string' ? x.original_excerpt.slice(0, 600) : null }];
      });
    }

    if (p.type === 'reference_selection') {
      const imgs = Array.isArray(payload.images) ? payload.images : [];
      const kept = imgs.flatMap((i: Record<string, unknown>): Record<string, unknown>[] => {
        const imageUrl = typeof i?.image_url === 'string' ? normUrl(i.image_url) : '';
        let page = typeof i?.page_url === 'string' ? opened.get(normUrl(i.page_url)) : undefined;
        if (!page || !page.images.some((x) => normUrl(x.url) === imageUrl)) {
          page = [...opened.values()].find((pg) => pg.images.some((x) => normUrl(x.url) === imageUrl));
        }
        const hit = imageHits.get(imageUrl);
        if (!page && hit) {
          // Found by image search: the page itself was not read (it is often closed to Paintrest).
          return [{
            image_url: hit.image_url, thumbnail_url: hit.thumbnail_url, page_url: hit.page_url, page_title: hit.title || hit.site, site: hit.site,
            creator: null, caption: typeof i.caption === 'string' && i.caption.trim() ? i.caption.trim() : hit.title || null,
            kind: ['concept_art', 'official', 'painted', 'other'].includes(i.kind as string) ? i.kind : null,
            confidence: ['high', 'medium', 'low'].includes(i.confidence as string) ? i.confidence : null,
            reason: typeof i.reason === 'string' ? i.reason.slice(0, 600) : null,
            original_text: typeof i.original_text === 'string' ? i.original_text.slice(0, 400) : null,
            page_language: null,
          }];
        }
        if (!page) return [];
        const img = page.images.find((x) => normUrl(x.url) === imageUrl)!;
        return [{
          image_url: img.url, thumbnail_url: hit?.thumbnail_url ?? null, page_url: page.url, page_title: page.title, site: page.site,
          creator: page.author, caption: typeof i.caption === 'string' && i.caption.trim() ? i.caption.trim() : img.caption ?? img.alt ?? null,
          kind: ['concept_art', 'official', 'painted', 'other'].includes(i.kind as string) ? i.kind : null,
          confidence: ['high', 'medium', 'low'].includes(i.confidence as string) ? i.confidence : null,
          reason: typeof i.reason === 'string' ? i.reason.slice(0, 600) : null,
          original_text: typeof i.original_text === 'string' ? i.original_text.slice(0, 400) : (img.context ?? null),
          page_language: page.language,
        }];
      });
      if (kept.length < imgs.length) warnings.push(`Fjernet ${imgs.length - kept.length} bilde(r) som ikke fantes på en side agenten åpnet eller i et bildesøk.`);
      if (!kept.length) continue;
      const order = { high: 0, medium: 1, low: 2 } as Record<string, number>;
      kept.sort((a, b) => (order[a.confidence as string] ?? 3) - (order[b.confidence as string] ?? 3));
      payload.images = kept;
      payload.sources_read = checkSourcesRead(payload.sources_read, opened);
      p.evidence = 'documented';
    }
    p.payload = payload;
    out.push(p);
  }
  return { proposals: out, warnings };
}

/** The website in a game lookup's answer: {"url": …} or a plain string. */

type PickedImage = Omit<GameInfoImage, 'kind'> & { x: Record<string, unknown> };

/**
 * The pictures in a final answer that are on the image list of a page the agent opened, or came
 * from an image search in this run. Repeats are skipped and not counted as dropped.
 */
export function pickImages(rawImages: unknown[], opened: Map<string, PageResult>, imageHits: Map<string, ImageHit>): { images: PickedImage[]; dropped: number } {
  const text = (v: unknown, max: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
  const seen = new Set<string>();
  const images = rawImages.flatMap((i): PickedImage[] => {
    const x = (i && typeof i === 'object' ? i : {}) as Record<string, unknown>;
    const imageUrl = typeof x.image_url === 'string' ? normUrl(x.image_url) : '';
    if (!imageUrl || seen.has(imageUrl)) return [];
    let page = typeof x.page_url === 'string' ? opened.get(normUrl(x.page_url)) : undefined;
    if (!page || !page.images.some((p) => normUrl(p.url) === imageUrl)) page = [...opened.values()].find((pg) => pg.images.some((p) => normUrl(p.url) === imageUrl));
    const hit = imageHits.get(imageUrl);
    const confidence = x.confidence === 'high' || x.confidence === 'medium' || x.confidence === 'low' ? x.confidence : null;
    const caption = text(x.caption, 300);
    if (page) {
      seen.add(imageUrl);
      const img = page.images.find((p) => normUrl(p.url) === imageUrl)!;
      return [{ x, image_url: img.url, thumbnail_url: hit?.thumbnail_url ?? null, page_url: page.url, page_title: page.title, site: page.site,
        caption: caption ?? img.caption ?? (img.alt || null), confidence }];
    }
    if (hit) {
      seen.add(imageUrl);
      return [{ x, image_url: hit.image_url, thumbnail_url: hit.thumbnail_url, page_url: hit.page_url, page_title: hit.title || hit.site, site: hit.site,
        caption: caption ?? (hit.title || null), confidence }];
    }
    return [];
  });
  const offered = new Set(rawImages.flatMap((i) => {
    const u = i && typeof i === 'object' ? (i as Record<string, unknown>).image_url : null;
    return typeof u === 'string' && u ? [normUrl(u)] : [];
  }));
  return { images, dropped: offered.size - images.length };
}

export type Sel = { type: string; evidence?: string; uncertainty?: unknown[]; payload: Record<string, unknown> };

export function isSel(p: unknown): p is Sel {
  return !!p && typeof p === 'object' && (p as Sel).type === 'reference_selection' && !!(p as Sel).payload && typeof (p as Sel).payload === 'object';
}

export function checkSourcesRead(list: unknown, opened: Map<string, PageResult>) {
  return (Array.isArray(list) ? list : []).flatMap((x: Record<string, unknown>) => {
    const page = typeof x?.url === 'string' ? opened.get(normUrl(x.url)) : undefined;
    if (!page) return [];
    return [{
      url: page.url, title: page.title, site: page.site,
      language: typeof x.language === 'string' ? x.language.slice(0, 12) : page.language,
      summary: typeof x.summary === 'string' ? x.summary.slice(0, 800) : null,
      original_excerpt: typeof x.original_excerpt === 'string' ? x.original_excerpt.slice(0, 600) : null,
    }];
  });
}
