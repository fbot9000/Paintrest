/**
 * The game page (R-9, beslutning 13. desember 2026): the categories as entries, and the figures on
 * shelves with a picture, a name and a handful of colours. Pure functions over the tables.
 */
import type { Id, MiniatureSubject, PaintProduct, Tables } from './types';
import { assetFileId, currentPlanVersion, liveSubjects, piecesOf, stationOf, subjectPalette } from './views';
import type { Station } from './views';

/** The paints a figure is painted with: the current plan's paints in plan order, then its own palette. */
export function figurePaints(t: Tables, s: MiniatureSubject): PaintProduct[] {
  const out = planPaints(t, s);
  subjectPalette(t, s).filter((p) => !p.project_wide).forEach((p) => {
    if (!p.product.deleted_at && !out.some((x) => x.id === p.product.id)) out.push(p.product);
  });
  return out;
}

/**
 * The paints in the current plan, in plan order: steps, then mixes. Empty without a plan.
 * A hidden paint the plan still uses is included, so the summary says what the plan says.
 */
export function planPaints(t: Tables, s: MiniatureSubject): PaintProduct[] {
  const out: PaintProduct[] = [];
  const add = (p: PaintProduct | undefined) => { if (p && !out.some((x) => x.id === p.id)) out.push(p); };
  const plan = currentPlanVersion(t, s.id);
  if (plan) {
    const elements = Object.values(t.plan_element).filter((e) => e.plan_version_id === plan.id).sort((a, b) => a.position - b.position);
    for (const e of elements) {
      const steps = Object.values(t.plan_step).filter((x) => x.element_id === e.id).sort((a, b) => a.position - b.position);
      for (const st of steps) {
        Object.values(t.step_material).filter((m) => m.step_id === st.id).sort((a, b) => a.position - b.position)
          .forEach((m) => add(t.paint_product[m.product_id]));
        const mixes = new Set(Object.values(t.mix_group).filter((g) => g.step_id === st.id).map((g) => g.id));
        t.mix_component.filter((c) => mixes.has(c.mix_group_id)).sort((a, b) => a.position - b.position)
          .forEach((c) => add(t.paint_product[c.product_id]));
      }
    }
  }
  return out;
}

export interface ShelfFigure {
  subject: MiniatureSubject;
  file_id: Id | null;
  station: Station;
  pieces: Station[];
  paints: PaintProduct[];
}

export interface Shelf {
  /** The category as it is stored; null for figures without one. */
  label: string | null;
  name: string;
  figures: ShelfFigure[];
  /** The first picture in the category, for its entry. */
  file_id: Id | null;
  /** The colours of the category: the first paints of its figures, without repeats. */
  paints: PaintProduct[];
}

export const NO_CATEGORY = 'Uten kategori';

/** The figures grouped by category, the categories in alphabetical order, figures without one last. */
export function gameShelves(t: Tables, project_id: Id): Shelf[] {
  const by = new Map<string | null, ShelfFigure[]>();
  for (const s of liveSubjects(t, project_id)) {
    const label = s.category_label?.trim() || null;
    const fig: ShelfFigure = { subject: s, file_id: assetFileId(t, s.official_asset_id), station: stationOf(t, s), pieces: piecesOf(t, s), paints: figurePaints(t, s) };
    by.set(label, [...(by.get(label) ?? []), fig]);
  }
  return [...by.entries()]
    .sort(([a], [b]) => (a === null ? 1 : b === null ? -1 : a.localeCompare(b, 'nb')))
    .map(([label, figures]) => {
      const paints: PaintProduct[] = [];
      // Round-robin over the figures, so each figure lends its first colours before any gives a second.
      for (let i = 0; paints.length < 6 && figures.some((f) => f.paints.length > i); i++) {
        for (const f of figures) {
          const p = f.paints[i];
          if (p && paints.length < 6 && !paints.some((x) => x.id === p.id)) paints.push(p);
        }
      }
      return { label, name: label ?? NO_CATEGORY, figures, file_id: figures.find((f) => f.file_id)?.file_id ?? null, paints };
    });
}

/**
 * A list of miniatures, one per line. «Wild Hunt × 6» (or «x 6», «x6») is a group of six.
 * Empty lines are skipped.
 */
export function parseFigureList(text: string): { name: string; count: number }[] {
  return text.split('\n').flatMap((line) => {
    const m = line.match(/^(.*?)\s*[×xX]\s*(\d+)\s*$/);
    const name = (m?.[1] ?? line).trim();
    const count = m?.[2] ? Math.max(1, Number.parseInt(m[2], 10)) : 1;
    return name ? [{ name, count }] : [];
  });
}
