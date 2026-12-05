/** Helpers shared by the local command implementations. */
import { CommandError } from '../domain/commands';
import { newId, now } from '../domain/ids';
import type { ChangeAction, Id, Ownership, OwnershipSource, Tables } from '../domain/types';

export type Rec = {
  target_type: string;
  target_id: Id;
  action: ChangeAction;
  from_version_id?: Id | null;
  to_version_id?: Id | null;
};

/** Who made a change: the user, or the agent in a task (and which proposal, if any). */
export type Who = { initiated_by: 'user' | 'agent'; task_id?: Id | null; proposal_id?: Id | null };

const USER: Who = { initiated_by: 'user' };

/** Writes one change_record, by the user unless `who` says otherwise. */
export function record(t: Tables, ws: Id, r: Rec, who: Who = USER): void {
  const id = newId();
  t.change_record[id] = {
    id,
    workspace_id: ws,
    target_type: r.target_type,
    target_id: r.target_id,
    from_version_id: r.from_version_id ?? null,
    to_version_id: r.to_version_id ?? null,
    action: r.action,
    initiated_by: who.initiated_by,
    task_id: who.task_id ?? null,
    proposal_id: who.proposal_id ?? null,
    created_at: now(),
  };
}

/** The same as `record`, with the arguments in a row (used by the agent's commands). */
export function recordBy(t: Tables, ws: Id, target_type: string, target_id: Id, action: ChangeAction, who: Who, from?: Id | null, to?: Id | null): void {
  record(t, ws, { target_type, target_id, action, from_version_id: from, to_version_id: to }, who);
}

export function must<T>(row: T | undefined, what: string): T {
  if (!row) throw new CommandError(`${what} finnes ikke`);
  return row;
}

/** One inventory row per paint (skjema §6, inventory_entry). */
export function setOwn(t: Tables, ws: string, product_id: string, ownership: Ownership, source: OwnershipSource): void {
  const e = t.inventory_entry.find((x) => x.product_id === product_id && x.workspace_id === ws);
  if (e) {
    e.ownership = ownership;
    e.ownership_source = source;
    e.updated_at = now();
  } else {
    t.inventory_entry.push({ workspace_id: ws, product_id, ownership, ownership_source: source, updated_at: now() });
  }
}
