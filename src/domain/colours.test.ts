import { describe, expect, it } from 'vitest';
import { createLocalCommands } from '../data/local-commands';
import { memoryPersistence } from '../data/persistence';
import { buildSampleData } from '../data/seed';
import { Store } from '../data/store';
import { deltaE, hexToLab, imageColours, mergeImageColours, missingColours, planWithPart } from './colours';
import { isPlanReady } from './views';
import type { PaintProduct } from './types';

/** A picture `w`×`h` filled by `paint(x, y)` → [r, g, b] or null for see-through. */
function picture(w: number, h: number, paint: (x: number, y: number) => [number, number, number] | null) {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = paint(x, y), i = (y * w + x) * 4;
    if (c) { data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; data[i + 3] = 255; }
  }
  return data;
}

async function sample() {
  const p = memoryPersistence();
  const store = new Store(await buildSampleData(p, { examplePaints: true }), p);
  return { store, cmd: createLocalCommands(store) };
}

describe('fargene i bildene (R-9 steg 3)', () => {
  it('regner fargeforskjell som CIEDE2000', () => {
    expect(deltaE([50, 2.6772, -79.7751], [50, 0, -82.7485])).toBeCloseTo(2.0425, 3);
    expect(deltaE([50, 0, 0], [50, -1, 2])).toBeCloseTo(2.3669, 3);
    expect(deltaE([60, 10, 10], [60, 10, 10])).toBe(0);
  });

  it('finner fargene på figuren og lar bakgrunnen være', () => {
    // White background, a red cloak on the left half of the figure and a blue one on the right.
    const data = picture(40, 40, (x, y) => {
      if (x < 8 || x >= 32 || y < 8 || y >= 32) return [250, 250, 250];
      return x < 20 ? [180, 30, 30] : [30, 50, 170];
    });
    const colours = imageColours(data, 40, 40);
    expect(colours).toHaveLength(2);
    expect(colours.every((c) => deltaE(hexToLab(c.hex)!, hexToLab('#fafafa')!) > 20)).toBe(true);
    const red = colours.find((c) => deltaE(hexToLab(c.hex)!, hexToLab('#b41e1e')!) < 3);
    expect(red?.share).toBeCloseTo(0.5, 1);
  });

  it('dropper gjennomsiktige punkter og små flekker', () => {
    const data = picture(30, 30, (x, y) => {
      if (x < 5 || y < 5 || x >= 25 || y >= 25) return null;
      return x === 12 && y === 12 ? [0, 255, 0] : [200, 170, 60];
    });
    const colours = imageColours(data, 30, 30);
    expect(colours).toHaveLength(1);
  });

  it('slår sammen fargene fra flere bilder, og hvert bilde teller like mye', () => {
    const merged = mergeImageColours([
      [{ hex: '#b41e1e', share: 1 }],
      [{ hex: '#b51f1f', share: 0.5 }, { hex: '#1e32aa', share: 0.5 }],
    ]);
    expect(merged).toHaveLength(2);
    expect(merged[0]!.share).toBeCloseTo(0.75, 5);
  });

  it('foreslår den nærmeste malingen du har, for farger planen ikke har', async () => {
    const { store } = await sample();
    const t = store.getTables();
    const merlin = Object.values(t.miniature_subject).find((s) => s.name === 'Merlin')!;
    const used = Object.values(t.paint_product).find((p) => p.name === 'Chaos Black')!;
    const all = missingColours(t, merlin, [{ hex: used.swatch_hex!, share: 0.5 }, { hex: '#ff00ff', share: 0.2 }]);
    // The plan's own black is covered; the magenta gets the nearest paint with a swatch.
    expect(all.map((c) => c.hex)).toEqual(['#ff00ff']);
    expect(all[0]!.paint.swatch_hex).toBeTruthy();
  });

  it('«+ del» legger en ny del i planen, og en maleklar plan blir under arbeid', async () => {
    const { store, cmd } = await sample();
    let t = store.getTables();
    const merlin = Object.values(t.miniature_subject).find((s) => s.name === 'Merlin')!;
    await cmd.setPlanReady(merlin.id, true);
    t = store.getTables();
    const before = Object.values(t.plan_element).filter((e) => e.plan_version_id === merlin.current_plan_version_id).length;
    const paint = Object.values(t.paint_product).find((p) => p.swatch_hex && !p.deleted_at) as PaintProduct;
    const s = t.miniature_subject[merlin.id]!;
    await cmd.savePlanVersion(s.id, { base_version_id: s.current_plan_version_id, payload: planWithPart(t, s, paint), baked_deviation_ids: [] });
    t = store.getTables();
    const after = t.miniature_subject[merlin.id]!;
    expect(after.current_plan_version_id).not.toBe(s.current_plan_version_id);
    const parts = Object.values(t.plan_element).filter((e) => e.plan_version_id === after.current_plan_version_id);
    expect(parts).toHaveLength(before + 1);
    expect(parts.some((e) => e.name === paint.name)).toBe(true);
    expect(isPlanReady(after)).toBe(false);
  });
});
