/** The paint plan and painting: empty plans, your own versions, maleklar, progress, notes and finished miniatures. R-5: moved from local-commands.ts. */
import { CommandError } from '../domain/commands';
import { newId, now } from '../domain/ids';
import { matchProduct } from '../domain/paints';
import type { Id, LocalDeviation } from '../domain/types';
import { currentPlanVersion } from '../domain/views';
import type { Store } from './store';
import { must, record } from './tx-helpers';
import { writePlanVersion } from './plan-version';
import { planProductRefs, productKey } from '../domain/agent';
import type { PaintPlanPayload } from '../domain/agent';
import { cleanPlanPayload } from '../domain/plan-versions';
import type { PlanCommands } from '../domain/commands';

export function createPlanCommands(store: Store): PlanCommands {
  const tx = store.transaction.bind(store);

  return {
    async createEmptyPlan(subject_id) {
      return tx((t, ws) => {
        const s = must(t.miniature_subject[subject_id], 'Miniatyren');
        if (s.current_plan_version_id) throw new CommandError('Miniatyren har allerede en maleplan');
        const id = newId();
        t.paint_plan_version[id] = {
          id, subject_id, version_number: 1, state: 'approved', origin: 'user',
          supersedes_id: null, created_at: now(),
        };
        s.current_plan_version_id = id;
        s.plan_state = 'draft';
        record(t, ws, { target_type: 'paint_plan', target_id: subject_id, action: 'new_version', to_version_id: id });
        return id;
      });
    },

    async savePlanVersion(subject_id, input) {
      return tx((t, ws) => {
        const s = must(t.miniature_subject[subject_id], 'Miniatyren');
        if (s.deleted_at) throw new CommandError('Miniatyren er slettet');
        // skjema §8 step 4: never on top of a version the user has not seen.
        if ((s.current_plan_version_id ?? null) !== input.base_version_id) {
          throw new CommandError('Planen har fått en ny versjon mens du redigerte. Åpne den nye versjonen og rediger på nytt.');
        }
        if (input.payload.subject_id !== subject_id) throw new CommandError('Planen hører til en annen miniatyr');
        let payload: PaintPlanPayload;
        try { payload = cleanPlanPayload(input.payload); } catch (e) { throw new CommandError((e as Error).message); }
        // A plan written in Paintrest uses paints from the catalogue (prinsipp A3).
        const products: Record<string, Id> = {};
        const missing: string[] = [];
        for (const ref of planProductRefs(payload)) {
          const p = matchProduct(t, ref);
          if (p) products[productKey(ref)] = p.id; else missing.push(ref.name);
        }
        if (missing.length) throw new CommandError(`Velg malingen fra katalogen: ${missing.join(', ')}`);
        return writePlanVersion(t, {
          subject: s, payload, products, origin: 'user', baked: input.baked_deviation_ids, ready: !!input.ready,
          record: (target_type, target_id, action, from, to) => record(t, ws, { target_type, target_id, action, from_version_id: from, to_version_id: to }),
        });
      });
    },

    async setPlanReady(subject_id, ready) {
      tx((t, ws) => {
        const s = must(t.miniature_subject[subject_id], 'Miniatyren');
        if (!s.current_plan_version_id) throw new CommandError('Miniatyren har ingen maleplan');
        s.plan_state = ready ? 'approved' : 'draft';
        record(t, ws, { target_type: 'paint_plan', target_id: subject_id, action: 'update', to_version_id: s.current_plan_version_id });
      });
    },

    async setInProgress(subject_id, in_progress) {
      tx((t, ws) => {
        must(t.miniature_subject[subject_id], 'Miniatyren').in_progress = in_progress;
        record(t, ws, { target_type: 'miniature_subject', target_id: subject_id, action: 'progress' });
      });
    },

    async setPartDone(subject_id, element_id, done) {
      tx((t, ws) => {
        const p = t.part_progress.find((x) => x.subject_id === subject_id && x.element_id === element_id);
        if (p) p.done = done;
        else t.part_progress.push({ subject_id, element_id, done, last_opened_at: null });
        // Ticking a part is a sign of work; it does not finish the figure.
        const s = must(t.miniature_subject[subject_id], 'Miniatyren');
        if (done && s.finished_count < s.physical_count) s.in_progress = true;
        record(t, ws, { target_type: 'part_progress', target_id: element_id, action: 'progress' });
      });
    },

    async openPart(subject_id, element_id) {
      // UI memory only; not a content change, so no change_record.
      tx((t) => {
        const ts = now();
        const p = t.part_progress.find((x) => x.subject_id === subject_id && x.element_id === element_id);
        if (p) p.last_opened_at = ts;
        else t.part_progress.push({ subject_id, element_id, done: false, last_opened_at: ts });
      });
    },

    async setGroupProgress(subject_id, element_id, count) {
      tx((t, ws) => {
        const s = must(t.miniature_subject[subject_id], 'Miniatyren');
        if (s.grouping !== 'group') throw new CommandError('Gruppetall gjelder bare malegrupper');
        const pv = currentPlanVersion(t, subject_id);
        if (!pv) throw new CommandError('Miniatyren har ingen maleplan');
        const c = Math.max(0, Math.min(s.physical_count, Math.round(count)));
        let row = Object.values(t.group_progress).find(
          (g) => g.subject_id === subject_id && g.plan_version_id === pv.id && g.element_id === element_id,
        );
        if (!row) {
          row = { id: newId(), subject_id, plan_version_id: pv.id, element_id, count: c };
          t.group_progress[row.id] = row;
        }
        row.count = c;
        if (c > 0 && s.finished_count < s.physical_count) s.in_progress = true;
        record(t, ws, { target_type: 'group_progress', target_id: row.id, action: 'progress' });
      });
    },

    async addDeviation(plan_version_id, input) {
      return tx((t, ws) => {
        must(t.paint_plan_version[plan_version_id], 'Planversjonen');
        if (input.kind === 'swap_product' && !input.payload.to_product_id) {
          throw new CommandError('Velg malingen som skal brukes i stedet');
        }
        if (input.kind !== 'swap_product' && !input.payload.text?.trim()) {
          throw new CommandError('Skriv hva som er endret');
        }
        const id = newId();
        t.local_deviation[id] = {
          id, plan_version_id,
          element_id: input.element_id, step_id: input.step_id,
          kind: input.kind, payload: { ...input.payload },
          created_at: now(), sealed_at: null,
        };
        record(t, ws, { target_type: 'local_deviation', target_id: id, action: 'deviation' });
        return id;
      });
    },

    async deleteDeviation(deviation_id) {
      tx((t, ws) => {
        const d = must(t.local_deviation[deviation_id], 'Notatet');
        // skjema §6: a sealed deviation is history and cannot change.
        if (d.sealed_at) throw new CommandError('Notatet er lagret med en ferdigstilling og kan ikke endres');
        delete t.local_deviation[deviation_id];
        record(t, ws, { target_type: 'local_deviation', target_id: deviation_id, action: 'delete' });
      });
    },

    async markFinished(subject_id, quantity) {
      return tx((t, ws) => {
        const s = must(t.miniature_subject[subject_id], 'Miniatyren');
        const pv = currentPlanVersion(t, subject_id);
        if (!pv) throw new CommandError('Miniatyren har ingen maleplan å ferdigstille mot');
        const left = s.physical_count - s.finished_count;
        const q = Math.round(quantity);
        if (q < 1 || q > left) throw new CommandError(`Du kan markere mellom 1 og ${left} som ferdig`);

        const ts = now();
        const open: LocalDeviation[] = Object.values(t.local_deviation).filter(
          (d) => d.plan_version_id === pv.id && !d.sealed_at,
        );
        const id = newId();
        s.finished_count += q;
        t.paint_completion[id] = {
          id, subject_id, plan_version_id: pv.id,
          deviation_snapshot: structuredClone(open),
          quantity: q, finished_count_after: s.finished_count, created_at: ts,
        };
        // skjema §6: same transaction seals the copied deviations.
        for (const d of open) t.local_deviation[d.id]!.sealed_at = ts;
        if (s.finished_count >= s.physical_count) s.in_progress = false;
        record(t, ws, { target_type: 'paint_completion', target_id: id, action: 'completion', to_version_id: pv.id });
        return id;
      });
    },
  };
}
