/**
 * The agent's messages and its progress while it works, shown in the agent column and on the pages
 * that run the agent themselves (library research, the game page, product pictures). R-5: moved
 * from AgentPanel.tsx, so the pages need not import the column.
 */
import { useState } from 'react';
import type { ReactNode } from 'react';
import type { ResearchEvent } from '../../domain/ai';
import type { ResearchMessage } from '../../domain/types';
import { hostOf } from '../../../shared/url.ts';
import './agent.css';

export function Message({ m }: { m: ResearchMessage }) {
  const [open, setOpen] = useState(false);
  const [full, setFull] = useState(false);
  // Paintrest's own notes (sources saved, what was refused) are bookkeeping: the first line, the rest on request.
  const lines = m.body.split('\n').filter(Boolean);
  const fold = m.role === 'system' && (lines.length > 1 || m.body.length > 160);
  const first = lines[0] ?? '';
  return (
    <div className={`msg msg-${m.role}`}>
      <span className="msg-who">{m.role === 'user' ? 'Du' : m.role === 'assistant' ? 'Agenten' : 'Paintrest'}</span>
      {fold && !full
        ? <p>{first.length > 160 ? `${first.slice(0, 158)} …` : first}{' '}
            <button type="button" className="agent-link small msg-more" onClick={() => setFull(true)}>{lines.length > 1 ? `+${lines.length - 1} til` : 'Vis alt'}</button></p>
        : <p>{m.body}</p>}
      {m.trace && m.trace.length > 0 && (
        <div className="trace">
          <button type="button" className="agent-link small" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
            {open ? 'Skjul' : 'Vis'} hvordan agenten fant dette ({m.trace.length} steg)
          </button>
          {open && (
            <ol>
              {m.trace.map((s, i) => (
                <li key={i}>
                  <span className="mono">{s.action === 'search' ? 'Søk' : s.action === 'image_search' ? 'Bildesøk' : s.action === 'look' ? 'Se' : s.action === 'anchor' ? 'Anker'
                    : s.action === 'identify' ? 'Identifisert' : s.action === 'hint' ? 'Fra deg' : 'Les'}</span>{' '}
                  {s.action === 'open' || s.action === 'hint' ? <a href={s.target} target="_blank" rel="noreferrer">{shortUrl(s.target)}</a>
                    : s.action === 'look' || s.action === 'anchor' ? <em>{shortUrl(s.target)}</em> : <em>«{s.target}»</em>}
                  <span className="trace-res"> — {s.result}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * The agent's progress while it works. Compact by default: the phase, what it
 * is doing now, and a count. Every step is one click away («Vis alle steg»),
 * so nothing is hidden, only folded.
 */
export function LiveSteps({ events, onStop }: { events: ResearchEvent[]; onStop: () => void }) {
  const [all, setAll] = useState(false);
  // An image hunt reports its phases; the general status line would only repeat them.
  const phased = events.some((e) => e.type === 'phase');
  const short = (t: string) => { const one = t.split('\n').filter(Boolean).slice(-1)[0] ?? t; return one.length > 110 ? `${one.slice(0, 108)} …` : one; };
  const lines = events.flatMap((e): { key: string; text: ReactNode; state: 'run' | 'ok' | 'err' }[] => {
    switch (e.type) {
      case 'status': return phased ? [] : [{ key: 's' + e.text, text: e.text, state: 'ok' }];
      case 'search': return [{ key: 'q' + e.query, text: <>Søker: <em>«{e.query}»</em></>, state: 'run' }];
      case 'search_done': return [{ key: 'qd' + e.query, text: <>{e.hits.length} treff for «{e.query}»</>, state: 'ok' }];
      case 'open': return [{ key: 'o' + e.url, text: <span title={e.url}>Leser {hostOf(e.url)}</span>, state: 'run' }];
      case 'open_done': return [{ key: 'od' + e.url, text: <span title={e.url}>{e.title}</span>, state: 'ok' }];
      case 'image_search': return [{ key: 'is' + e.query, text: <>Bildesøk: <em>«{e.query}»</em></>, state: 'run' }];
      case 'image_search_done': return [{ key: 'isd' + e.query, text: <>{e.images.length} bilder</>, state: 'ok' }];
      case 'look': return [{ key: 'l' + e.count + (e.why ?? ''), text: <>Ser på {e.count} {e.count === 1 ? 'bilde' : 'bilder'}</>, state: 'run' }];
      case 'look_done': return [{ key: 'ld' + e.summary.slice(0, 20), text: <span title={e.summary}>{short(e.summary)}</span>, state: 'ok' }];
      case 'phase': return [{ key: 'p' + e.phase, text: <strong>{e.text}</strong>, state: 'ok' }];
      case 'identity': return [{ key: 'id' + (e.identity.official_name ?? ''), text: <>Identifisert: <strong>{e.identity.official_name ?? 'uten navn'}</strong>
        {e.identity.images.length ? ` · ${e.identity.images.length} offisielle ${e.identity.images.length === 1 ? 'bilde' : 'bilder'}` : ' · ingen offisielle bilder'}</>, state: 'ok' }];
      case 'hint': return [{ key: 'h' + e.text, text: e.text, state: 'ok' }];
      case 'tool_error': return [{ key: 'e' + e.target, text: <>{e.action === 'search' ? 'Søk' : 'Lesing'} feilet: {e.error}</>, state: 'err' }];
      default: return [];
    }
  });
  const phase = [...events].reverse().find((e): e is Extract<ResearchEvent, { type: 'phase' }> => e.type === 'phase');
  const last = [...lines].reverse().find((l) => !(phase && l.key === 'p' + phase.phase));
  const count = {
    searches: events.filter((e) => e.type === 'search' || e.type === 'image_search').length,
    read: events.filter((e) => e.type === 'open_done').length,
    failed: events.filter((e) => e.type === 'tool_error').length,
    looked: events.reduce((n, e) => n + (e.type === 'look' ? e.count : 0), 0),
  };
  const parts = [
    count.searches && `${count.searches} søk`,
    count.read && `${count.read} ${count.read === 1 ? 'side' : 'sider'} lest`,
    count.looked && `${count.looked} ${count.looked === 1 ? 'bilde' : 'bilder'} sett`,
  ].filter(Boolean) as string[];
  return (
    <div className="msg msg-assistant live">
      <div className="live-head">
        <span className="msg-who">Agenten jobber</span>
        <button type="button" className="agent-link small" onClick={onStop}>Stopp</button>
      </div>
      {phase && <p className="live-phase">{phase.text}</p>}
      <p className={`live-now ${last?.state === 'run' ? 'run' : last?.state === 'err' ? 'err' : ''}`} aria-live="polite">
        {last ? last.text : 'Starter …'}
      </p>
      {(parts.length > 0 || count.failed > 0) && (
        <p className="live-count small">
          {parts.join(' · ')}
          {count.failed > 0 && <span className="live-failed">{parts.length ? ' · ' : ''}{count.failed} feilet</span>}
        </p>
      )}
      {lines.length > 1 && (
        <>
          <button type="button" className="agent-link small live-toggle" aria-expanded={all} onClick={() => setAll((v) => !v)}>
            {all ? 'Skjul stegene' : `Vis alle steg (${lines.length})`}
          </button>
          {all && (
            <ol className="live-steps">
              {lines.map((l, i) => <li key={l.key + i} className={i === lines.length - 1 && l.state === 'run' ? 'run' : l.state}>{l.text}</li>)}
            </ol>
          )}
        </>
      )}
    </div>
  );
}

/** A web address made short enough for one line: the host and the start of the path. */
export function shortUrl(u: string): string {
  try {
    const x = new URL(u);
    const path = x.pathname.length > 32 ? `${x.pathname.slice(0, 30)}…` : x.pathname;
    return `${x.hostname.replace(/^www\./, '')}${path === '/' ? '' : path}`;
  } catch {
    return u;
  }
}
