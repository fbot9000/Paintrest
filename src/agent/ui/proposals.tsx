/** The agent column's proposals and changes: the card, the review dialog, and what a change set shows. R-5: moved from AgentPanel.tsx. */
import { useState } from 'react';
import { useApp, useView } from '../../app/context';
import { describeOps, planProductRefs, productKey, proposalTitle } from '../../domain/agent';
import { matchProduct } from '../../domain/paints';
import type { CatalogChangePayload, CatalogSubjectPayload, PaintPlanPayload, ReferenceSelectionPayload, SourceRef } from '../../domain/agent';
import type { AgentChangeSet, Id, ResearchProposal } from '../../domain/types';
import { ownershipOf } from '../../domain/views';
import { Badge, Button, Dialog, ErrorNote, Field, OwnershipFlag, ProductName, Segmented, Stepper, Swatch } from '../../ui/components';
import './agent.css';
import { shortUrl } from './messages';

export const EVIDENCE_LABEL = { documented: 'Dokumentert', synthesized: 'Foreslått av AI', unresolved: 'Uavklart' } as const;

export function ProposalCard({ p, title, onReview, onReject, onApprove }: {
  p: ResearchProposal; title: string; onReview: () => void; onReject: () => void; onApprove: () => void;
}) {
  const isPlan = p.result_type === 'paint_plan' || p.result_type === 'plan_revision';
  const isRefs = p.result_type === 'reference_selection';
  const needsProducts = useView((t) => isPlan && planProductRefs(p.payload as PaintPlanPayload).some((r) => !matchProduct(t, r)), [p]);
  return (
    <article className="proposal">
      <div className="proposal-top">
        <span className="mono small">{p.ref}</span>
        <Badge tone="dark">{KIND_LABEL[p.result_type] ?? p.result_type}</Badge>
        <Badge tone={p.evidence === 'unresolved' ? 'warn' : 'neutral'}>{EVIDENCE_LABEL[p.evidence]}</Badge>
      </div>
      <strong>{title}</strong>
      {p.result_type === 'reference_selection' && <Thumbs payload={p.payload as ReferenceSelectionPayload} />}
      {p.result_type === 'catalog_subject' && <SourceList sources={(p.payload as CatalogSubjectPayload).sources ?? []} compact />}
      {p.result_type === 'catalog_change' && <ChangeList payload={p.payload as CatalogChangePayload} />}
      {p.uncertainty.length > 0 && (
        <details className="proposal-unc">
          <summary>Usikkerhet ({p.uncertainty.length})</summary>
          <ul>{p.uncertainty.map((u, i) => <li key={i}>{u.reason}</li>)}</ul>
        </details>
      )}
      {p.last_error && <p className="proposal-err">{p.last_error}</p>}
      <div className="proposal-actions">
        {isPlan || isRefs || needsProducts
          ? <Button variant="primary" onClick={onReview}>Se gjennom</Button>
          : <Button variant="primary" onClick={onApprove}>Godkjenn</Button>}
        {p.result_type === 'catalog_subject' && <Button onClick={onReview}>Rediger</Button>}
        <Button variant="ghost" onClick={onReject}>Avvis</Button>
      </div>
    </article>
  );
}

