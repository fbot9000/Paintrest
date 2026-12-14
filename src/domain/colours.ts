/**
 * The colours in a figure's pictures, without AI (R-9 step 3, beslutning 13. desember 2026):
 * read the pixels, leave out the background, group what is left, and find the nearest paint
 * you own by its swatch. You choose what to use (prinsipp 3 and 9). Pure functions; the
 * browser part that reads the pixels is in features/workspace/imageColours.ts.
 */
import type { PaintPlanPayload } from './agent';
import { payloadFromVersion, refOf } from './plan-versions';
import type { Id, MiniatureSubject, PaintProduct, Tables } from './types';
import { planPaints, figurePaints } from './shelves';
import { ownershipOf } from './views';

export type Lab = [number, number, number];
type Rgb = [number, number, number];

export interface ImageColour {
  hex: string;
  /** The part of the figure (background left out) that has this colour, 0–1. */
  share: number;
}

export function hexToRgb(hex: string | null | undefined): Rgb | null {
  if (!hex) return null;
  let h = hex.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(h)) h = h.split('').map((c) => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(h)) return null;
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

export function rgbToHex([r, g, b]: Rgb): string {
  return '#' + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
}

/** sRGB (D65) to CIE Lab. */
export function rgbToLab([r, g, b]: Rgb): Lab {
  const lin = (v: number) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const R = lin(r), G = lin(g), B = lin(b);
  const x = (R * 0.4124564 + G * 0.3575761 + B * 0.1804375) / 0.95047;
  const y = R * 0.2126729 + G * 0.7151522 + B * 0.0721750;
  const z = (R * 0.0193339 + G * 0.1191920 + B * 0.9503041) / 1.08883;
  const f = (v: number) => (v > 216 / 24389 ? Math.cbrt(v) : (24389 / 27 * v + 16) / 116);
  const fx = f(x), fy = f(y), fz = f(z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

export function hexToLab(hex: string | null | undefined): Lab | null {
  const rgb = hexToRgb(hex);
  return rgb ? rgbToLab(rgb) : null;
}

/** CIEDE2000: how different two colours look. Under about 2 is hard to see; over 20 is another colour. */
export function deltaE(x: Lab, y: Lab): number {
  const rad = Math.PI / 180;
  const [L1, a1, b1] = x, [L2, a2, b2] = y;
  const Cb = (Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2;
  const G = 0.5 * (1 - Math.sqrt(Cb ** 7 / (Cb ** 7 + 25 ** 7)));
  const a1p = (1 + G) * a1, a2p = (1 + G) * a2;
  const C1p = Math.hypot(a1p, b1), C2p = Math.hypot(a2p, b2);
  const hue = (b: number, a: number) => (b === 0 && a === 0 ? 0 : (Math.atan2(b, a) / rad + 360) % 360);
  const h1p = hue(b1, a1p), h2p = hue(b2, a2p);
  const dLp = L2 - L1, dCp = C2p - C1p;
  let dhp = 0;
  if (C1p * C2p !== 0) {
    dhp = h2p - h1p;
    if (dhp > 180) dhp -= 360; else if (dhp < -180) dhp += 360;
  }
  const dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin((dhp / 2) * rad);
  const Lbp = (L1 + L2) / 2, Cbp = (C1p + C2p) / 2;
  let hbp = h1p + h2p;
  if (C1p * C2p !== 0) {
    if (Math.abs(h1p - h2p) <= 180) hbp = (h1p + h2p) / 2;
    else hbp = h1p + h2p < 360 ? (h1p + h2p + 360) / 2 : (h1p + h2p - 360) / 2;
  }
  const T = 1 - 0.17 * Math.cos((hbp - 30) * rad) + 0.24 * Math.cos(2 * hbp * rad)
    + 0.32 * Math.cos((3 * hbp + 6) * rad) - 0.2 * Math.cos((4 * hbp - 63) * rad);
  const dTheta = 30 * Math.exp(-(((hbp - 275) / 25) ** 2));
  const Rc = 2 * Math.sqrt(Cbp ** 7 / (Cbp ** 7 + 25 ** 7));
  const Sl = 1 + (0.015 * (Lbp - 50) ** 2) / Math.sqrt(20 + (Lbp - 50) ** 2);
  const Sc = 1 + 0.045 * Cbp, Sh = 1 + 0.015 * Cbp * T;
  const Rt = -Math.sin(2 * dTheta * rad) * Rc;
  return Math.sqrt((dLp / Sl) ** 2 + (dCp / Sc) ** 2 + (dHp / Sh) ** 2 + Rt * (dCp / Sc) * (dHp / Sh));
}

const dist2 = (p: Lab, q: Lab) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;

interface Group { lab: Lab; rgb: Rgb; n: number }

/** Joins groups that look alike (ΔE under `limit`), weighted by size. */
function mergeGroups(groups: Group[], limit: number): Group[] {
  const out: Group[] = [];
  for (const g of [...groups].sort((a, b) => b.n - a.n)) {
    const near = out.find((o) => deltaE(o.lab, g.lab) < limit);
    if (!near) { out.push({ lab: [...g.lab], rgb: [...g.rgb], n: g.n }); continue; }
    const n = near.n + g.n;
    for (let i = 0; i < 3; i++) {
      near.lab[i] = (near.lab[i]! * near.n + g.lab[i]! * g.n) / n;
      near.rgb[i] = (near.rgb[i]! * near.n + g.rgb[i]! * g.n) / n;
    }
    near.n = n;
  }
  return out;
}

/**
 * The main colours of a picture, from its RGBA pixels (a canvas's ImageData). The background is
 * the colour most of the edge has; it is left out, and so are see-through pixels. Then the rest is
 * grouped (k-means in Lab), groups that look alike are joined, and small ones dropped.
 */
export function imageColours(data: ArrayLike<number>, width: number, height: number, opts: { k?: number; minShare?: number } = {}): ImageColour[] {
  const k = opts.k ?? 8, minShare = opts.minShare ?? 0.04;
  const labs: Lab[] = [], rgbs: Rgb[] = [], edge: Lab[] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      if ((data[i + 3] ?? 255) < 128) continue;
      const rgb: Rgb = [data[i]!, data[i + 1]!, data[i + 2]!];
      const lab = rgbToLab(rgb);
      const onEdge = x < 2 || y < 2 || x >= width - 2 || y >= height - 2;
      if (onEdge) edge.push(lab);
      labs.push(lab); rgbs.push(rgb);
    }
  }
  if (!labs.length) return [];

  // The background: edge colours that cover at least a quarter of the edge.
  const background = edge.length
    ? mergeGroups(edge.map((lab) => ({ lab, rgb: [0, 0, 0] as Rgb, n: 1 })), 8).filter((g) => g.n >= edge.length / 4).map((g) => g.lab)
    : [];
  let keep = labs.map((lab) => !background.some((b) => deltaE(b, lab) < 10));
  // A picture without a clear background (a close-up) keeps everything.
  if (keep.filter(Boolean).length < labs.length * 0.05) keep = labs.map(() => true);
  const pts = labs.filter((_, i) => keep[i]);
  const cols = rgbs.filter((_, i) => keep[i]);

  // Start from the pixel nearest the mean, then the one farthest from those chosen (deterministic).
  const mean: Lab = [0, 0, 0];
  pts.forEach((p) => { mean[0] += p[0] / pts.length; mean[1] += p[1] / pts.length; mean[2] += p[2] / pts.length; });
  const centres: Lab[] = [pts.reduce((a, b) => (dist2(b, mean) < dist2(a, mean) ? b : a))];
  const nearest = pts.map((p) => dist2(p, centres[0]!));
  while (centres.length < Math.min(k, pts.length)) {
    let far = 0;
    nearest.forEach((d, i) => { if (d > nearest[far]!) far = i; });
    if (nearest[far] === 0) break;
    const c = pts[far]!;
    centres.push([...c]);
    pts.forEach((p, i) => { nearest[i] = Math.min(nearest[i]!, dist2(p, c)); });
  }

  const owner = new Array<number>(pts.length).fill(0);
  for (let round = 0; round < 10; round++) {
    pts.forEach((p, i) => {
      let best = 0;
      centres.forEach((c, j) => { if (dist2(p, c) < dist2(p, centres[best]!)) best = j; });
      owner[i] = best;
    });
    centres.forEach((c, j) => {
      const sum: Lab = [0, 0, 0]; let n = 0;
      pts.forEach((p, i) => { if (owner[i] === j) { sum[0] += p[0]; sum[1] += p[1]; sum[2] += p[2]; n++; } });
      if (n) { c[0] = sum[0] / n; c[1] = sum[1] / n; c[2] = sum[2] / n; }
    });
  }

  const groups: Group[] = centres.map((lab, j) => {
    const rgb: Rgb = [0, 0, 0]; let n = 0;
    cols.forEach((c, i) => { if (owner[i] === j) { rgb[0] += c[0]; rgb[1] += c[1]; rgb[2] += c[2]; n++; } });
    return { lab, rgb: (n ? [rgb[0] / n, rgb[1] / n, rgb[2] / n] : rgb) as Rgb, n };
  }).filter((g) => g.n > 0);

  return toColours(mergeGroups(groups, 10), pts.length, minShare);
}

function toColours(groups: Group[], total: number, minShare: number): ImageColour[] {
  return groups
    .map((g) => ({ hex: rgbToHex(g.rgb), share: g.n / total }))
    .filter((c) => c.share >= minShare)
    .sort((a, b) => b.share - a.share);
}

/** The colours of several pictures together. Each picture counts the same. */
export function mergeImageColours(lists: ImageColour[][], minShare = 0.03): ImageColour[] {
  const used = lists.filter((l) => l.length);
  if (!used.length) return [];
  const groups: Group[] = used.flatMap((l) => l.flatMap((c) => {
    const rgb = hexToRgb(c.hex);
    return rgb ? [{ lab: rgbToLab(rgb), rgb, n: c.share / used.length }] : [];
  }));
  return toColours(mergeGroups(groups, 10), 1, minShare);
}

/** A paint near enough to count as the same colour as one in the picture. */
export const SAME_COLOUR = 12;

export interface ColourSuggestion {
  /** The colour in the pictures. */
  hex: string;
  share: number;
  /** The nearest paint by its swatch: one you own if any of yours has a swatch. */
  paint: PaintProduct;
  owned: boolean;
  /** ΔE between the colour and the paint's swatch. */
  distance: number;
}

/**
 * The colours in the pictures that the figure's paints do not cover yet, each with the nearest
 * paint. Compared with the plan when there is one, else with the figure's palette. A colour is
 * covered when one of those paints is within SAME_COLOUR of it, or is the paint that would be offered.
 */
export function missingColours(t: Tables, s: MiniatureSubject, colours: ImageColour[], max = 6): ColourSuggestion[] {
  const basis = s.current_plan_version_id ? planPaints(t, s) : figurePaints(t, s);
  const basisIds = new Set<Id>(basis.map((p) => p.id));
  const basisLabs = basis.flatMap((p) => { const l = hexToLab(p.swatch_hex); return l ? [l] : []; });
  const withSwatch = Object.values(t.paint_product).flatMap((p) => {
    const lab = !p.deleted_at ? hexToLab(p.swatch_hex) : null;
    return lab ? [{ p, lab, owned: ownershipOf(t, p.id) === 'owns' }] : [];
  });
  const owned = withSwatch.filter((x) => x.owned);
  const pool = owned.length ? owned : withSwatch;
  const out: ColourSuggestion[] = [];
  for (const c of colours) {
    const lab = hexToLab(c.hex);
    if (!lab || !pool.length) continue;
    if (basisLabs.some((b) => deltaE(b, lab) < SAME_COLOUR)) continue;
    let best = pool[0]!, bestD = deltaE(best.lab, lab);
    for (const x of pool) { const d = deltaE(x.lab, lab); if (d < bestD) { best = x; bestD = d; } }
    if (basisIds.has(best.p.id) || out.some((o) => o.paint.id === best.p.id)) continue;
    out.push({ hex: c.hex, share: c.share, paint: best.p, owned: best.owned, distance: bestD });
    if (out.length >= max) break;
  }
  return out;
}

/**
 * The current plan with one more part, painted with `paint`: «+ del» from the colours in the
 * pictures. The part is named after the paint, and you rename it in the plan. Saved as a new
 * version under arbeid (the caller says so when the plan was maleklar, beslutning 13. desember).
 */
export function planWithPart(t: Tables, s: MiniatureSubject, paint: PaintProduct, name = paint.name): PaintPlanPayload {
  if (!s.current_plan_version_id) throw new Error('Figuren har ingen maleplan');
  const p = payloadFromVersion(t, s.current_plan_version_id);
  p.elements.push({
    kind: 'part', name, from_element_id: null,
    steps: [{
      instruction: '', from_step_id: null, technique_id: null, recipe_id: null, image_asset_id: null,
      materials: [{ product: refOf(paint), role: 'base', role_label: null }], mix: null,
    }],
  });
  return p;
}
