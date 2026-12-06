/**
 * Pieces on a board instead of counters and progress bars (beslutning 6. desember 2026).
 * One piece per figure; its fill says where the figure stands. The numbers are only read aloud.
 */
import { STATION_LABEL, STATIONS } from '../domain/views';
import type { Station } from '../domain/views';

export function Piece({ station }: { station: Station }) {
  return <span className={`piece piece-${station}`} title={STATION_LABEL[station]} aria-hidden />;
}

/** The figures as pieces, the furthest first. */
export function PieceRow({ pieces, className = '' }: { pieces: Station[]; className?: string }) {
  const sorted = [...pieces].sort((a, b) => STATIONS.indexOf(b) - STATIONS.indexOf(a));
  const told = [...STATIONS].reverse().map((st) => [st, pieces.filter((p) => p === st).length] as const)
    .filter(([, n]) => n > 0).map(([st, n]) => `${n} ${STATION_LABEL[st].toLowerCase()}`).join(', ');
  return (
    <span className={`piece-row ${className}`} role="img" aria-label={`${pieces.length === 1 ? 'Figuren' : 'Figurene'}: ${told}`}>
      {sorted.map((st, i) => <Piece key={i} station={st} />)}
    </span>
  );
}

/** What the pieces mean. */
export function PieceLegend() {
  return (
    <span className="piece-legend small muted">
      {STATIONS.map((st) => <span key={st}><Piece station={st} /> {STATION_LABEL[st]}</span>)}
    </span>
  );
}
