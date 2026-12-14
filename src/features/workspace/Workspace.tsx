/**
 * The figure page (R-9, beslutning 13. desember 2026, skisse 4c): one page per miniature, in the
 * style of the game page. On top the pictures and the figure: name, pieces, «Maleklar», «Til
 * malepulten» and the paints of the plan as blobs. Below, the plan as part cards, the palette, and
 * finding more pictures with the sources for the game. The tabs Bilder, Maleplan and Palett are gone;
 * their addresses lead to their part of the page.
 * Right: the agent column, the same as in the project (O-17), when the agent layer is on.
 */
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useCommand, useView } from '../../app/context';
import { useRuns } from '../../agent/runs';
import { knownSources } from '../../domain/agent-context';
import type { Id, Tables } from '../../domain/types';
import { STATION_LABEL, attachedExpansions, isPlanReady, linkedSources, liveSubjects, piecesOf, stationOf, subjectReferences, suggestedSources } from '../../domain/views';
import { figurePaints } from '../../domain/shelves';
import { PieceRow } from '../../ui/Pieces';
import type { ChosenPart } from './PartCards';
import { Button, ErrorNote, FileImage, useFileUrl } from '../../ui/components';
import { AgentPanel, AgentPanelProvider, useAgentPanel } from '../../agent/ui/AgentPanel';
import { useAgentLayer } from '../../agent/ui/agentLayer';
import { useImageDrop } from '../../app/dragImages';
import { ImagesTab, TagButton, tagState } from './ImagesTab';
import { reviewQueue } from '../../domain/review';
import type { ReviewItem } from '../../domain/review';
import { tagPage } from '../../agent/start';
import { useApp } from '../../app/context';
import { PaletteTab } from './PaletteTab';
import { PlanTab } from './PlanTab';
import { closeMenu } from './PlanDoc';
import { SeenColours } from './SeenColours';
import './plan.css';
import './workspace.css';
import './figure.css';

export type Tab = 'bilder' | 'maleplan' | 'palett';

function view(t: Tables, project_id: Id, subject_id: Id) {
  const s = t.miniature_subject[subject_id];
  const project = t.project[project_id];
  if (!s || !project || s.project_id !== project_id) return null;
  const game = t.game[project.game_id]?.primary_name ?? '';
  const siblings = liveSubjects(t, project_id);
  const i = siblings.findIndex((x) => x.id === s.id);
  const refs = subjectReferences(t, s).map((r) => ({ ...r, cover: r.asset.id === s.official_asset_id }));
  return {
    s, game,
    expansion: attachedExpansions(t, project_id).find((e) => e.id === s.expansion_id)?.name ?? 'Grunnspill',
    prev: i > 0 ? siblings[i - 1] : undefined,
    next: i >= 0 && i < siblings.length - 1 ? siblings[i + 1] : undefined,
    position: `${i + 1} av ${siblings.length}`,
    refs,
    sources: knownSources(t, project_id),
    // Pages the user tagged as showing this miniature («Viser figuren»); shown first, and the agent opens them first.
    tagged: new Set(linkedSources(t, s.id, 'evidence').map((x) => x.url!)),
    likely: new Set(suggestedSources(t, s.id).map((x) => x.url!)),
    queue: reviewQueue(t, project_id),
    order: siblings.map((x) => x.id),
    station: stationOf(t, s),
    pieces: piecesOf(t, s),
    paints: figurePaints(t, s),
  };
}

/** Tagged first, then the survey's suggestions, then the rest. */
const TAG_ORDER = { on: 0, likely: 1, off: 2 } as const;
const ROLE_LABEL = { official: 'Offisiell', painted: 'Malt', guide: 'Guide', other: '' } as const;

export function Workspace() {
  return <AgentPanelProvider><WorkspacePage /></AgentPanelProvider>;
}

const SECTION: Record<Tab, string> = { bilder: 'bilder', maleplan: 'planen', palett: 'paletten' };

