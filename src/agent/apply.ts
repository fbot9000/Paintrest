/**
 * What a finished run gives, and how the user's choice becomes data (R-5): the game lookup and
 * product pictures. Nothing is stored before the user chooses. The runs are started in start.ts.
 */
import type { useApp } from '../app/context';
import type { Run } from './runs';
import type { GameInfo, GameInfoImage, PaintImage } from '../domain/ai';
import type { GamePatch } from '../domain/commands';
import type { Game, PaintProduct } from '../domain/types';

type App = ReturnType<typeof useApp>;

// The game page.

/** The checked answer of a finished lookup, if it gave one. */
export function lookupResult(run: Run | null): { message: string; info: GameInfo | null; warnings: string[]; model: string } | null {
  const final = run ? [...run.events].reverse().find((e) => e.type === 'final') : undefined;
  if (!final || final.type !== 'final') return null;
  return { message: final.message, info: final.game_info ?? null, warnings: final.warnings, model: final.model };
}

/** What the user ticked in the suggestions. */
export interface GameInfoChoice {
  year: boolean;
  publishers: boolean;
  website: boolean;
  /** The picture to use as the illustration, or null. */
  image: GameInfoImage | null;
}

/** Whether a suggestion differs from what the game page holds now (same value: nothing to choose). */
export function differs(game: Game, info: GameInfo) {
  const same = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x.trim().toLowerCase() === b[i]?.trim().toLowerCase());
  return {
    year: !!info.year_published && info.year_published.value !== game.year_published,
    publishers: !!info.publishers && !same(info.publishers.value, game.publishers),
    website: !!info.website && normSite(info.website.url) !== normSite(game.website_url ?? ''),
  };
}

function normSite(u: string): string {
  return u.trim().toLowerCase().replace(/^https?:\/\/(www\.)?/, '').replace(/\/+$/, '');
}

/**
 * Pre-ticked: empty fields get the suggestion; a field that already has a value is only replaced
 * when the user ticks it (as with the BoardGameGeek link). The illustration is suggested only when
 * the game has none, and then the first picture of the box or the main illustration.
 */
export function defaultChoice(game: Game, info: GameInfo): GameInfoChoice {
  const d = differs(game, info);
  return {
    year: d.year && game.year_published == null,
    publishers: d.publishers && game.publishers.length === 0,
    website: d.website && !game.website_url,
    image: game.cover_file_id ? null : info.images.find((i) => i.kind !== 'other') ?? null,
  };
}

/**
 * Writes what the user chose: the facts in one command, and the picture (fetched through the server,
 * with the image search's small copy when the original site refuses) as the illustration, with its source.
 */
export async function applyGameInfo(app: App, game: Game, info: GameInfo, choice: GameInfoChoice): Promise<string[]> {
  const done: string[] = [];
  const patch: GamePatch = {};
  if (choice.year && info.year_published) patch.year_published = info.year_published.value;
  if (choice.publishers && info.publishers) patch.publishers = info.publishers.value;
  if (choice.website && info.website) patch.website_url = info.website.url;
  if (Object.keys(patch).length) {
    await app.cmd.updateGame(game.id, patch);
    if (patch.year_published !== undefined) done.push('utgivelsesår');
    if (patch.publishers) done.push('utgiver');
    if (patch.website_url) done.push('nettside');
  }
  const img = choice.image;
  if (img) {
    let blob: Blob;
    try {
      blob = await app.ai.fetchImage(img.image_url).catch((err) => {
        if (img.thumbnail_url) return app.ai.fetchImage(img.thumbnail_url);
        throw err;
      });
    } catch (e) {
      const what = done.length ? `${capital(done.join(', '))} er lagt inn, men bildet` : 'Bildet';
      throw new Error(`${what} kunne ikke hentes (${e instanceof Error ? e.message : String(e)}). Velg et annet bilde, eller last det opp selv.`);
    }
    if (!blob.type.startsWith('image/')) throw new Error('Adressen ga ikke et bilde. Velg et annet bilde.');
    await app.cmd.setGameCover(game.id, blob, fileName(img.image_url, blob.type), { image_url: img.image_url, page_url: img.page_url, page_title: img.page_title });
    done.push('illustrasjon');
  }
  return done;
}

function capital(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function fileName(url: string, type: string): string {
  const last = (() => { try { return new URL(url).pathname.split('/').filter(Boolean).at(-1) ?? ''; } catch { return ''; } })();
  return /\.[a-z0-9]{2,5}$/i.test(last) ? last.slice(-80) : `illustrasjon.${type.split('/')[1]?.replace(/[^a-z0-9]/g, '') || 'jpg'}`;
}

// The paint collection.

/** The checked answer of a finished search, if it gave one. */
export function productImageResult(run: Run | null): { message: string; images: PaintImage[]; uncertainty: string | null; warnings: string[]; model: string } | null {
  const final = run ? [...run.events].reverse().find((e) => e.type === 'final') : undefined;
  if (!final || final.type !== 'final') return null;
  return { message: final.message, images: final.paint_images?.images ?? [], uncertainty: final.paint_images?.uncertainty ?? null, warnings: final.warnings, model: final.model };
}

/** Fetches the chosen picture through the server (the search's small copy if the site refuses) and stores it with its source. */
export async function applyProductImage(app: App, p: PaintProduct, img: PaintImage): Promise<void> {
  let blob: Blob;
  try {
    blob = await app.ai.fetchImage(img.image_url).catch((err) => {
      if (img.thumbnail_url) return app.ai.fetchImage(img.thumbnail_url);
      throw err;
    });
  } catch (e) {
    throw new Error(`Bildet kunne ikke hentes (${e instanceof Error ? e.message : String(e)}). Velg et annet bilde, eller last det opp selv.`);
  }
  if (!blob.type.startsWith('image/')) throw new Error('Adressen ga ikke et bilde. Velg et annet bilde.');
  await app.cmd.setProductImage(p.id, blob, { image_url: img.image_url, page_url: img.page_url, page_title: img.page_title });
}
