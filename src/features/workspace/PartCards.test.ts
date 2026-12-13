import { describe, expect, it } from 'vitest';
import { partOf } from './PartCards';
import type { DocElement, DocStep } from './PlanDoc';

const step = (paints: string[], image: DocStep['image'] = null): DocStep => ({
  instruction: 'x', change: null, mix: null, image,
  materials: paints.map((name) => ({ name, maker: null, hex: null, role: 'base' as const, role_label: null, status: 'owns' as const })),
});

describe('en del på figursiden (R-9)', () => {
  it('har bildet til det første steget som har et, og malingene i alle stegene', () => {
    const el: DocElement = { name: 'Kappe', key: 'e1', kind: 'part', change: null,
      steps: [step(['Caliban Green']), step(['Nuln Oil', 'Caliban Green'], { id: 'a', file_id: 'f', label: 'Kappen' })] };
    const p = partOf(el, 0);
    expect(p.key).toBe('e1');
    expect(p.image?.file_id).toBe('f');
    expect([...p.paints]).toEqual(['Caliban Green', 'Nuln Oil']);
  });
  it('en del uten nøkkel får en etter plassen sin, og en del uten bilder har ikke bilde', () => {
    const p = partOf({ name: 'Base', kind: 'part', change: null, steps: [step([])] }, 3);
    expect(p.key).toBe('del-3');
    expect(p.image).toBeNull();
  });
});
