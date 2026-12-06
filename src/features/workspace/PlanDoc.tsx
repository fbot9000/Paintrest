/**
 * Reading view of a paint plan: the same layout for an agent's proposal and
 * for the approved plan. Steps are short text with paints as small chips;
 * ownership is shown only when something is missing.
 */
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { matchProduct } from '../../domain/paints';
import type { PaintPlanPayload } from '../../domain/agent';
import type { ElementKind, MaterialRole, Tables } from '../../domain/types';
import type { PaintingView, ReferenceView } from '../../domain/views';
import { assetReference, ownershipOf } from '../../domain/views';
import { FileImage, Swatch } from '../../ui/components';

export const ROLE_LABEL: Record<MaterialRole, string> = {
  base: 'Base', shade: 'Shade', layer: 'Lag', highlight: 'Høylys', wash: 'Wash', glaze: 'Glasur', mix: 'Blanding', other: 'Annet',
};

export type PaintStatus = 'owns' | 'not_owned' | 'unknown' | 'missing';

export interface DocMaterial {
  name: string;
  maker: string | null;
  hex: string | null;
  role: MaterialRole;
  role_label: string | null;
  status: PaintStatus;
}

export type Change = 'new' | 'changed' | null;

/** A technique or recipe from the library (O-2). */
export interface DocLink {
  id: string;
  name: string;
}

export interface DocStep {
  instruction: string;
  materials: DocMaterial[];
  mix: string | null;
  change: Change;
  /** O-2: the step's technique and recipe. Undefined: not stated (an agent's proposal keeps the earlier step's). */
  technique?: DocLink | null;
  recipe?: DocLink | null;
  /** R-7: how the step looks when it is right. Undefined: not stated (kept from the earlier step). */
  image?: DocImage | null;
}

export interface DocImage {
  id: string;
  file_id: string | null;
  label: string;
}

const image = (r: ReferenceView | null): DocImage | null => (r ? { id: r.asset.id, file_id: r.file_id, label: r.label } : null);

const link = (row: { id: string; name: string } | undefined | null): DocLink | null => (row ? { id: row.id, name: row.name } : null);

export interface DocElement {
  name: string;
  /** The part in the approved version (its id), so a renamed part is still the same part (O-1). */
  key?: string | null;
  kind: ElementKind;
  steps: DocStep[];
  change: Change;
}

export function docFromPayload(t: Tables, p: PaintPlanPayload): DocElement[] {
  return p.elements.map((el) => ({
    name: el.name, key: el.from_element_id ?? null, kind: el.kind, change: null,
    steps: el.steps.map((st) => ({
      instruction: st.instruction, change: null,
      technique: st.technique_id === undefined ? undefined : link(st.technique_id ? t.technique[st.technique_id] : null),
      recipe: st.recipe_id === undefined ? undefined : link(st.recipe_id ? t.recipe[st.recipe_id] : null),
      image: st.image_asset_id === undefined ? undefined : image(st.image_asset_id ? assetReference(t, st.image_asset_id) : null),
      mix: st.mix ? st.mix.components.map((c) => `${c.parts} ${c.product.name}`).join(' + ') : null,
      materials: st.materials.map((m) => {
        const match = matchProduct(t, m.product);
        return {
          name: m.product.name, maker: [m.product.manufacturer, m.product.range].filter(Boolean).join(' · ') || null,
          hex: match?.swatch_hex ?? m.product.hex ?? null, role: m.role, role_label: m.role_label,
          status: match ? ownershipOf(t, match.id) : 'missing',
        };
      }),
    })),
  }));
}

export function docFromView(v: PaintingView): DocElement[] {
  return v.elements.map((ev) => ({
    name: ev.element.name, key: ev.element.id, kind: ev.element.kind, change: null,
    steps: ev.steps.map((sv) => ({
      instruction: sv.step.instruction, change: null, mix: null,
      technique: link(sv.technique), recipe: link(sv.recipe), image: image(sv.image),
      materials: sv.materials.map((m) => ({
        name: m.product.name, maker: [m.product.manufacturer, m.product.range_name].filter(Boolean).join(' · ') || null,
        hex: m.product.swatch_hex, role: m.material.role, role_label: m.material.role_label ?? null, status: m.ownership,
      })),
    })),
  }));
}

const sig = (s: DocStep) => `${s.instruction.trim()}|${s.materials.map((m) => `${m.name}:${m.role}`).sort().join(',')}`;
/** A link that is not stated (undefined) is kept from the earlier step, so it is not a change. */
const sameLink = (a: { id: string } | null | undefined, b: { id: string } | null | undefined) => a === undefined || b === undefined || (a?.id ?? null) === (b?.id ?? null);
const sameStep = (a: DocStep, b: DocStep) => sig(a) === sig(b) && sameLink(a.technique, b.technique) && sameLink(a.recipe, b.recipe) && sameLink(a.image, b.image);

