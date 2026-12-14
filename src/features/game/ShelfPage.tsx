/**
 * The game page (R-9, beslutning 13. desember 2026, skisse 4b): the game on top, the categories as
 * entries, the chosen figure large, and the figures of the category on shelves. Adding one or many
 * miniatures, a new category and moving a figure happen here.
 */
import { useState } from 'react';
import type { DragEvent, FormEvent, ReactNode } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useCommand, useView } from '../../app/context';
import { NO_CATEGORY, gameShelves, parseFigureList } from '../../domain/shelves';
import type { Shelf, ShelfFigure } from '../../domain/shelves';
import { STATION_LABEL, attachedExpansions, isPlanReady, projectSummary } from '../../domain/views';
import type { MiniatureSubject, PaintProduct } from '../../domain/types';
import { ErrorNote, FileImage, ImagePicker, useFileUrl } from '../../ui/components';
import { PieceRow } from '../../ui/Pieces';
import { SubjectDialog } from '../miniatures/SubjectDialog';
import './shelf.css';

/** The value of ?kategori= for the figures without a category. */
const NONE = '-';
const keyOf = (label: string | null) => label ?? NONE;

export function ShelfPage() {
  const { projectId = '' } = useParams();
  const data = useView((t) => {
    const summary = projectSummary(t, projectId);
    return summary ? { summary, shelves: gameShelves(t, projectId), expansions: attachedExpansions(t, projectId) } : undefined;
  }, [projectId]);
  const { run, error, clearError } = useCommand();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  // A new category has no figures yet, so it lives here until the first one is put on its shelf.
  const [newCategory, setNewCategory] = useState<string | null>(null);
  // null: the form is open by itself on an empty shelf; 'closed': the user closed it.
  const [addState, setAdding] = useState<'one' | 'many' | 'closed' | null>(null);
  const [editing, setEditing] = useState<MiniatureSubject | null>(null);
  if (!data) return null;
  const { summary, expansions } = data;
  const { game } = summary;

  const shelves: Shelf[] = [...data.shelves];
  if (newCategory && !shelves.some((s) => s.label === newCategory)) {
    shelves.push({ label: newCategory, name: newCategory, figures: [], file_id: null, paints: [] });
  }
  if (!shelves.length) shelves.push({ label: null, name: 'Miniatyrene', figures: [], file_id: null, paints: [] });

  const figParam = params.get('figur');
  const catParam = params.get('kategori');
  const figShelf = figParam ? shelves.find((s) => s.figures.some((f) => f.subject.id === figParam)) : undefined;
  // With nothing chosen, open on the first category and figure that have a picture: a better first look.
  const shelf = shelves.find((s) => keyOf(s.label) === catParam) ?? figShelf ?? shelves.find((s) => s.file_id) ?? shelves[0]!;
  const selected = shelf.figures.find((f) => f.subject.id === figParam) ?? shelf.figures.find((f) => f.file_id) ?? shelf.figures[0] ?? null;
  const adding = addState === 'closed' ? null : addState ?? (shelf.figures.length ? null : 'many');

  const pick = (label: string | null, figure?: string | null) => {
    const next = new URLSearchParams(params);
    next.set('kategori', keyOf(label));
    if (figure) next.set('figur', figure); else next.delete('figur');
    setParams(next, { replace: true });
  };
  const pickCategory = (s: Shelf) => {
    if (s.label !== newCategory) setNewCategory(null);
    setAdding(null);
    pick(s.label, s.figures[0]?.subject.id ?? null);
  };

  const categories = shelves.filter((s) => s.label !== null).map((s) => s.label!);
  const entryCount = data.shelves.reduce((n, s) => n + s.figures.length, 0);
  const named = data.shelves.filter((s) => s.label !== null).length;

  const addFigures = async (list: { name: string; count: number }[]) => {
    let first: string | undefined;
    for (const x of list) {
      const id = await run((c) => c.createSubject(projectId, {
        name: x.name, grouping: x.count > 1 ? 'group' : 'single', physical_count: x.count, category_label: shelf.label,
      }));
      if (!id) return;
      first ??= id;
    }
    if (shelf.label === newCategory) setNewCategory(null);
    setAdding('closed');
    if (first) pick(shelf.label, first);
  };

  return (
    <main className="sp">
      <GameHero coverId={game.cover_file_id} name={game.primary_name}
        meta={[game.publishers.join(', '), entryCount ? `${entryCount} ${entryCount === 1 ? 'miniatyr' : 'miniatyrer og grupper'}${named ? ` i ${named} ${named === 1 ? 'kategori' : 'kategorier'}` : ''}` : 'Ingen miniatyrer ennå'].filter(Boolean).join(' · ')}
        pieces={summary.pieces}
        onCover={(f) => run((c) => c.setGameCover(game.id, f, f.name))} />

      <div className="sp-body">
        <ErrorNote error={error} onClose={clearError} />

        <div className="sp-cats" role="group" aria-label="Kategoriene">
          {shelves.map((s) => (
            <CategoryEntry key={keyOf(s.label)} shelf={s} on={s === shelf} onPick={() => pickCategory(s)} />
          ))}
          <NewCategory taken={categories} onCreate={(name) => { setNewCategory(name); setAdding('many'); pick(name, null); }} />
        </div>

        {selected && (
        <section className="sp-spot" aria-live="polite" aria-label={selected.subject.name}>
          <Spotlight key={selected.subject.id} f={selected} categories={categories} expansion={expansions.find((e) => e.id === selected.subject.expansion_id)?.name ?? 'Grunnspill'}
                onImage={(file) => run((c) => c.setSubjectImage(selected.subject.id, file, file.name))}
                onMove={(label) => run(async (c) => { await c.updateSubject(selected.subject.id, { category_label: label }); pick(label, selected.subject.id); })}
                onEdit={() => setEditing(selected.subject)}
                onOpen={() => navigate(`/p/${projectId}/m/${selected.subject.id}`)}
                onPlan={() => navigate(isPlanReady(selected.subject) ? `/male/${selected.subject.id}` : `/p/${projectId}/m/${selected.subject.id}/maleplan`)} />
        </section>
        )}

        <section className="sp-shelf" aria-labelledby="sp-shelf-name">
          <div className="sp-shelf-head">
            <h2 id="sp-shelf-name">{shelf.name}</h2>
            <span className="small muted">{shelf.figures.length ? `${shelf.figures.length} ${shelf.figures.length === 1 ? 'miniatyr eller gruppe' : 'miniatyrer og grupper'}` : 'Tom ennå. Legg på den første.'}</span>
          </div>
          <div className="sp-plinths">
            {shelf.figures.map((f) => (
              <ShelfSpot key={f.subject.id} f={f} on={f === selected} onPick={() => pick(shelf.label, f.subject.id)} />
            ))}
            {!adding && (
              <div className="sp-plinth">
                <button type="button" className="sp-add lift" onClick={() => setAdding('one')}>
                  <span aria-hidden>+</span>Ny miniatyr
                </button>
                <span className="sp-board" aria-hidden />
              </div>
            )}
          </div>
          {adding && <AddForm many={adding === 'many'} shelfName={shelf.name} onToggle={() => setAdding(adding === 'many' ? 'one' : 'many')}
            onCancel={() => setAdding('closed')} onAdd={addFigures} />}
        </section>

        <p className="sp-foot small muted">
          <Link to="../om-spillet">Om spillet</Link> · <Link to="../miniatyrer">Alle miniatyrene som liste</Link>
        </p>
      </div>

      {editing && (
        <SubjectDialog
          subject={editing}
          expansions={expansions}
          onClose={() => setEditing(null)}
          onSave={async (patch, image) => {
            await run((c) => c.updateSubject(editing.id, patch));
            if (image) await run((c) => c.setSubjectImage(editing.id, image, image.name));
            setEditing(null);
          }}
          onDelete={async () => {
            await run((c) => c.deleteSubject(editing.id));
            setEditing(null);
            pick(shelf.label, null);
          }}
        />
      )}
    </main>
  );
}

