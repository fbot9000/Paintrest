/**
 * The plan as cards (R-9, skisse 4c): each part with a picture, its name and its steps. A step shows
 * its paints as blobs, what each paint is for, and the text. Clicking a part shows its picture large
 * on the figure page and lights only its paints.
 */
import { Link } from 'react-router';
import { FileImage } from '../../ui/components';
import { ROLE_LABEL } from './PlanDoc';
import type { DocElement, DocImage } from './PlanDoc';

export interface ChosenPart {
  key: string;
  name: string;
  image: DocImage | null;
  /** The names of the paints the part uses. */
  paints: Set<string>;
}

export function partOf(el: DocElement, i: number): ChosenPart {
  return {
    key: el.key ?? `del-${i}`,
    name: el.name,
    image: el.steps.find((s) => s.image)?.image ?? null,
    paints: new Set(el.steps.flatMap((s) => s.materials.map((m) => m.name))),
  };
}

export function PartCards({ elements, chosen, onChoose }: { elements: DocElement[]; chosen: string | null; onChoose: (p: ChosenPart | null) => void }) {
  return (
    <div className="fp-parts">
      {elements.map((el, i) => {
        const part = partOf(el, i);
        const on = chosen === part.key;
        const dots = [...new Map(el.steps.flatMap((s) => s.materials).map((m) => [m.name, m.hex])).entries()].slice(0, 4);
        return (
          <article key={part.key} id={`plan-del-${i}`} className={`fp-part ${on ? 'on' : ''}`}>
            <button type="button" className="fp-part-head" aria-pressed={on} onClick={() => onChoose(on ? null : part)}>
              {part.image
                ? <FileImage fileId={part.image.file_id} alt="" className="fp-part-img" />
                : <span className="fp-part-img fp-part-noimg" aria-hidden>{el.name.slice(0, 1)}</span>}
              <span className="fp-part-title">
                <span className="eyebrow">{el.kind === 'operation' ? 'Hele figuren' : 'Del'}</span>
                <span className="fp-part-name">{el.name}</span>
              </span>
              <span className="fp-dots" aria-hidden>{dots.map(([n, hex]) => <span key={n} className="fp-dot" style={{ background: hex ?? undefined }} />)}</span>
            </button>
            <ol className="fp-steps">
              {el.steps.map((s, si) => (
                <li key={si}>
                  <span className="fp-step-blobs" aria-hidden>
                    {s.materials.map((m, mi) => <span key={mi} className="fp-step-blob" style={{ background: m.hex ?? undefined }} />)}
                  </span>
                  <span className="fp-step-text">
                    {s.materials.length > 0 && (
                      <span className="fp-step-paints">
                        {s.materials.map((m, mi) => (
                          <span key={mi} className={m.status === 'missing' || m.status === 'not_owned' ? 'warn' : ''}
                            title={[m.maker, m.status === 'missing' ? 'ikke i katalogen' : m.status === 'not_owned' ? 'eier ikke' : null].filter(Boolean).join(' · ') || undefined}>
                            <strong>{m.name}</strong> <span className="muted">{m.role_label ?? ROLE_LABEL[m.role].toLowerCase()}</span>
                          </span>
                        ))}
                      </span>
                    )}
                    <span className="fp-step-instr">{s.instruction || <em className="muted">Ingen instruks</em>}</span>
                    {s.mix && <span className="small muted">Blanding: {s.mix}</span>}
                    {(s.technique || s.recipe) && (
                      <span className="pd-links small">
                        {s.technique && <Link to={`/bibliotek/teknikker/${s.technique.id}`}>Teknikk: {s.technique.name}</Link>}
                        {s.recipe && <Link to={`/bibliotek/oppskrifter/${s.recipe.id}`}>Oppskrift: {s.recipe.name}</Link>}
                      </span>
                    )}
                  </span>
                </li>
              ))}
            </ol>
          </article>
        );
      })}
    </div>
  );
}