/** Marks new and changed steps compared with the current version (matched by part, then name, and position). */
export function markChanges(next: DocElement[], current: DocElement[]): { elements: DocElement[]; changed: number; added: number; removed: string[] } {
  const byName = new Map(current.map((e) => [e.name.trim().toLowerCase(), e]));
  const used = new Set<DocElement>();
  let changed = 0;
  let added = 0;
  const elements = next.map((el) => {
    const found = (el.key ? current.find((e) => e.key === el.key) : undefined) ?? byName.get(el.name.trim().toLowerCase());
    const old = found && !used.has(found) ? found : undefined;
    if (old) used.add(old);
    if (!old) {
      added += el.steps.length;
      return { ...el, change: 'new' as const, steps: el.steps.map((s) => ({ ...s, change: 'new' as const })) };
    }
    return {
      ...el,
      steps: el.steps.map((s, i) => {
        const before = old.steps[i];
        if (!before) { added++; return { ...s, change: 'new' as const }; }
        if (!sameStep(before, s)) { changed++; return { ...s, change: 'changed' as const }; }
        return s;
      }),
    };
  });
  const removed = current.filter((e) => !used.has(e)).map((e) => e.name);
  return { elements, changed, added, removed };
}

const STATUS_LABEL: Record<Exclude<PaintStatus, 'owns'>, string> = { missing: 'ikke i katalogen', not_owned: 'eier ikke', unknown: 'ukjent om du eier' };

/** A paint in a step: swatch and name. Role, maker and ownership are in the tooltip; only a missing paint is marked. */
export function PaintChip({ m }: { m: DocMaterial }) {
  const warn = m.status === 'missing' || m.status === 'not_owned';
  return (
    <span className={`pd-paint ${warn ? 'warn' : ''}`} title={[m.role_label ?? ROLE_LABEL[m.role], m.maker, m.status !== 'owns' ? STATUS_LABEL[m.status] : null].filter(Boolean).join(' · ')}>
      <Swatch hex={m.hex} size={12} />
      {m.name}
      {warn && <span className="pd-flag" aria-label={STATUS_LABEL[m.status as 'missing' | 'not_owned']}>!</span>}
    </span>
  );
}

export function elementId(i: number) {
  return `plan-del-${i}`;
}

/** One line with the parts of the plan and their step counts; each jumps to its part. */
export function Outline({ elements }: { elements: DocElement[] }) {
  return (
    <nav className="pd-outline" aria-label="Delene i planen">
      {elements.map((el, i) => (
        <button key={i} type="button" className={el.change ? 'changed' : ''}
          onClick={() => document.getElementById(elementId(i))?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
          {el.name}
        </button>
      ))}
    </nav>
  );
}

/** The palette as a row of swatches (names in the tooltip). Opens the Palett tab when it can. */
export function PaletteStrip({ items, onOpen }: { items: { name: string; hex: string | null }[]; onOpen?: () => void }) {
  if (!items.length) return null;
  const swatches = items.map((p, i) => <span key={i} title={p.name}><Swatch hex={p.hex} size={18} /></span>);
  return onOpen
    ? <button type="button" className="pd-palette" onClick={onOpen} title="Åpne paletten" aria-label={`Palett: ${items.length} malinger`}>{swatches}</button>
    : <div className="pd-palette" aria-label={`Palett: ${items.length} malinger`}>{swatches}</div>;
}

export function ChangeBadge({ change }: { change: Change }) {
  if (!change) return null;
  return <span className={`pd-change ${change}`}>{change === 'new' ? 'Ny' : 'Endret'}</span>;
}

/** Read-only step: instruction and paints. */
export function StepRead({ s, actions }: { s: DocStep; actions?: ReactNode }) {
  return (
    <div className={`pd-step ${s.change ?? ''} ${s.image ? 'has-img' : ''}`}>
      {s.image && <FileImage fileId={s.image.file_id} alt={`Slik ser steget ut: ${s.image.label}`} className="pd-step-img" />}
      <p>{s.instruction || <em className="muted">Ingen instruks</em>} <ChangeBadge change={s.change} /></p>
      {(s.materials.length > 0 || s.mix) && (
        <div className="pd-paints">
          {s.materials.map((m, i) => <PaintChip key={i} m={m} />)}
          {s.mix && <span className="small muted">Blanding: {s.mix}</span>}
        </div>
      )}
      {(s.technique || s.recipe) && (
        <div className="pd-links small">
          {s.technique && <Link to={`/bibliotek/teknikker/${s.technique.id}`}>Teknikk: {s.technique.name}</Link>}
          {s.recipe && <Link to={`/bibliotek/oppskrifter/${s.recipe.id}`}>Oppskrift: {s.recipe.name}</Link>}
        </div>
      )}
      {actions && <span className="pd-step-actions">{actions}</span>}
    </div>
  );
}

/** A whole plan, read-only (the approved version, or the current one next to a proposal). */
export function PlanRead({ elements }: { elements: DocElement[] }) {
  return (
    <div className="pd-elements">
      {elements.map((el, i) => (
        <section key={i} id={elementId(i)} className={`pd-el ${el.kind}`}>
          <h3>{el.name} <ChangeBadge change={el.change} /></h3>
          <ol>{el.steps.map((s, si) => <li key={si}><StepRead s={s} /></li>)}</ol>
        </section>
      ))}
    </div>
  );
}

/** Closes the «⋯» menu a button sits in. */
export function closeMenu(e: { currentTarget: HTMLElement }) {
  const d = e.currentTarget.closest('details');
  if (d) d.open = false;
}
