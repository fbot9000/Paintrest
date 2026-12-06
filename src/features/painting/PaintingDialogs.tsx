/** The dialogs at the painting desk: the paints for the plan, «Ferdig», and a note on a step. R-5: moved from PaintingMode.tsx. */
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useCommand, useView } from '../../app/context';
import type { DeviationKind, Id, PaintProduct } from '../../domain/types';
import { ownershipOf, productList } from '../../domain/views';
import { shoppingList } from '../../domain/shopping';
import type { ElementView, PaintingView, StepView } from '../../domain/views';
import { Badge, Button, Dialog, ErrorNote, Field, OwnershipFlag, ProductName, Segmented, Stepper, Swatch } from '../../ui/components';
import './painting.css';

export const ROLE_LABEL: Record<string, string> = {
  base: 'Base', shade: 'Shade', layer: 'Lag', highlight: 'Høylys', wash: 'Wash', glaze: 'Glasur', mix: 'Blanding', other: 'Annet',
};

export function ProductListDialog({ open, onClose, view, currentElement }:
  { open: boolean; onClose: () => void; view: PaintingView; currentElement: ElementView | null }) {
  const [scope, setScope] = useState<'all' | 'part'>('all');
  useEffect(() => { if (open) setScope(currentElement ? 'part' : 'all'); }, [open, currentElement]);
  const rows = productList(view, scope === 'part' && currentElement ? [currentElement.element.id] : undefined);
  const missing = rows.filter((r) => r.ownership !== 'owns').length;
  // O-18: which of the paints you lack are on the shopping list, and one button for the rest.
  const onList = useView((t) => new Set(shoppingList(t).map((r) => r.product.id)));
  const toAdd = rows.filter((r) => r.ownership !== 'owns' && !onList.has(r.product.id));
  const { run, error, clearError } = useCommand();
  const addAll = () => run(async (c) => {
    for (const r of toAdd) await c.addToShoppingList(r.product.id, { priority: 'necessary', project_ids: [view.subject.project_id] });
  });
  return (
    <Dialog open={open} onClose={onClose} title="Finn fram malingene" wide footer={<Button variant="primary" onClick={onClose}>Lukk</Button>}>
      {currentElement && (
        <Segmented
          label="Omfang"
          value={scope}
          onChange={setScope}
          options={[{ value: 'all', label: 'Hele planen' }, { value: 'part', label: currentElement.element.name }]}
        />
      )}
      <p className="small muted">
        {rows.length} produkter{missing > 0 ? ` · ${missing} er ikke registrert som eid` : ''}. Annen maling fra notatene er tatt med.
      </p>
      {missing > 0 && (
        <div className="pm-shopping">
          {toAdd.length > 0
            ? <Button onClick={addAll}>Legg {toAdd.length === 1 ? 'den' : `de ${toAdd.length}`} som mangler på handlelisten</Button>
            : <span className="small">Alle du mangler, står på handlelisten.</span>}
          <Link className="small" to="/malinger/handleliste">Åpne handlelisten</Link>
        </div>
      )}
      <ErrorNote error={error} onClose={clearError} />
      <ul className="pm-list">
        {rows.map((r) => (
          <li key={r.product.id}>
            <Swatch hex={r.product.swatch_hex} size={28} />
            <div>
              <ProductName product={r.product} />
              <span className="small muted">{r.element_names.join(', ')}</span>
            </div>
            {r.ownership !== 'owns' && onList.has(r.product.id) && <Badge tone="neutral">På handlelisten</Badge>}
            <OwnershipFlag ownership={r.ownership} />
          </li>
        ))}
      </ul>
    </Dialog>
  );
}

export function FinishDialog({ open, onClose, view, onConfirm }:
  { open: boolean; onClose: () => void; view: PaintingView; onConfirm: (q: number) => void }) {
  const s = view.subject;
  const left = s.physical_count - s.finished_count;
  const [q, setQ] = useState(1);
  useEffect(() => { if (open) setQ(s.grouping === 'group' ? left : 1); }, [open, left, s.grouping]);
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={s.grouping === 'group' ? 'Marker figurer ferdige' : `Marker ${s.name} ferdig`}
      footer={<>
        <Button onClick={onClose}>Avbryt</Button>
        <Button variant="primary" onClick={() => onConfirm(q)}>Marker ferdig</Button>
      </>}
    >
      {s.grouping === 'group' && (
        <div className="field-row">
          <span className="field-label">Antall ferdige nå</span>
          <Stepper label="Antall ferdige" value={q} min={1} max={left} onChange={setQ} />
          <span className="small muted">{s.finished_count + q} av {s.physical_count} etterpå</span>
        </div>
      )}
      <p>Plan v{view.plan?.version_number} lagres som det som ble brukt.</p>
      {view.open_deviations.length > 0 ? (
        <p className="pm-warn">
          {view.open_deviations.length} {view.open_deviations.length === 1 ? 'notat lagres' : 'notater lagres'} med og låses. De vises ikke lenger i malevisningen for denne planversjonen etterpå
          {s.grouping === 'group' && left - q > 0 ? `, heller ikke for de ${left - q} figurene som gjenstår` : ''}.
        </p>
      ) : (
        <p className="small muted">Ingen notater.</p>
      )}
    </Dialog>
  );
}

