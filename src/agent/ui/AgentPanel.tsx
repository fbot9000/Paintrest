/**
 * The agent column (spesifikasjon §4, datamodell v3 §12–13, O-17): «Jobber nå», «Venter på deg»
 * and the conversation with the project's agent. Changes inside the project are applied directly
 * and can be undone (brukerbeslutning 10.11.2026).
 */
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { useApp, useView } from '../../app/context';
import { planProductRefs, proposalTitle } from '../../domain/agent';
import { matchProduct } from '../../domain/paints';
import type { PaintPlanPayload } from '../../domain/agent';
import { runs, useRuns } from '../runs';
import type { Id, ResearchProposal, Tables } from '../../domain/types';
import { projectSummary } from '../../domain/views';
import { panelTask } from '../../domain/tasks';
import { runAgentTurn } from '../runner';
import { Badge, Button, ErrorNote } from '../../ui/components';
import './agent.css';
import { WaitingForYou, WorkingNow } from './AgentWork';
import { LiveSteps, Message } from './messages';
import { projectWaiting, waitingCount } from '../../domain/waiting';
import { ProposalCard, ReviewDialog, ChangeSetCard } from './proposals';

interface PanelCtl {
  open: boolean;
  setOpen: (v: boolean) => void;
  draft: string;
  setDraft: (v: string) => void;
}

const PanelCtx = createContext<PanelCtl | null>(null);