function WorkspacePage() {
  const { projectId = '', subjectId = '', tab: tabParam } = useParams();
  const { open: agentOpen } = useAgentPanel();
  const agentLayer = useAgentLayer();
  const tab: Tab | null = tabParam === 'maleplan' || tabParam === 'palett' || tabParam === 'bilder' ? tabParam : null;
  const data = useView((t) => view(t, projectId, subjectId), [projectId, subjectId]);
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const reviewing = params.has('gjennomgang');
  const app = useApp();
  const { run, error, clearError } = useCommand();
  // O-17: a found picture dragged from «Venter på deg» onto the page goes on this miniature.
  const drop = useImageDrop(app, projectId, () => data?.s.name ?? 'miniatyren');
  const imagesRun = useRuns((r) => r.get(subjectId, 'images'));
  const planRun = useRuns((r) => r.get(subjectId, 'plan'));
  // Pictures the plan is built on. Until the user ticks anything (null), it follows the
  // pictures: the illustration and up to three more, also when new pictures are saved.
  const [chosenRefs, setChosenRefs] = useState<Set<Id> | null>(null);
  const [viewing, setViewing] = useState<Id | null>(null);
  const [part, setPart] = useState<ChosenPart | null>(null);
  // Why maleklar went off, after «+ del» on a plan that was maleklar.
  const [readyNote, setReadyNote] = useState<string | null>(null);
  const [zoom, setZoom] = useState(false);
  const [browseUrl, setBrowseUrl] = useState<string | null>(null);

  useEffect(() => { setChosenRefs(null); setViewing(null); setBrowseUrl(null); setPart(null); setReadyNote(null); }, [subjectId]);
  // The old tab addresses (…/bilder, …/maleplan, …/palett) lead to their part of the page.
  useEffect(() => {
    if (!tab || reviewing) { window.scrollTo(0, 0); return; }
    const id = window.setTimeout(() => document.getElementById(SECTION[tab])?.scrollIntoView({ block: 'start' }), 50);
    return () => window.clearTimeout(id);
  }, [tab, subjectId, reviewing]);
  const planRefs = useMemo(() => chosenRefs
    ?? new Set([...(data?.refs ?? [])].sort((a, b) => Number(b.cover) - Number(a.cover)).slice(0, 4).map((r) => r.asset.id)), [chosenRefs, data]);
  const setPlanRefs = (fn: (cur: Set<Id>) => Set<Id>) => setChosenRefs(fn(planRefs));

  const current = useMemo(() => data?.refs.find((r) => r.asset.id === viewing) ?? data?.refs.find((r) => r.cover) ?? data?.refs[0], [data, viewing]);
  const coverUrl = useFileUrl(data?.refs.find((r) => r.cover)?.file_id ?? data?.refs[0]?.file_id ?? null);

  if (!data) {
    return <main className="page"><h1>Fant ikke miniatyren</h1><Link to={`/p/${projectId}/spill`}>Til spillet</Link></main>;
  }
  const { s } = data;
  const base = `/p/${projectId}/m`;
  // In a walkthrough the walkthrough follows along, also with the header's previous and next.
  const to = (id: Id) => `${base}/${id}${reviewing ? '/bilder?gjennomgang=1' : ''}`;
  const review = reviewing ? reviewPosition(data.queue, data.order, s.id) : null;
  // A chosen part with a picture shows its picture; otherwise the picture you chose.
  const big = part?.image ? { file_id: part.image.file_id, label: `${part.name}: ${part.image.label}` } : current ? { file_id: current.file_id, label: current.label } : null;
  const ready = isPlanReady(s);
  const done = Math.min(s.finished_count, s.physical_count);
  const lit = (name: string) => !part || part.paints.has(name);

  const images = (
    <section id="bilder" className="fp-section" aria-label="Finn flere bilder">
      <h2 className="fp-h2">{reviewing ? 'Bildeforslag' : 'Finn flere bilder'}</h2>
      <ImagesTab subject={s} game={data.game} run={imagesRun} browseUrl={browseUrl} setBrowseUrl={setBrowseUrl} referenceFileId={data.refs.find((r) => r.cover)?.file_id ?? data.refs[0]?.file_id ?? null} hasRefs={data.refs.length > 0}
        review={review ? { next: review.next ? () => navigate(`${base}/${review.next!.subject_id}/bilder?gjennomgang=1`) : () => navigate(`/p/${projectId}/miniatyrer`), nextName: review.next?.name ?? null } : null} />
      {data.sources.length > 0 && (
        <section className="ws-sources" aria-label="Kilder for spillet">
          <h3 className="eyebrow">Kilder for spillet ({data.sources.length})</h3>
          <ul>
            {[...data.sources].sort((a, b) => TAG_ORDER[tagState(data, a.source.url!)] - TAG_ORDER[tagState(data, b.source.url!)]).map((k) => (
              <li key={k.source.id} className={`${browseUrl === k.source.url ? 'on' : ''} ${data.tagged.has(k.source.url!) ? 'tagged' : data.likely.has(k.source.url!) ? 'likely' : ''}`}>
                <button type="button" onClick={() => { setBrowseUrl(k.source.url); document.getElementById('bilder')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}
                  title={[k.source.creator, k.source.language && languageName(k.source.language), k.status === 'kept' ? `lagret, ${k.asset_count} bilder` : 'funnet av agenten', k.summary].filter(Boolean).join(' · ')}>
                  <span className="ws-src-head">
                    <strong>{k.source.title}</strong>
                    {k.source.role && k.source.role !== 'other' && <span className="ws-src-role">{ROLE_LABEL[k.source.role]}</span>}
                  </span>
                </button>
                <span className="ws-src-actions">
                  <TagButton state={tagState(data, k.source.url!)} onToggle={(on) => run(() => tagPage(app, s.id, { url: k.source.url!, title: k.source.title }, on))} />
                  <a className="small" href={k.source.url!} target="_blank" rel="noreferrer" aria-label="Åpne siden">↗</a>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </section>
  );

  return (
    <div className="fp">
      <div className={`fp-layout ${!agentLayer ? 'no-agent' : agentOpen ? 'agent-open' : 'agent-closed'} ${drop.over === s.id ? 'drop-over' : ''}`} {...drop.dropOn(s.id)}>
        <div className="fp-page">
          <div className="fp-hero">
            {coverUrl && <div className="fp-hero-blur" aria-hidden style={{ backgroundImage: `url(${JSON.stringify(coverUrl)})` }} />}
            <div className="fp-hero-fade" aria-hidden />
            <header className="fp-head">
              <nav className="fp-crumbs" aria-label="Du er her">
                <Link to={`/p/${projectId}/spill?figur=${s.id}`}>← {data.game}</Link>
                {s.category_label && <><span aria-hidden>/</span><Link to={`/p/${projectId}/spill?kategori=${encodeURIComponent(s.category_label)}`}>{s.category_label}</Link></>}
              </nav>
              <div className="fp-nav">
                <Button variant="ghost" disabled={!data.prev} onClick={() => data.prev && navigate(to(data.prev.id))} aria-label="Forrige miniatyr">‹ {data.prev?.name ?? ''}</Button>
                <span className="small muted">{data.position}</span>
                <Button variant="ghost" disabled={!data.next} onClick={() => data.next && navigate(to(data.next.id))} aria-label="Neste miniatyr">{data.next?.name ?? ''} ›</Button>
              </div>
            </header>
            <ErrorNote error={error} onClose={clearError} />
            {review && (
              <ReviewBar review={review} name={s.name}
                onGo={(id) => navigate(`${base}/${id}/bilder?gjennomgang=1`)}
                onEnd={() => navigate(`${base}/${s.id}`)}
                onList={() => navigate(`/p/${projectId}/miniatyrer`)} />
            )}
            <ErrorNote error={drop.error} onClose={drop.clearError} />
            {drop.note && (
              <p className="drop-note" role="status">
                {drop.note.text}. <button type="button" className="link" onClick={() => { const u = drop.note!.undo; drop.clearNote(); void run(u); }}>Angre</button>
                <button type="button" className="link small" onClick={drop.clearNote} aria-label="Lukk">×</button>
              </p>
            )}

            <section className="fp-top">
              <div className="fp-gallery">
                <div className="fp-big">
                  {big
                    ? <button type="button" className="fp-big-btn" onClick={() => setZoom(true)} aria-label={`Forstørr ${big.label}`}><FileImage fileId={big.file_id} alt={big.label} className="fp-blend" /></button>
                    : (
                      <label className="fp-drop">
                        <span className="fp-drop-title">Hvordan skal {s.name} se ut?</span>
                        <span className="small muted">Velg et bilde, slipp det her, eller lim det inn</span>
                        <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => {
                          const files = [...(e.target.files ?? [])]; e.target.value = '';
                          if (files.length) void run((c) => c.addSubjectImages(s.id, files.map((f) => ({ blob: f, title: f.name }))));
                        }} />
                      </label>
                    )}
                </div>
                {(data.refs.length > 0) && (
                  <div className="fp-thumbs" role="group" aria-label="Bildene">
                    {data.refs.map((r) => {
                      const on = !part?.image && current?.asset.id === r.asset.id;
                      const inPlan = planRefs.has(r.asset.id);
                      return (
                        <div key={r.asset.id} className={`fp-thumb ${on ? 'on' : ''}`}>
                          <button type="button" className="lift" onClick={() => { setViewing(r.asset.id); setPart(null); }} aria-pressed={on} aria-label={`Vis ${r.label}`} title={r.label}>
                            <FileImage fileId={r.file_id} alt="" className="fp-thumb-img" />
                            {r.cover && <span className="ws-star" title="Bildet på spillsiden" aria-label="Bildet på spillsiden">★</span>}
                          </button>
                          {agentLayer && (
                            <button type="button" className={`ws-inplan ${inPlan ? 'on' : ''}`} aria-pressed={inPlan}
                              title={inPlan ? 'Agenten ser på dette bildet når den lager maleplanen' : 'Ta med når agenten lager maleplanen (høyst 4)'}
                              aria-label={`${r.label}: med når agenten lager maleplanen`}
                              onClick={() => setPlanRefs((cur) => {
                                const n = new Set(cur);
                                if (!inPlan) { if (n.size < 4) n.add(r.asset.id); } else n.delete(r.asset.id);
                                return n;
                              })}>✓</button>
                          )}
                        </div>
                      );
                    })}
                    <label className="fp-thumb-add lift">
                      <span aria-hidden>+</span>Bilde
                      <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => {
                        const files = [...(e.target.files ?? [])]; e.target.value = '';
                        if (files.length) void run((c) => c.addSubjectImages(s.id, files.map((f) => ({ blob: f, title: f.name }))));
                      }} />
                    </label>
                  </div>
                )}
                {current && !part?.image && (
                  <div className="fp-big-meta">
                    <span className="small muted" title={[current.label, current.source.title, current.source.creator].filter(Boolean).join(' · ')}>{current.source.creator ?? current.source.title ?? current.label}</span>
                    <details className="pd-more">
                      <summary aria-label="Valg for bildet">⋯</summary>
                      <div className="pd-menu">
                        {!current.cover && <button type="button" onClick={(e) => { closeMenu(e); run((c) => c.setSubjectCover(s.id, current.asset.id)); }}>Bruk på spillsiden</button>}
                        {current.source.url && <button type="button" onClick={(e) => { closeMenu(e); window.open(current.source.url!, '_blank', 'noreferrer'); }}>Åpne kilden ↗</button>}
                        <button type="button" className="danger" onClick={(e) => { closeMenu(e); run((c) => c.detachSubjectImage(s.id, current.asset.id)); }}>Fjern bildet</button>
                      </div>
                    </details>
                  </div>
                )}
                {part?.image && <p className="fp-big-meta small muted">{part.name} · <button type="button" className="link small" onClick={() => setPart(null)}>Vis hele figuren</button></p>}
              </div>

              <div className="fp-info">
                <p className="fp-where">{[s.category_label, data.expansion].filter(Boolean).join(' · ')}</p>
                <h1 className="fp-name">{s.name}</h1>
                <div className="fp-state">
                  <span>{s.physical_count > 1 ? `Gruppe · ${s.physical_count} figurer` : 'Enkeltfigur'}</span>
                  <PieceRow pieces={data.pieces} />
                  <span>{s.physical_count > 1 ? `${done} av ${s.physical_count} malt` : STATION_LABEL[data.station]}</span>
                </div>
                <div className="fp-actions">
                  <button type="button" className="fp-switch" role="switch" aria-checked={ready} disabled={!s.current_plan_version_id}
                    title={s.current_plan_version_id ? 'Du er trygg på at du kan følge planen uten nye vurderinger. Det kreves ikke at alt er fylt ut.' : 'Lag en maleplan først'}
                    onClick={() => { setReadyNote(null); void run((c) => c.setPlanReady(s.id, !ready)); }}>
                    <span className="fp-switch-track" aria-hidden><span className="fp-switch-knob" /></span>Maleklar
                  </button>
                  {s.current_plan_version_id
                    ? <button type="button" className="fp-btn" onClick={() => navigate(`/male/${s.id}`)}>Til malepulten</button>
                    : <button type="button" className="fp-btn" onClick={() => document.getElementById('planen')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>Lag maleplan</button>}
                </div>
                {readyNote && <p className="fp-note" role="status">{readyNote}</p>}
                {data.paints.length > 0 ? (
                  <div>
                    <p className="eyebrow fp-pal-label">{part ? `Malingene i ${part.name}` : s.current_plan_version_id ? 'Malingene i planen' : 'Paletten'}</p>
                    <ul className="fp-pal">
                      {data.paints.map((p) => (
                        <li key={p.id} className={lit(p.name) ? '' : 'dim'}>
                          <span className="fp-blob" style={{ background: p.swatch_hex ?? undefined }} aria-hidden /><span className="small">{p.name}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : <p className="muted">Ingen malinger ennå. Lag en maleplan under, så står malingene her.</p>}
                <SeenColours subject={s} fileIds={data.refs.flatMap((r) => (r.file_id ? [r.file_id] : []))} onNote={setReadyNote} />
              </div>
            </section>
          </div>

          <main className="fp-main">
            {reviewing && images}
            <section id="planen" className="fp-section" aria-label="Planen">
              <h2 className="fp-h2">Planen{planRun?.status === 'running' && <span className="ws-dot" aria-label="agenten jobber" />}</h2>
              <PlanTab subject={s} game={data.game} run={planRun} planFileIds={data.refs.filter((r) => planRefs.has(r.asset.id)).map((r) => r.file_id)}
                part={part?.key ?? null} onPart={setPart} />
            </section>
            <section id="paletten" className="fp-section" aria-label="Paletten">
              <PaletteTab subject={s} />
            </section>
            {!reviewing && images}
          </main>
        </div>

        {agentLayer && <AgentPanel projectId={projectId} subjectId={s.id} />}
      </div>

      {zoom && big && (
        <div className="pm-zoom" role="dialog" aria-label="Forstørret bilde" onClick={() => setZoom(false)}>
          <FileImage fileId={big.file_id} alt={big.label} className="pm-zoom-img" />
          <button type="button" className="pm-zoom-close">Lukk</button>
        </div>
      )}
    </div>
  );
}

interface ReviewPos {
  /** This miniature's place in the walkthrough (1-based), or null when nothing waits here any more. */
  index: number | null;
  total: number;
  current: ReviewItem | null;
  prev: ReviewItem | null;
  next: ReviewItem | null;
}

/** Where this miniature is in the walkthrough. A miniature that is done stays in place, so «Neste» goes on from here. */
function reviewPosition(queue: ReviewItem[], order: Id[], id: Id): ReviewPos {
  const at = (sid: Id) => order.indexOf(sid);
  const here = at(id);
  const i = queue.findIndex((q) => q.subject_id === id);
  return {
    index: i >= 0 ? i + 1 : null, total: queue.length, current: i >= 0 ? queue[i]! : null,
    prev: [...queue].reverse().find((q) => at(q.subject_id) < here) ?? null,
    next: queue.find((q) => at(q.subject_id) > here) ?? queue.find((q) => q.subject_id !== id && at(q.subject_id) < here) ?? null,
  };
}

/** «Gjennomgang»: what waits here, and the way on to the next miniature with something waiting. */
function ReviewBar({ review: r, name, onGo, onEnd, onList }: { review: ReviewPos; name: string; onGo: (id: Id) => void; onEnd: () => void; onList: () => void }) {
  const waiting = r.current ? [
    r.current.images ? `${r.current.images} bildeforslag` : '',
    r.current.identity ? 'figuren venter på «Riktig figur»' : '',
    r.current.likely ? `${r.current.likely} ${r.current.likely === 1 ? 'side' : 'sider'} «Trolig figuren»` : '',
  ].filter(Boolean).join(' · ') : '';
  return (
    <div className={`ws-review ${r.current ? '' : 'done'}`} role="region" aria-label="Gjennomgang">
      <span className="ws-review-pos">
        <strong>Gjennomgang</strong>
        {r.index ? ` ${r.index} av ${r.total}` : r.total ? ` · ${r.total} igjen` : ''}
      </span>
      <span className="ws-review-what">
        {r.current ? waiting : r.total ? `Ferdig med ${name}.` : 'Alt er gjennomgått.'}
      </span>
      <span className="ws-review-actions">
        {r.prev && <Button variant="ghost" onClick={() => onGo(r.prev!.subject_id)}>‹ {r.prev.name}</Button>}
        {r.next
          ? <Button variant={r.current ? undefined : 'primary'} onClick={() => onGo(r.next!.subject_id)}>{r.current ? 'Hopp over' : 'Neste'}: {r.next.name} ›</Button>
          : !r.current && <Button variant="primary" onClick={onList}>Til miniatyrlisten</Button>}
        <button type="button" className="link small" onClick={onEnd}>Avslutt</button>
      </span>
    </div>
  );
}

export function languageName(code: string): string {
  try {
    return new Intl.DisplayNames(['nb'], { type: 'language' }).of(code.split('-')[0]!) ?? code;
  } catch {
    return code;
  }
}