export function DeviationDialog({ element, step, products, onClose, onSave, onCreateProduct }: {
  element: ElementView;
  step: StepView | null;
  products: { product: PaintProduct; ownership: ReturnType<typeof ownershipOf> }[];
  onClose: () => void;
  onSave: (kind: DeviationKind, payload: { from_product_id?: Id; to_product_id?: Id; text?: string }, stepId: Id | null) => void;
  onCreateProduct: (name: string, manufacturer: string | null) => Promise<Id | undefined>;
}) {
  const stepMaterials = step ? step.materials.filter((m) => !m.swapped_to) : [];
  // A note about what you did differently; a different paint is the one kind kept apart, so it can be baked into the plan.
  const kinds: { value: DeviationKind; label: string }[] = [
    { value: 'note', label: 'Notat' },
    ...(stepMaterials.length ? [{ value: 'swap_product' as const, label: 'Annen maling' }] : []),
  ];
  const [kind, setKind] = useState<DeviationKind>('note');
  const [from, setFrom] = useState<Id>(stepMaterials[0]?.product.id ?? '');
  const [to, setTo] = useState<Id>('');
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const [newName, setNewName] = useState('');
  const [newMaker, setNewMaker] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products
      .filter((p) => p.product.id !== from)
      .filter((p) => !q || `${p.product.name} ${p.product.manufacturer ?? ''}`.toLowerCase().includes(q))
      .slice(0, 30);
  }, [products, query, from]);

  const title = step ? `Notat til steg ${step.step.position + 1} · ${element.element.name}` : `Notat · ${element.element.name}`;

  return (
    <Dialog
      open
      wide
      onClose={onClose}
      title={title}
      footer={<>
        <Button onClick={onClose}>Avbryt</Button>
        <Button
          variant="primary"
          disabled={kind === 'swap_product' ? !to : !text.trim()}
          onClick={() => onSave(kind, kind === 'swap_product' ? { from_product_id: from, to_product_id: to } : { text }, step?.step.id ?? null)}
        >Lagre notatet</Button>
      </>}
    >
      <p className="small muted">Hva gjorde du annerledes, og hva lærte du? Notatet gjelder denne planen for denne miniatyren, og du ser det når neste versjon av planen lages.</p>
      {kinds.length > 1 && <Segmented label="Type notat" value={kind} onChange={setKind} options={kinds} />}

      {kind === 'swap_product' ? (
        <>
          <Field label="Maling som byttes ut">
            {(id) => (
              <select id={id} value={from} onChange={(e) => { setFrom(e.target.value); setTo(''); }}>
                {stepMaterials.map((m) => <option key={m.product.id} value={m.product.id}>{m.product.name} ({ROLE_LABEL[m.material.role]})</option>)}
              </select>
            )}
          </Field>
          <Field label="Bruk i stedet">
            {(id) => <input id={id} type="search" value={query} placeholder="Søk i malingene" onChange={(e) => setQuery(e.target.value)} />}
          </Field>
          <ul className="pm-pick" role="listbox" aria-label="Malinger">
            {filtered.map((p) => (
              <li key={p.product.id}>
                <button type="button" role="option" aria-selected={to === p.product.id} className={to === p.product.id ? 'on' : ''} onClick={() => setTo(p.product.id)}>
                  <Swatch hex={p.product.swatch_hex} size={20} />
                  <ProductName product={p.product} />
                  <OwnershipFlag ownership={p.ownership} />
                </button>
              </li>
            ))}
          </ul>
          <details className="pm-newprod">
            <summary>Malingen finnes ikke i listen</summary>
            <div className="pm-newprod-row">
              <Field label="Navn">{(id) => <input id={id} value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Ny maling" />}</Field>
              <Field label="Produsent (valgfritt)">{(id) => <input id={id} value={newMaker} onChange={(e) => setNewMaker(e.target.value)} />}</Field>
              <Button onClick={async () => {
                const id = await onCreateProduct(newName, newMaker || null);
                if (id) { setTo(id); setNewName(''); setNewMaker(''); }
              }}>Opprett og velg</Button>
            </div>
            <p className="small muted">Lagres som ubekreftet produkt og registreres som eid.</p>
          </details>
        </>
      ) : (
        <Field label="Notat">
          {(id) => <textarea id={id} value={text} onChange={(e) => setText(e.target.value)} autoFocus />}
        </Field>
      )}
    </Dialog>
  );
}