export function AgentPanelProvider({ children }: { children: ReactNode }) {
  const [open, setOpenState] = useState(() => {
    try { return localStorage.getItem('paintrest.agentPanel') !== 'closed'; } catch { return true; }
  });
  const [draft, setDraft] = useState('');
  const setOpen = (v: boolean) => {
    setOpenState(v);
    try { localStorage.setItem('paintrest.agentPanel', v ? 'open' : 'closed'); } catch { /* per-viewer convenience only */ }
  };
  const value = useMemo<PanelCtl>(() => ({
    open, setOpen, draft, setDraft,
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [open, draft]);
  return <PanelCtx.Provider value={value}>{children}</PanelCtx.Provider>;
}

export function useAgentPanel(): PanelCtl {
  const c = useContext(PanelCtx);
  if (!c) throw new Error('AgentPanelProvider mangler');
  return c;
}

// ---------- Read model ----------

function researchView(t: Tables, project_id: Id) {
  // Only the panel's own task: the workspace's image hunts and plans have their own.
  const task = panelTask(t, project_id);
  if (!task) return null;
  const messages = Object.values(t.research_message).filter((m) => m.task_id === task.id).sort((a, b) => a.created_at.localeCompare(b.created_at));
  const proposals = Object.values(t.research_proposal).filter((p) => p.task_id === task.id).sort((a, b) => a.created_at.localeCompare(b.created_at));
  const targets = Object.values(t.task_revision_target).filter((r) => r.task_id === task.id).map((r) => ({
    ...r,
    subject: t.miniature_subject[r.target_id]?.name ?? '?',
    version: t.paint_plan_version[r.base_version_id]?.version_number ?? 0,
    stale: t.miniature_subject[r.target_id]?.current_plan_version_id !== r.base_version_id,
  }));
  const changeSets = Object.values(t.agent_change_set).filter((c) => c.task_id === task.id);
  // One timeline: messages and the agent's direct changes, in the order they happened.
  const timeline = [
    ...messages.map((m) => ({ kind: 'message' as const, at: m.created_at, m })),
    ...changeSets.map((c) => ({ kind: 'change' as const, at: c.created_at, c })),
  ].sort((a, b) => a.at.localeCompare(b.at));
  return { task, messages, proposals, targets, timeline };
}

type AiState = 'checking' | 'ready' | 'no-key' | 'no-server';

const PROMPTS_WEB = [
  'Finn ut hvilke miniatyrer som følger med spillet og utvidelsene våre, med kilder. Foreslå de som mangler i katalogen.',
  'Finn referansebilder av malte versjoner av miniatyrene som mangler bilder. Bruk virkelige kilder.',
];

const PROMPTS_OFFLINE = [
  'Kartlegg miniatyrene i spillet. Foreslå de som mangler i katalogen.',
  'Foreslå maleplaner for miniatyrene som ikke har plan. Bruk malinger jeg eier der det går.',
];

// ---------- Panel ----------

/**
 * The agent column (O-17): the same in the project pages and the workspace. Three parts, always in
 * this order: «Jobber nå», «Venter på deg» and the conversation. subjectId: the workspace's miniature,
 * whose runs show their steps.
 */
export function AgentPanel({ projectId, subjectId }: { projectId: Id; subjectId?: Id }) {
  const app = useApp();
  const ctl = useAgentPanel();
  const waiting = useView((t) => waitingCount(projectWaiting(t, projectId)), [projectId]);
  const working = useRuns((r) => r.active('game', 'images', 'plan').length > 0);
  const view = useView((t) => researchView(t, projectId), [projectId]);
  const titles = useView((t) => Object.fromEntries((view?.proposals ?? []).map((p) => [p.id, proposalTitle(t, p.result_type, p.payload)])), [view]);
  const [ai, setAi] = useState<AiState>('checking');
  const [model, setModel] = useState<string | null>(null);
  const [web, setWeb] = useState<string | null>(null);
  // The turn lives in the shared run registry, so it survives leaving the project.
  const run = useRuns((r) => r.get(projectId, 'project'));
  const busy = run?.status === 'running';
  const live = run?.events ?? [];
  const [error, setError] = useState<string | null>(null);
  const [review, setReview] = useState<ResearchProposal | null>(null);
  const [showDone, setShowDone] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    let live = true;
    app.ai.getCredential().then((r) => {
      if (!live) return;
      if (r.status === 'unavailable') setAi('no-server');
      else if (!r.credential) setAi('no-key');
      else { setAi('ready'); setModel(r.credential.default_model); }
      const uib = r.status === 'ok' && r.credential && r.credential.hosted_search !== 'off';
      app.ai.getSearchCredential()
        .then((c) => live && setWeb(uib ? (c ? `UiB, reserve ${c.label}` : 'UiB') : c?.label ?? null))
        .catch(() => live && setWeb(uib ? 'UiB' : null));
    }).catch(() => live && setAi('no-server'));
    return () => { live = false; };
  }, [app.ai]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [view?.messages.length, busy, live.length]);

  useEffect(() => {
    if (ctl.open && ctl.draft) inputRef.current?.focus();
  }, [ctl.open, ctl.draft]);

  const send = (text: string) => {
    const msg = text.trim();
    if (!msg || busy) return;
    setError(null);
    ctl.setDraft('');
    const existing = view?.task.id ?? null;
    const game = projectSummary(app.store.getTables(), projectId)?.game.primary_name ?? 'prosjektet';
    runs.start(projectId, 'project', async (onEvent, signal) => {
      const task = existing ?? await app.research.startTask(projectId);
      await runAgentTurn({ store: app.store, research: app.research, agent: app.agent, ai: app.ai }, task, msg, onEvent, signal);
    }, { label: `Researchagent: ${game}`, href: `/p/${projectId}` });
  };

  const act = async (fn: () => Promise<unknown>) => {
    setError(null);
    try { await fn(); } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
  };

  if (!ctl.open) {
    return (
      <aside className="agent-rail">
        <button type="button" className="agent-rail-btn" onClick={() => ctl.setOpen(true)} aria-label="Åpne agenten">
          <span aria-hidden>✦</span>
          <span className="agent-rail-label">Agenten</span>
          {(busy || working) && <span className="run-dot" aria-label="agenten jobber" />}
          {waiting + (view?.proposals.filter((p) => p.decision === 'pending' && p.result_type !== 'reference_selection').length ?? 0) > 0 && (
            <span className="agent-rail-count" title="Venter på deg">{waiting + (view?.proposals.filter((p) => p.decision === 'pending' && p.result_type !== 'reference_selection').length ?? 0)}</span>
          )}
        </button>
      </aside>
    );
  }

  // Picture proposals are taken from «Venter på deg» and the board, not one by one here.
  const pending = view?.proposals.filter((p) => p.decision === 'pending' && p.result_type !== 'reference_selection') ?? [];
  // Proposals that need no choice from the user: no image selection, no unknown paints.
  const simple = pending.filter((p) => {
    if (p.result_type === 'reference_selection') return false;
    if (p.result_type === 'paint_plan' || p.result_type === 'plan_revision') {
      const t = app.store.getTables();
      return planProductRefs(p.payload as PaintPlanPayload).every((r) => !!matchProduct(t, r));
    }
    return true;
  });
  const approveAll = async () => {
    setError(null);
    const failed: string[] = [];
    for (const p of simple) {
      try { await app.research.approveProposal(p.id); } catch (e) { failed.push(`${p.ref}: ${e instanceof Error ? e.message : String(e)}`); }
    }
    if (failed.length) setError(`Noen forslag ble ikke godkjent. ${failed.join(' ')}`);
  };
  const done = view?.proposals.filter((p) => p.decision !== 'pending') ?? [];

  return (
    <aside className="agent" aria-label="Agenten">
      <header className="agent-head">
        <div>
          <h2>Agenten</h2>
          {ai === 'ready' && (
            <span className="agent-sub" title={`Modell: ${model ?? 'ingen standardmodell'} · ${web ? `nettsøk: ${web}` : 'uten nettsøk'}`}>
              UiB · {model ?? 'ingen standardmodell'} · {web ? `nettsøk: ${web}` : 'uten nettsøk'}
            </span>
          )}
        </div>
        <div className="agent-head-actions">
          {view && (
            <button type="button" className="agent-link" onClick={() => act(() => app.research.closeTask(view.task.id))} title="Lukk oppgaven og start en ny samtale">
              Ny oppgave
            </button>
          )}
          <button type="button" className="agent-close" onClick={() => ctl.setOpen(false)} aria-label="Skjul panelet">×</button>
        </div>
      </header>

      {ai === 'no-server' && (
        <div className="agent-note">
          <strong>AI er ikke tilgjengelig her.</strong>
          <p>Agenten trenger Paintrest-serveren. Start appen med <code>npm run dev</code>. Alt annet i appen virker uten AI.</p>
        </div>
      )}
      {ai === 'no-key' && (
        <div className="agent-note">
          <strong>Ingen AI-nøkkel er lagret.</strong>
          <p>Legg inn UiB-nøkkelen under <Link to="/innstillinger">AI og nettsøk</Link>. Alt annet i appen virker uten AI.</p>
        </div>
      )}

      <div className="agent-scroll" ref={listRef}>
        <WorkingNow projectId={projectId} subjectId={subjectId} />
        <WaitingForYou projectId={projectId} />
        <h3 className="eyebrow agent-talk">Samtale</h3>
        <div className="agent-scope">
          <details>
            <summary>Arbeider i dette prosjektet</summary>
            <span>Agenten kan lese prosjektet, miniatyrene, maleplanene og malingene dine{web ? ', søke på nettet og lese sider' : ''}, og foreslå nye og endrede miniatyrer, referansebilder og maleplaner. Den kan ikke endre noe utenfor prosjektet.</span>
          </details>
          {ai === 'ready' && !web && <span>Uten nettsøk bygger agenten bare på det modellen kan fra før. Legg inn en søketjeneste under <Link to="/innstillinger">AI og nettsøk</Link>.</span>}
          {view?.targets.map((r) => (
            <Badge key={r.id} tone={r.stale ? 'warn' : 'moss'}>
              Åpnet for revisjon: {r.subject} v{r.version}{r.stale ? ' (utdatert)' : ''}
            </Badge>
          ))}
        </div>

        {!view?.messages.length && ai === 'ready' && (
          <div className="agent-empty">
            <p>Spør om miniatyrene, eller be om forslag. Forslagene blir liggende til du godkjenner eller avviser dem.</p>
          </div>
        )}

        {view?.timeline.map((x) => x.kind === 'message'
          ? <Message key={x.m.id} m={x.m} />
          : <ChangeSetCard key={x.c.id} c={x.c} onUndo={() => act(() => app.research.undoChangeSet(x.c.id))} />)}
        {busy && <LiveSteps events={live} onStop={() => runs.stop(projectId, 'project')} />}

        {pending.length > 0 && (
          <section className="agent-proposals">
            <div className="agent-pending-head">
              <h3 className="eyebrow">Forslag i samtalen ({pending.length})</h3>
              {simple.length > 1 && (
                <button type="button" className="agent-link small" onClick={approveAll} disabled={busy}>Godkjenn alle {simple.length}</button>
              )}
            </div>
            {pending.filter((p) => p.result_type !== 'reference_selection').map((p) => (
              <ProposalCard
                key={p.id}
                p={p}
                title={titles[p.id] ?? p.result_type}
                onReview={() => setReview(p)}
                onReject={() => act(() => app.research.rejectProposal(p.id))}
                onApprove={() => act(() => app.research.approveProposal(p.id))}
              />
            ))}
          </section>
        )}
        {done.length > 0 && (
          <section className="agent-proposals">
            <button type="button" className="agent-link" onClick={() => setShowDone((v) => !v)}>
              {showDone ? 'Skjul' : 'Vis'} behandlede forslag ({done.length})
            </button>
            {showDone && done.map((p) => (
              <div key={p.id} className="proposal done">
                <span className="mono small">{p.ref}</span>
                <span>{titles[p.id]}</span>
                <Badge tone={p.decision === 'approved' ? 'moss' : 'neutral'}>{p.decision === 'approved' ? 'Godkjent' : 'Avvist'}</Badge>
              </div>
            ))}
          </section>
        )}
      </div>

      <ErrorNote error={error} onClose={() => setError(null)} />
      {/* Errors the agent wrote into the conversation are not shown twice; only those that happened before it got that far. */}
      <ErrorNote error={run?.status === 'error' && !run.error_reported ? run.error ?? 'Agenten feilet.' : null} onClose={() => runs.dismiss(projectId, 'project')} />

      <form className="agent-input" onSubmit={(e) => { e.preventDefault(); send(ctl.draft); }}>
        {ai === 'ready' && !busy && !view?.messages.length && (
          <div className="agent-prompts">
            {(web ? PROMPTS_WEB : PROMPTS_OFFLINE).map((p) => (
              <button key={p} type="button" onClick={() => send(p)}>{p}</button>
            ))}
          </div>
        )}
        <label htmlFor="agent-input" className="sr-only">Melding til agenten</label>
        <textarea
          id="agent-input"
          ref={inputRef}
          value={ctl.draft}
          disabled={ai !== 'ready' || busy}
          placeholder={ai === 'ready' ? 'Skriv til agenten …' : 'Agenten er ikke tilgjengelig'}
          onChange={(e) => ctl.setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); send(ctl.draft); }
          }}
        />
        <div className="agent-input-row">
          <span className="small">⌘/Ctrl + Enter sender</span>
          <Button variant="moss" type="submit" disabled={ai !== 'ready' || busy || !ctl.draft.trim()}>{busy ? 'Venter …' : 'Send'}</Button>
        </div>
      </form>

      {review && (
        <ReviewDialog
          proposalId={review.id}
          onClose={() => setReview(null)}
          onDone={() => setReview(null)}
        />
      )}
    </aside>
  );
}
