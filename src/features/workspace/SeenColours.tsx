/**
 * «I bildene, men ikke i planen» (R-9 step 3, beslutning 13. desember 2026): the colours in the
 * figure's pictures that its paints do not cover, each with the nearest paint you own. With a plan,
 * «+ del» adds a part painted with it; without one, «+ palett» puts the paint in the palette.
 * Nothing happens until you click (prinsipp 9).
 */
import { useApp, useCommand, useView } from '../../app/context';
import { missingColours, planWithPart } from '../../domain/colours';
import type { ColourSuggestion } from '../../domain/colours';
import type { Id, MiniatureSubject } from '../../domain/types';
import { isPlanReady } from '../../domain/views';
import { ErrorNote } from '../../ui/components';
import { useImageColours } from './imageColours';

export function SeenColours({ subject: s, fileIds, onNote }: {
  subject: MiniatureSubject;
  fileIds: Id[];
  /** Says what happened to maleklar when a part was added (null clears it). */
  onNote: (note: string | null) => void;
}) {
  const app = useApp();
  const { run, busy, error, clearError } = useCommand();
  const colours = useImageColours(fileIds);
  const seen = useView((t) => (colours ? missingColours(t, s, colours) : null), [s, colours]);
  const hasPlan = !!s.current_plan_version_id;
  if (!fileIds.length || !colours || !seen) return null;
  if (!colours.length) return null;
  if (!seen.length) {
    return hasPlan ? <p className="fp-seen-none small muted">Planen har malinger til fargene i bildene.</p> : null;
  }

  const add = async (c: ColourSuggestion) => {
    onNote(null);
    if (!hasPlan) {
      await run((cmd) => cmd.addPaletteEntry(s.id, c.paint.id));
      return;
    }
    const wasReady = isPlanReady(s);
    const t = app.store.getTables();
    const done = await run((cmd) => cmd.savePlanVersion(s.id, {
      base_version_id: s.current_plan_version_id, payload: planWithPart(t, s, c.paint), baked_deviation_ids: [],
    }));
    if (done && wasReady) onNote(`Du la til «${c.paint.name}». Planen var maleklar, så merket er tatt av til du har sett over den.`);
  };

  return (
    <div className="fp-seen">
      <p className="fp-seen-title">{hasPlan ? 'I bildene, men ikke i planen' : 'Fargene i bildene'}</p>
      <div className="fp-seen-list">
        {seen.map((c) => (
          <button key={c.paint.id} type="button" className="fp-seen-chip" disabled={busy} onClick={() => void add(c)}
            title={`Fargen i bildet, og den nærmeste malingen ${c.owned ? 'du har' : 'med fargeprøve (du har ingen av dem)'}: ${c.paint.name}. ${hasPlan ? 'Legger til en del i planen med denne malingen.' : 'Legger malingen i paletten.'}`}>
            <span className="fp-seen-dots" aria-hidden>
              <span style={{ background: c.hex }} />
              <span style={{ background: c.paint.swatch_hex ?? undefined }} />
            </span>
            {c.paint.name}{!c.owned && <span className="muted"> (har du ikke)</span>}
            <span className="fp-seen-add">{hasPlan ? '+ del' : '+ palett'}</span>
          </button>
        ))}
      </div>
      <ErrorNote error={error} onClose={clearError} />
    </div>
  );
}