function GameHero({ coverId, name, meta, pieces, onCover }: {
  coverId: string | null; name: string; meta: string; pieces: ShelfFigure['pieces']; onCover: (f: File) => void;
}) {
  const url = useFileUrl(coverId);
  return (
    <header className="sp-hero">
      {url && <div className="sp-hero-blur" aria-hidden style={{ backgroundImage: `url(${JSON.stringify(url)})` }} />}
      <div className="sp-hero-fade" aria-hidden />
      <div className="sp-hero-row">
        {coverId
          ? <FileImage fileId={coverId} alt={`Boksen til ${name}`} className="sp-box" />
          : (
            <label className="sp-box sp-box-empty">
              <span>+ Bilde av spillet</span>
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) onCover(f); e.target.value = ''; }} />
            </label>
          )}
        <div className="sp-title">
          <p className="sp-meta">{meta}</p>
          <h1>{name}</h1>
          {pieces.length > 0 && <PieceRow pieces={pieces} className="sp-pieces" />}
        </div>
      </div>
    </header>
  );
}

function Dots({ paints, max = 5, size = 13 }: { paints: PaintProduct[]; max?: number; size?: number }) {
  const shown = paints.filter((p) => p.swatch_hex).slice(0, max);
  if (!shown.length) return <span className="sp-dots" aria-hidden />;
  return (
    <span className="sp-dots" role="img" aria-label={`Farger: ${shown.map((p) => p.name).join(', ')}`}>
      {shown.map((p) => <span key={p.id} className="sp-dot" style={{ background: p.swatch_hex!, width: size, height: size }} />)}
    </span>
  );
}