export function ReviewDialog({ proposalId, onClose, onDone }: { proposalId: Id; onClose: () => void; onDone: () => void }) {
  const app = useApp();
  const data = useView((t) => {
    const p = t.research_proposal[proposalId];
    if (!p) return null;
    const products = Object.values(t.paint_product).filter((x) => !x.deleted_at)
      .sort((a, b) => a.name.localeCompare(b.name, 'nb'));
    return { p, t, products, title: proposalTitle(t, p.result_type, p.payload) };
  }, [proposalId]);
  const [choices, setChoices] = useState<Record<string, Id | 'create'>>({});
  const [catalog, setCatalog] = useState<CatalogSubjectPayload | null>(
    () => (data?.p.result_type === 'catalog_subject' ? { ...(data.p.payload as CatalogSubjectPayload) } : null),
  );
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const refsPayload = data?.p.result_type === 'reference_selection' ? (data.p.payload as ReferenceSelectionPayload) : null;
  const [picked, setPicked] = useState<string[]>(() => refsPayload?.images.map((i) => i.image_url) ?? []);
  const [cover, setCover] = useState(() => !!refsPayload && !data?.t.miniature_subject[refsPayload.subject_id]?.official_asset_id);
  if (!data) return null;
  const { p, t } = data;

  const approve = async () => {
    setBusy(true);
    setError(null);
    try {
      if (catalog) await app.research.editCatalogProposal(p.id, catalog);
      await app.research.approveProposal(p.id, { product_choices: choices, ...(refsPayload ? { image_urls: picked, set_cover: cover } : {}) });
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const plan = p.result_type === 'paint_plan' || p.result_type === 'plan_revision' ? (p.payload as PaintPlanPayload) : null;
  const refs = plan ? planProductRefs(plan) : [];
  const unresolved = refs.filter((r) => !matchProduct(t, r) && !choices[productKey(r)]);

  return (
    <Dialog
      open
      wide
      onClose={onClose}
      title={`${p.ref} · ${data.title}`}
      footer={<>
        <Button variant="ghost" className="push-left" onClick={async () => { await app.research.rejectProposal(p.id); onDone(); }}>Avvis</Button>
        <Button onClick={onClose}>Lukk</Button>
        <Button variant="primary" disabled={busy || unresolved.length > 0 || (!!refsPayload && !picked.length)} onClick={approve}>
          {busy ? (refsPayload ? 'Henter bilder …' : 'Godkjenner …') : p.result_type === 'plan_revision' ? 'Ta i bruk som ny versjon' : refsPayload ? `Lagre ${picked.length} bilde${picked.length === 1 ? '' : 'r'}` : 'Godkjenn'}
        </Button>
      </>}
    >
      <div className="review-meta">
        <Badge>{EVIDENCE_LABEL[p.evidence]}</Badge>
        <span className="small muted">Laget av {p.model_id}</span>
      </div>
      {p.uncertainty.length > 0 && (
        <div className="review-unc">
          <span className="eyebrow">Usikkerhet</span>
          <ul>{p.uncertainty.map((u, i) => <li key={i}>{u.path && <span className="mono small">{u.path}: </span>}{u.reason}</li>)}</ul>
        </div>
      )}

      {catalog && (
        <div className="review-catalog">
          <Field label="Navn">{(id) => <input id={id} value={catalog.name} onChange={(e) => setCatalog({ ...catalog, name: e.target.value })} />}</Field>
          <div className="field">
            <span className="field-label">Gruppering</span>
            <Segmented label="Gruppering" value={catalog.grouping} onChange={(g) => setCatalog({ ...catalog, grouping: g, physical_count: g === 'single' ? 1 : Math.max(2, catalog.physical_count) })}
              options={[{ value: 'single', label: 'Enkeltfigur' }, { value: 'group', label: 'Malegruppe' }]} />
          </div>
          {catalog.grouping === 'group' && (
            <div className="field-row">
              <span className="field-label">Fysiske figurer</span>
              <Stepper label="Fysiske figurer" value={catalog.physical_count} min={1} onChange={(n) => setCatalog({ ...catalog, physical_count: n })} />
            </div>
          )}
          <p className="small muted">
            Utvidelse: {catalog.expansion_name ?? 'grunnspill'} · Kategori: {catalog.category_label ?? '–'}
            {catalog.count_basis && ` · Antall ${catalog.count_basis === 'documented' ? 'dokumentert' : 'utledet'}`}
          </p>
          {catalog.note && <p>{catalog.note}</p>}
          <SourceList sources={catalog.sources ?? []} />
        </div>
      )}

      {refsPayload && (
        <div className="review-refs">
          {refsPayload.note && <p>{refsPayload.note}</p>}
          <p className="small muted">Bildene er hentet fra sidene agenten åpnet. Kryss av for dem du vil beholde. De lagres som kilder med lenke tilbake til siden.</p>
          <div className="ref-grid">
            {refsPayload.images.map((img) => {
              const on = picked.includes(img.image_url);
              return (
                <label key={img.image_url} className={`ref-tile ${on ? 'on' : ''}`}>
                  <img src={app.ai.imageProxyUrl(img.image_url)} alt={img.caption ?? ''} loading="lazy" />
                  <span className="ref-cap">
                    <input type="checkbox" checked={on} onChange={(e) => setPicked((cur) => e.target.checked ? [...cur, img.image_url] : cur.filter((u) => u !== img.image_url))} />
                    <span>{img.caption ?? 'Uten bildetekst'}</span>
                  </span>
                  <a href={img.page_url} target="_blank" rel="noreferrer" className="small" onClick={(e) => e.stopPropagation()}>{img.creator ?? img.site} ↗</a>
                </label>
              );
            })}
          </div>
          {!t.miniature_subject[refsPayload.subject_id]?.official_asset_id && (
            <label className="replace">
              <input type="checkbox" checked={cover} onChange={(e) => setCover(e.target.checked)} />
              Bruk det første valgte bildet som bilde for miniatyren
            </label>
          )}
        </div>
      )}

      {plan && (
        <>
          {plan.note && <p>{plan.note}</p>}
          <SourceList sources={plan.sources ?? []} />
          <div className="review-products">
            <span className="eyebrow">Malinger i planen</span>
            <p className="small muted">Malinger som ikke finnes i katalogen, må kobles til et produkt eller opprettes som ubekreftet før planen kan tas i bruk.</p>
            <ul>
              {refs.map((r) => {
                const key = productKey(r);
                const m = matchProduct(t, r);
                return (
                  <li key={key}>
                    {m ? (
                      <>
                        <Swatch hex={m.swatch_hex} size={20} />
                        <ProductName product={m} />
                        <OwnershipFlag ownership={ownershipOf(t, m.id)} />
                      </>
                    ) : (
                      <>
                        <Swatch hex={null} size={20} />
                        <span><strong>{r.name}</strong> <span className="small muted">{[r.manufacturer, r.range].filter(Boolean).join(' · ') || 'ukjent produsent'}</span></span>
                        <select
                          aria-label={`Produkt for ${r.name}`}
                          value={choices[key] ?? ''}
                          onChange={(e) => setChoices({ ...choices, [key]: e.target.value as Id | 'create' })}
                        >
                          <option value="">Velg …</option>
                          <option value="create">Opprett som ubekreftet produkt</option>
                          {data.products.map((x) => <option key={x.id} value={x.id}>{x.name}{x.manufacturer ? ` (${x.manufacturer})` : ''}</option>)}
                        </select>
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="review-plan">
            {plan.elements.map((el, i) => (
              <section key={i}>
                <h3>{el.name} <span className="eyebrow">{el.kind === 'operation' ? 'Felles operasjon' : 'Del'}</span></h3>
                <ol>
                  {el.steps.map((s, j) => (
                    <li key={j}>
                      <p>{s.instruction || <em className="muted">Ingen instruks</em>}</p>
                      {(s.materials.length > 0 || s.mix) && (
                        <p className="small muted">
                          {s.materials.map((m) => `${m.role}: ${m.product.name}`).join(' · ')}
                          {s.mix && ` · ${s.mix.label ?? 'Blanding'}: ${s.mix.components.map((c) => `${c.parts} ${c.product.name}`).join(' + ')}`}
                        </p>
                      )}
                    </li>
                  ))}
                </ol>
              </section>
            ))}
          </div>
        </>
      )}
      <ErrorNote error={error ?? p.last_error ?? null} />
    </Dialog>
  );
}

// ---------- Små visninger ----------

export const KIND_LABEL: Record<string, string> = {
  catalog_subject: 'Ny miniatyr', paint_plan: 'Ny maleplan', plan_revision: 'Ny planversjon', reference_selection: 'Referansebilder',
  catalog_change: 'Endring i katalogen',
};

export function Thumbs({ payload }: { payload: ReferenceSelectionPayload }) {
  const { ai } = useApp();
  return (
    <div className="thumbs">
      {payload.images.slice(0, 4).map((i) => <img key={i.image_url} src={ai.imageProxyUrl(i.image_url)} alt={i.caption ?? ''} loading="lazy" />)}
      {payload.images.length > 4 && <span className="small">+{payload.images.length - 4}</span>}
    </div>
  );
}

export function SourceList({ sources, compact }: { sources: SourceRef[]; compact?: boolean }) {
  if (!sources.length) return compact ? null : <p className="small muted">Ingen kilder oppgitt.</p>;
  return (
    <ul className={`sources ${compact ? 'compact' : ''}`}>
      {sources.slice(0, compact ? 2 : 20).map((s) => (
        <li key={s.url}>
          <a href={s.url} target="_blank" rel="noreferrer">{s.title}</a>
          {!compact && <span className="small muted"> · {shortUrl(s.url)}{s.opened ? '' : ' · bare sett i søkeresultat'}</span>}
        </li>
      ))}
      {compact && sources.length > 2 && <li className="small">+{sources.length - 2} kilder</li>}
    </ul>
  );
}

export function ChangeList({ payload }: { payload: CatalogChangePayload }) {
  const lines = useView((t) => describeOps(t, payload.operations), [payload]);
  return (
    <ul className="change-list">
      {lines.map((l, i) => <li key={i}>{l}</li>)}
      {payload.note && <li className="muted">{payload.note}</li>}
    </ul>
  );
}

/** What the agent changed directly in one turn, with undo (open zone). */
export function ChangeSetCard({ c, onUndo }: { c: AgentChangeSet; onUndo: () => void }) {
  return (
    <div className={`changeset ${c.undone_at ? 'undone' : ''}`}>
      <div className="changeset-head">
        <span className="msg-who">{c.undone_at ? 'Angret' : 'Agenten endret'}</span>
        {!c.undone_at && <button type="button" className="agent-link small" onClick={onUndo}>Angre</button>}
      </div>
      <ul>{c.summary.map((l, i) => <li key={i}>{l}</li>)}</ul>
    </div>
  );
}
