/** The paint types Paintrest knows, used by the collection, the import and the agent. */
export const PAINT_KINDS = ['primer', 'base', 'layer', 'shade', 'contrast', 'technical', 'metallic', 'ink', 'dry', 'air', 'medium', 'other'] as const;

export type PaintKind = typeof PAINT_KINDS[number];