function CategoryEntry({ shelf, on, onPick }: { shelf: Shelf; on: boolean; onPick: () => void }) {
  const withImg = shelf.figures.filter((f) => f.file_id).length;
  const n = shelf.figures.length;
  return (
    <button type="button" className={`sp-cat lift ${on ? 'on' : ''}`} aria-pressed={on} onClick={onPick}>
      <FileImage fileId={shelf.file_id} alt="" className="sp-cat-img" />
      <span className="sp-cat-text">
        <span className="sp-cat-name">{shelf.name}</span>
        <span className="small muted">{n === 0 ? 'Tom ennå' : `${n} ${n === 1 ? 'miniatyr' : 'miniatyrer'}${withImg ? ` · ${withImg} med bilde` : ''}`}</span>
        <Dots paints={shelf.paints} max={6} size={12} />
      </span>
    </button>
  );
}

function NewCategory({ taken, onCreate }: { taken: string[]; onCreate: (name: string) => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [note, setNote] = useState<string | null>(null);
  if (!open) return <button type="button" className="sp-cat-new" onClick={() => { setOpen(true); setName(''); setNote(null); }}>+ Ny kategori</button>;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const v = name.trim();
    if (!v) return;
    if (taken.some((x) => x.toLocaleLowerCase('nb') === v.toLocaleLowerCase('nb'))) { setNote(`«${v}» finnes allerede.`); return; }
    setOpen(false);
    onCreate(v);
  };
  return (
    <form className="sp-cat-form" onSubmit={submit}>
      <label htmlFor="sp-new-cat" className="sr-only">Navn på kategorien</label>
      <input id="sp-new-cat" autoFocus value={name} onChange={(e) => { setName(e.target.value); setNote(null); }} placeholder="For eksempel Helter"
        onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); }} />
      <button type="submit" className="sp-btn">Lag</button>
      {note && <span className="small sp-note" role="status">{note}</span>}
    </form>
  );
}

const SILHOUETTE = (
  <svg viewBox="0 0 140 215" aria-hidden>
    <path d="M70 14c-17 0-28 14-28 30 0 9 3 16 8 21-17 9-28 28-32 58l-6 33h116l-6-33c-4-30-15-49-32-58 5-5 8-12 8-21 0-16-11-30-28-30z" fill="#dcd9d2" />
    <ellipse cx="70" cy="172" rx="62" ry="14" fill="#d3d0c8" />
    <rect x="8" y="172" width="124" height="34" fill="#d3d0c8" />
    <ellipse cx="70" cy="206" rx="62" ry="9" fill="#c9c6be" />
  </svg>
);

function ShelfSpot({ f, on, onPick }: { f: ShelfFigure; on: boolean; onPick: () => void }) {
  const s = f.subject;
  return (
    <button type="button" className={`sp-plinth sp-fig ${on ? 'on' : ''}`} aria-pressed={on} onClick={onPick}>
      <span className="sp-fig-img lift">
        {f.file_id ? <FileImage fileId={f.file_id} alt="" className="sp-blend" /> : <span className="sp-sil">{SILHOUETTE}</span>}
      </span>
      <span className="sp-board" aria-hidden />
      <Dots paints={f.paints} />
      <span className="sp-fig-name">{s.name}</span>
      <span className="small muted sp-fig-meta">{s.physical_count > 1 ? `× ${s.physical_count}` : ''}</span>
    </button>
  );
}

