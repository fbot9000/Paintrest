/** The paint catalogue and the collection: create, change, hide, import and delete paints. R-5: moved from local-commands.ts. */
import type { ImportSummary } from '../domain/commands';
import { CommandError } from '../domain/commands';
import { now } from '../domain/ids';
import { AUTO, nextAutoName } from '../domain/naming';
import { bySpecificity, findProduct, sampleProducts } from '../domain/paints';
import type { Id } from '../domain/types';
import { ownershipOf } from '../domain/views';
import type { Store } from './store';
import { must, record, setOwn } from './tx-helpers';
import { clean, hex, insertProduct } from './rows';
import { coverSourceOf, storeFile } from './images-tx';
import type { PaintCommands } from '../domain/commands';

export function createPaintCommands(store: Store): PaintCommands {
  const tx = store.transaction.bind(store);
  const blobs = store.persistence;

  return {
    async createProduct(input) {
      return tx((t, ws) => {
        const taken = Object.values(t.paint_product).filter((p) => !p.deleted_at).map((p) => p.name);
        const { id } = insertProduct(t, ws, {
          manufacturer: input?.manufacturer,
          range_name: input?.range_name,
          name: input?.name?.trim() || nextAutoName(AUTO.product, taken),
          product_kind: input?.product_kind,
          finish: input?.finish,
          product_code: input?.product_code,
          swatch_hex: input?.swatch_hex,
          swatch_estimated: input?.swatch_estimated,
          // The user entering maker and name in the collection is the confirmation (spesifikasjon §1: exact identity).
          confirmed: !!input?.confirmed && !!input.name?.trim(),
        });
        const ownership = input?.ownership ?? (input?.owns ? 'owns' : null);
        if (ownership) setOwn(t, ws, id, ownership, 'manual');
        return id;
      });
    },

    async updateProduct(product_id, patch) {
      tx((t, ws) => {
        const p = must(t.paint_product[product_id], 'Malingen');
        if (patch.name !== undefined) {
          if (!patch.name.trim()) throw new CommandError('Navnet kan ikke være tomt');
          p.name = patch.name.trim();
        }
        if (patch.manufacturer !== undefined) p.manufacturer = clean(patch.manufacturer);
        if (patch.range_name !== undefined) p.range_name = clean(patch.range_name);
        if (patch.product_code !== undefined) p.product_code = clean(patch.product_code);
        if (patch.finish !== undefined) p.finish = clean(patch.finish);
        if (patch.product_kind !== undefined) p.product_kind = patch.product_kind;
        if (patch.swatch_hex !== undefined) {
          p.swatch_hex = hex(patch.swatch_hex);
          p.swatch_estimated = !!p.swatch_hex && !!patch.swatch_estimated;
        }
        if (patch.identity_status !== undefined) p.identity_status = patch.identity_status;
        record(t, ws, { target_type: 'paint_product', target_id: product_id, action: 'update' });
      });
    },

    async deleteProduct(product_id) {
      tx((t, ws) => {
        must(t.paint_product[product_id], 'Malingen').deleted_at = now();
        record(t, ws, { target_type: 'paint_product', target_id: product_id, action: 'delete' });
      });
    },

    async restoreProduct(product_id) {
      tx((t, ws) => {
        must(t.paint_product[product_id], 'Malingen').deleted_at = null;
        record(t, ws, { target_type: 'paint_product', target_id: product_id, action: 'restore' });
      });
    },

    async setProductImage(product_id, file, source) {
      const ws = store.snapshot.workspace_id;
      const from = file && source ? coverSourceOf(source) : null;
      if (file && !/^image\//.test(file.type)) throw new CommandError('Velg et bilde');
      const sf = file ? await storeFile(store, ws, 'product', file) : null;
      tx((t) => {
        const p = must(t.paint_product[product_id], 'Malingen');
        const old = p.image_file_id ? t.stored_file[p.image_file_id] : undefined;
        if (old) old.deleted_at = now();
        if (sf) t.stored_file[sf.id] = sf;
        p.image_file_id = sf?.id ?? null;
        p.image_source = from;
        record(t, ws, { target_type: 'paint_product', target_id: product_id, action: 'update' });
      });
    },

    async setOwnership(product_id, ownership) {
      tx((t, ws) => {
        must(t.paint_product[product_id], 'Malingen');
        setOwn(t, ws, product_id, ownership, 'manual');
        record(t, ws, { target_type: 'inventory_entry', target_id: product_id, action: 'update' });
      });
    },

    async importProducts(paints, opts) {
      const source = opts?.source ?? 'import';
      return tx((t, ws) => {
        const sum: ImportSummary = { created: 0, updated: 0, restored: 0, duplicates: 0 };
        const touched = new Set<Id>();
        for (const x of bySpecificity(paints)) {
          const name = x.name.trim();
          if (!name) continue;
          const input = { ...x, name, manufacturer: clean(x.manufacturer), range_name: clean(x.range_name), product_code: clean(x.product_code), finish: clean(x.finish) };
          // Earlier rows in the same import are in t already, so a second copy of a paint matches the first.
          const m = findProduct(t.paint_product, input);
          if (m && touched.has(m.id)) { sum.duplicates++; continue; }
          if (m && !m.deleted_at) {
            // Known paint: fill in what is missing, never overwrite what is there.
            m.manufacturer ??= input.manufacturer;
            m.range_name ??= input.range_name;
            m.product_code ??= input.product_code;
            m.finish ??= input.finish;
            if (m.product_kind === 'other') m.product_kind = input.product_kind;
            if (!m.swatch_hex && hex(input.swatch_hex)) { m.swatch_hex = hex(input.swatch_hex); m.swatch_estimated = input.swatch_estimated; }
            if (input.confirmed && m.manufacturer) m.identity_status = 'confirmed';
            // Owning wins: a wish list does not undo a paint you have.
            if (input.ownership === 'owns' || (input.ownership === 'not_owned' && ownershipOf(t, m.id) !== 'owns')) setOwn(t, ws, m.id, input.ownership, source);
            record(t, ws, { target_type: 'paint_product', target_id: m.id, action: 'update' });
            touched.add(m.id);
            sum.updated++;
          } else if (m) {
            // A hidden paint (for example from the old sample data) comes back as the user's own,
            // so plans and recipes that use it point to it again.
            Object.assign(m, {
              manufacturer: input.manufacturer ?? m.manufacturer, range_name: input.range_name ?? m.range_name, name: input.name,
              product_code: input.product_code ?? m.product_code ?? null, product_kind: input.product_kind, finish: input.finish ?? m.finish,
              identity_status: input.confirmed && (input.manufacturer ?? m.manufacturer) ? 'confirmed' : 'unconfirmed',
              deleted_at: null,
            });
            if (hex(input.swatch_hex)) { m.swatch_hex = hex(input.swatch_hex); m.swatch_estimated = input.swatch_estimated; }
            setOwn(t, ws, m.id, input.ownership, source);
            record(t, ws, { target_type: 'paint_product', target_id: m.id, action: 'restore' });
            touched.add(m.id);
            sum.restored++;
          } else {
            const { id } = insertProduct(t, ws, input);
            if (input.ownership !== 'unknown') setOwn(t, ws, id, input.ownership, source);
            touched.add(id);
            sum.created++;
          }
        }
        return sum;
      });
    },

    async removeSampleProducts() {
      return tx((t, ws) => {
        const ids = new Set(sampleProducts(t).map((p) => p.id));
        const ts = now();
        for (const id of ids) {
          t.paint_product[id]!.deleted_at = ts;
          record(t, ws, { target_type: 'paint_product', target_id: id, action: 'delete' });
        }
        // The sample said «you own this»; that was never true for the user.
        t.inventory_entry = t.inventory_entry.filter((e) => !ids.has(e.product_id));
        return ids.size;
      });
    },

    async purgeProducts(product_ids) {
      const ids = new Set(product_ids);
      if (!ids.size) return 0;
      const t0 = store.getTables();
      for (const id of ids) {
        const p = must(t0.paint_product[id], 'Malingen');
        if (!p.deleted_at) throw new CommandError(`Skjul «${p.name}» før du sletter den for godt`);
      }
      // A permanent delete cannot be undone in the app; the backup in the data folder can.
      await blobs.backup?.('manual');
      return tx((t, ws) => {
        const touchedProjects = new Set<Id>();
        const projectOfStep = (step_id: Id) => {
          const el = t.plan_step[step_id] ? t.plan_element[t.plan_step[step_id]!.element_id] : undefined;
          const pv = el ? t.paint_plan_version[el.plan_version_id] : undefined;
          return pv ? t.miniature_subject[pv.subject_id]?.project_id : undefined;
        };
        const touchStep = (step_id: Id) => { const pid = projectOfStep(step_id); if (pid) touchedProjects.add(pid); };
        // Plan steps keep their instruction; only the paint goes.
        for (const m of Object.values(t.step_material)) {
          if (ids.has(m.product_id)) { touchStep(m.step_id); delete t.step_material[m.id]; }
        }
        t.mix_component = t.mix_component.filter((c) => {
          if (!ids.has(c.product_id)) return true;
          const g = t.mix_group[c.mix_group_id];
          if (g) touchStep(g.step_id);
          return false;
        });
        for (const g of Object.values(t.mix_group)) {
          if (!t.mix_component.some((c) => c.mix_group_id === g.id)) delete t.mix_group[g.id];
        }
        // Open swaps to or from the paint mean nothing without it. Sealed ones are history and stay.
        for (const d of Object.values(t.local_deviation)) {
          if (d.sealed_at) continue;
          if (ids.has(d.payload.from_product_id ?? '') || ids.has(d.payload.to_product_id ?? '')) {
            if (d.step_id) touchStep(d.step_id);
            delete t.local_deviation[d.id];
          }
        }
        for (const e of Object.values(t.palette_entry)) {
          if (!ids.has(e.product_id)) continue;
          touchedProjects.add(e.project_id);
          t.palette_entry_subject = t.palette_entry_subject.filter((x) => x.palette_entry_id !== e.id);
          delete t.palette_entry[e.id];
        }
        // Recipes keep their steps; the paint leaves the colour sequence and the steps that used it.
        const ts = now();
        for (const r of Object.values(t.recipe_paint)) {
          if (!ids.has(r.product_id)) continue;
          for (const st of Object.values(t.recipe_step)) {
            if (st.recipe_id === r.recipe_id && st.paint_ids.includes(r.id)) st.paint_ids = st.paint_ids.filter((x) => x !== r.id);
          }
          const recipe = t.recipe[r.recipe_id];
          if (recipe) {
            recipe.updated_at = ts;
            record(t, ws, { target_type: 'recipe', target_id: recipe.id, action: 'update' });
          }
          delete t.recipe_paint[r.id];
        }
        t.inventory_entry = t.inventory_entry.filter((e) => !ids.has(e.product_id));
        for (const n of Object.values(t.shopping_need)) {
          if (!ids.has(n.product_id)) continue;
          t.shopping_need_project = t.shopping_need_project.filter((l) => l.need_id !== n.id);
          delete t.shopping_need[n.id];
        }
        for (const pid of touchedProjects) { const p = t.project[pid]; if (p) p.content_revision++; }
        for (const id of ids) {
          const img = t.paint_product[id]?.image_file_id;
          if (img && t.stored_file[img]) t.stored_file[img]!.deleted_at = now();
          delete t.paint_product[id];
          record(t, ws, { target_type: 'paint_product', target_id: id, action: 'delete' });
        }
        return ids.size;
      });
    },
  };
}
