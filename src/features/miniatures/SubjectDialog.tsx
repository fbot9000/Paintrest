import { useState } from 'react';
import { Link } from 'react-router';
import type { SubjectPatch } from '../../domain/commands';
import type { Expansion, Grouping, MiniatureSubject } from '../../domain/types';
import { Button, Dialog, Field, ImagePicker, Segmented, Stepper } from '../../ui/components';

/** Name, grouping, count, expansion and picture of a miniature, and deleting it. Used on the game page and in the list. */
export function SubjectDialog({ subject, expansions, onClose, onSave, onDelete }: {
  subject: MiniatureSubject | null;
  expansions: Expansion[];
  onClose: () => void;
  onSave: (patch: SubjectPatch, image: File | null) => Promise<void>;
  onDelete?: () => Promise<void>;
}) {
  const [name, setName] = useState(subject?.name ?? '');
  const [grouping, setGrouping] = useState<Grouping>(subject?.grouping ?? 'single');
  const [count, setCount] = useState(subject?.physical_count ?? 1);
  const [expansion, setExpansion] = useState(subject?.expansion_id ?? '');
  const [image, setImage] = useState<File | null>(null);
  return (
    <Dialog
      open
      onClose={onClose}
      title={subject ? 'Rediger miniatyr' : 'Legg til miniatyr'}
      footer={<>
        {onDelete && <Button variant="danger" onClick={onDelete} className="push-left">Slett</Button>}
        <Button onClick={onClose}>Avbryt</Button>
        <Button variant="primary" onClick={() => onSave({
          name: subject ? name : name || undefined,
          grouping,
          physical_count: grouping === 'single' ? 1 : count,
          expansion_id: expansion || null,
        }, image)}>Lagre</Button>
      </>}
    >
      <Field label="Navn i prosjektet" hint={subject ? undefined : 'Tomt felt gir et automatisk navn.'}>
        {(id) => <input id={id} value={name} placeholder="Ny miniatyr" onChange={(e) => setName(e.target.value)} />}
      </Field>
      <div className="field">
        <span className="field-label">Gruppering</span>
        <Segmented
          label="Gruppering"
          value={grouping}
          onChange={(g) => { setGrouping(g); if (g === 'group' && count < 2) setCount(2); }}
          options={[{ value: 'single', label: 'Enkeltfigur' }, { value: 'group', label: 'Malegruppe' }]}
        />
      </div>
      {grouping === 'group' && (
        <div className="field-row">
          <span className="field-label">Fysiske figurer</span>
          <Stepper label="Fysiske figurer" value={count} min={Math.max(1, subject?.finished_count ?? 1)} onChange={setCount} />
        </div>
      )}
      <Field label="Hører til">
        {(id) => (
          <select id={id} value={expansion} onChange={(e) => setExpansion(e.target.value)}>
            <option value="">Grunnspill</option>
            {expansions.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        )}
      </Field>
      <div className="field-row">
        <span className="field-label">Bilde</span>
        <span className="small muted">{image ? image.name : subject?.official_asset_id ? 'Har bilde' : 'Ingen bilde'}</span>
        <ImagePicker onPick={setImage}>Velg bilde</ImagePicker>
      </div>
      {subject && <p className="small muted">Se også <Link to={`/male/${subject.id}`}>malevisningen</Link>.</p>}
    </Dialog>
  );
}