function Spotlight({ f, categories, expansion, onImage, onMove, onEdit, onOpen, onPlan }: {
  f: ShelfFigure; categories: string[]; expansion: string;
  onImage: (file: File) => void; onMove: (label: string | null) => void; onEdit: () => void; onOpen: () => void; onPlan: () => void;
}) {
  const s = f.subject;
  const [over, setOver] = useState(false);
  const drop = {
    onDragOver: (e: DragEvent) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setOver(true); } },
    onDragLeave: () => setOver(false),
    onDrop: (e: DragEvent) => {
      const file = [...e.dataTransfer.files].find((x) => x.type.startsWith('image/'));
      setOver(false);
      if (file) { e.preventDefault(); onImage(file); }
    },
  };
  const plan = isPlanReady(s) ? 'Til malepulten' : s.current_plan_version_id ? 'Fortsett planen' : 'Lag maleplan';
  const label = s.current_plan_version_id ? 'Malingene i planen' : 'Paletten';
  return (
    <>
      <div className={`sp-spot-img ${over ? 'over' : ''}`} {...drop}>
        {f.file_id
          ? <button type="button" className="sp-spot-open" onClick={onOpen} aria-label={`Åpne ${s.name}`}><FileImage fileId={f.file_id} alt={s.name} className="sp-blend" /></button>
          : (
            <label className="sp-drop">
              <span className="sp-sil sp-sil-big">{SILHOUETTE}</span>
              <span className="sp-drop-title">Hvordan skal {s.name} se ut?</span>
              <span className="small muted">Velg et bilde, eller slipp det her</span>
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => { const file = e.target.files?.[0]; if (file) onImage(file); e.target.value = ''; }} />
            </label>
          )}
      </div>
      <div className="sp-spot-info">
        <div className="sp-spot-where small">
          <label htmlFor="sp-move">Kategori</label>
          <select id="sp-move" value={s.category_label ?? NONE} onChange={(e) => onMove(e.target.value === NONE ? null : e.target.value)}>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            <option value={NONE}>{NO_CATEGORY}</option>
          </select>
          <span className="muted">· {expansion}</span>
        </div>
        <h2 className="sp-spot-name">{s.name}</h2>
        <div className="sp-spot-state">
          <span className="muted">{s.physical_count > 1 ? `Gruppe · ${s.physical_count} figurer` : 'Enkeltfigur'}</span>
          <span className={`sp-pill sp-pill-${f.station}`}>{STATION_LABEL[f.station]}</span>
          <PieceRow pieces={f.pieces} />
        </div>
        {f.paints.length > 0 ? (
          <div>
            <p className="eyebrow sp-pal-label">{label}</p>
            <ul className="sp-pal">
              {f.paints.slice(0, 10).map((p) => (
                <li key={p.id}><span className="sp-blob" style={{ background: p.swatch_hex ?? undefined }} aria-hidden /><span className="small">{p.name}</span></li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="sp-pal-empty muted">Ingen farger ennå. Lag en maleplan, så står malingene her.</p>
        )}
        <div className="sp-actions">
          <button type="button" className="sp-btn sp-btn-big" onClick={onPlan}>{plan}</button>
          <button type="button" className="sp-btn-plain" onClick={onOpen}>Åpne figuren</button>
          {f.file_id && <ImagePicker onPick={onImage}>Bytt bilde</ImagePicker>}
          <button type="button" className="sp-btn-plain" onClick={onEdit}>Rediger</button>
        </div>
      </div>
    </>
  );
}

function AddForm({ many, shelfName, onToggle, onCancel, onAdd }: {
  many: boolean; shelfName: string; onToggle: () => void; onCancel: () => void; onAdd: (list: { name: string; count: number }[]) => Promise<void>;
}) {
  const [name, setName] = useState('');
  const [count, setCount] = useState('1');
  const [list, setList] = useState('');
  const [busy, setBusy] = useState(false);
  const items = many ? parseFigureList(list) : name.trim() ? [{ name: name.trim(), count: Math.max(1, Number.parseInt(count, 10) || 1) }] : [];
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!items.length || busy) return;
    setBusy(true);
    try { await onAdd(items); } finally { setBusy(false); }
  };
  return (
    <form className="sp-addform" onSubmit={submit} onKeyDown={(e) => { if (e.key === 'Escape') onCancel(); }}>
      {many ? (
        <Labeled id="sp-list" label="Én per linje. Skriv «× 6» bak en gruppe." grow={3}>
          <textarea id="sp-list" autoFocus rows={5} value={list} onChange={(e) => setList(e.target.value)} placeholder={'Black Knight\nWild Hunt × 6\nQuesting Knight'} />
        </Labeled>
      ) : (
        <>
          <Labeled id="sp-name" label={`Navn i ${shelfName}`} grow={2}>
            <input id="sp-name" autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="For eksempel The Black Knight" />
          </Labeled>
          <Labeled id="sp-count" label="Antall figurer" grow={0}>
            <input id="sp-count" type="number" min={1} inputMode="numeric" value={count} onChange={(e) => setCount(e.target.value)} />
          </Labeled>
        </>
      )}
      <div className="sp-addform-actions">
        <button type="submit" className="sp-btn" disabled={!items.length || busy}>
          {busy ? 'Legger på …' : many && items.length > 1 ? `Legg ${items.length} på hylla` : 'Legg på hylla'}
        </button>
        <button type="button" className="sp-btn-plain" onClick={onToggle}>{many ? 'Bare én' : 'Legg inn mange på én gang'}</button>
        <button type="button" className="sp-btn-plain muted" onClick={onCancel}>Avbryt</button>
      </div>
    </form>
  );
}

function Labeled({ id, label, grow, children }: { id: string; label: string; grow: number; children: ReactNode }) {
  return (
    <div className="sp-field" style={{ flexGrow: grow }}>
      <label htmlFor={id}>{label}</label>
      {children}
    </div>
  );
}
