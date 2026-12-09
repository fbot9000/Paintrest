import type { BggCandidate, Commands, LinkBggResult, SubjectPatch } from '../domain/commands';
import { CommandError } from '../domain/commands';
import { newId, now } from '../domain/ids';
import { AUTO, isAutoName, nextAutoName } from '../domain/naming';
import { sampleProducts } from '../domain/paints';
import type { Id } from '../domain/types';
import { liveExpansionsOfGame } from '../domain/views';
import type { Store } from './store';
import { buildSampleData } from './seed';
import { attachImages, downloadImages, setCover, sourceFor } from './images-tx';
import { must, record } from './tx-helpers';
import { insertPaletteEntry, insertSubject, normaliseSubject } from './rows';
import { createKnowledgeCommands } from './knowledge-commands';
import { createShoppingCommands } from './shopping-commands';
import { createPaintCommands } from './paint-commands';
import { createPlanCommands } from './plan-commands';
import { coverSourceOf, storeFile } from './images-tx';

/** An http(s) address for the game's website; «cmon.com/x» gets https://. Empty means none. */
export function websiteOf(v: string | null | undefined): string | null {
  const raw = v?.trim();
  if (!raw || raw === '—' || raw === '-') return null;
  let u: URL;
  try {
    u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`);
  } catch {
    throw new CommandError('Skriv en gyldig nettadresse, for eksempel https://utgiver.no/spillet');
  }
  if ((u.protocol !== 'https:' && u.protocol !== 'http:') || !u.hostname.includes('.')) {
    throw new CommandError('Skriv en gyldig nettadresse, for eksempel https://utgiver.no/spillet');
  }
  return u.toString();
}




export function createLocalCommands(store: Store, deps: { fetchImage?: (url: string) => Promise<Blob> } = {}): Commands {
  const tx = store.transaction.bind(store);
  const blobs = store.persistence;
  const urlCache = new Map<Id, string>();

  const commands: Commands = {
    ...createKnowledgeCommands(store),
    ...createShoppingCommands(store),
    ...createPaintCommands(store),
    ...createPlanCommands(store),

    // ---------- Prosjekt ----------
    async createProject(input) {
      return tx((t, ws) => {
        const taken = Object.values(t.game).filter((g) => !g.deleted_at).map((g) => g.primary_name);
        const name = input?.name?.trim() || nextAutoName(AUTO.game, taken);
        const game_id = newId();
        const project_id = newId();
        const ts = now();
        t.game[game_id] = {
          id: game_id, workspace_id: ws, origin: 'manual', bgg_thing_id: null,
          primary_name: name, year_published: null, publishers: [], cover_file_id: null,
          created_at: ts, deleted_at: null,
        };
        t.project[project_id] = {
          id: project_id, workspace_id: ws, game_id, content_revision: 0, created_at: ts, deleted_at: null,
        };
        record(t, ws, { target_type: 'game', target_id: game_id, action: 'create' });
        record(t, ws, { target_type: 'project', target_id: project_id, action: 'create' });
        return { project_id, game_id };
      });
    },

    async deleteProject(project_id) {
      // PROTOTYPE: always soft delete so «restore» works; see docs/ARKITEKTUR.md, «Data og transaksjoner».
      tx((t, ws) => {
        const p = must(t.project[project_id], 'Prosjektet');
        p.deleted_at = now();
        record(t, ws, { target_type: 'project', target_id: project_id, action: 'delete' });
      });
    },

    async restoreProject(project_id) {
      tx((t, ws) => {
        const p = must(t.project[project_id], 'Prosjektet');
        p.deleted_at = null;
        const g = t.game[p.game_id];
        if (g) g.deleted_at = null;
        record(t, ws, { target_type: 'project', target_id: project_id, action: 'restore' });
      });
    },

    async updateGame(game_id, patch) {
      tx((t, ws) => {
        const g = must(t.game[game_id], 'Spillet');
        if (patch.primary_name !== undefined) {
          const name = patch.primary_name.trim();
          if (!name) throw new CommandError('Navnet kan ikke være tomt');
          g.primary_name = name;
        }
        if (patch.year_published !== undefined) g.year_published = patch.year_published;
        if (patch.publishers !== undefined) g.publishers = patch.publishers.map((p) => p.trim()).filter(Boolean);
        if (patch.website_url !== undefined) g.website_url = websiteOf(patch.website_url);
        record(t, ws, { target_type: 'game', target_id: game_id, action: 'update' });
      });
    },

    async setGameCover(game_id, file, _filename, source) {
      const ws = store.snapshot.workspace_id;
      // Checked before the file is stored, so a bad source leaves nothing behind.
      const from = file && source ? coverSourceOf(source) : null;
      const sf = file ? await storeFile(store, ws, 'cover', file) : null;
      tx((t) => {
        const g = must(t.game[game_id], 'Spillet');
        const old = g.cover_file_id ? t.stored_file[g.cover_file_id] : undefined;
        if (old) old.deleted_at = now();
        if (sf) t.stored_file[sf.id] = sf;
        g.cover_file_id = sf?.id ?? null;
        // An uploaded file or a removed cover has no web source; the old one must not stay behind.
        g.cover_source = from;
        record(t, ws, { target_type: 'game', target_id: game_id, action: 'update' });
      });
    },

    async linkBgg(game_id, c: BggCandidate, opts): Promise<LinkBggResult> {
      return tx((t, ws) => {
        const g = must(t.game[game_id], 'Spillet');
        const other = Object.values(t.game).find(
          (x) => x.id !== game_id && !x.deleted_at && x.bgg_thing_id === c.thing_id,
        );
        // skjema §10: the user is told and decides; nothing is written.
        if (other) return { status: 'duplicate', other_game_id: other.id, other_name: other.primary_name };

        const replace = !!opts?.replace;
        g.bgg_thing_id = c.thing_id;
        g.origin = 'bgg';
        if (replace || isAutoName(AUTO.game, g.primary_name)) g.primary_name = c.primary_name;
        if (replace || g.year_published == null) g.year_published = c.year_published;
        if (replace || g.publishers.length === 0) g.publishers = [...c.publishers];

        for (const ex of c.expansions) {
          if (!opts?.expansion_thing_ids?.includes(ex.thing_id)) continue;
          let row = Object.values(t.expansion).find((e) => e.game_id === game_id && e.bgg_thing_id === ex.thing_id)
            // A manual expansion with the same name is the same box: link it instead of duplicating.
            ?? Object.values(t.expansion).find((e) => e.game_id === game_id && e.bgg_thing_id === null
              && e.name.trim().toLowerCase() === ex.name.trim().toLowerCase());
          if (row && row.bgg_thing_id === null) {
            row.bgg_thing_id = ex.thing_id;
            record(t, ws, { target_type: 'expansion', target_id: row.id, action: 'link_bgg' });
          }
          if (!row) {
            row = {
              id: newId(), game_id, origin: 'bgg', bgg_thing_id: ex.thing_id,
              name: ex.name, year_published: ex.year_published, deleted_at: null,
            };
            t.expansion[row.id] = row;
            record(t, ws, { target_type: 'expansion', target_id: row.id, action: 'create' });
          }
          row.deleted_at = null;
          const pid = opts.project_id;
          if (pid && !t.project_expansion.some((pe) => pe.project_id === pid && pe.expansion_id === row!.id)) {
            t.project_expansion.push({ project_id: pid, expansion_id: row.id });
          }
        }
        record(t, ws, { target_type: 'game', target_id: game_id, action: 'link_bgg' });
        return { status: 'linked' };
      });
    },

    async unlinkBgg(game_id) {
      tx((t, ws) => {
        const g = must(t.game[game_id], 'Spillet');
        g.bgg_thing_id = null;
        g.origin = 'manual';
        record(t, ws, { target_type: 'game', target_id: game_id, action: 'update' });
      });
    },

    async createExpansion(game_id, input) {
      return tx((t, ws) => {
        must(t.game[game_id], 'Spillet');
        const taken = liveExpansionsOfGame(t, game_id).map((e) => e.name);
        const id = newId();
        t.expansion[id] = {
          id, game_id, origin: 'manual', bgg_thing_id: null,
          name: input?.name?.trim() || nextAutoName(AUTO.expansion, taken),
          year_published: null, deleted_at: null,
        };
        record(t, ws, { target_type: 'expansion', target_id: id, action: 'create' });
        const pid = input?.attach_to_project_id;
        if (pid) {
          t.project_expansion.push({ project_id: pid, expansion_id: id });
          record(t, ws, { target_type: 'project_expansion', target_id: id, action: 'attach' });
        }
        return id;
      });
    },

    async updateExpansion(expansion_id, patch) {
      tx((t, ws) => {
        const e = must(t.expansion[expansion_id], 'Utvidelsen');
        if (patch.name !== undefined) {
          if (!patch.name.trim()) throw new CommandError('Navnet kan ikke være tomt');
          e.name = patch.name.trim();
        }
        if (patch.year_published !== undefined) e.year_published = patch.year_published;
        record(t, ws, { target_type: 'expansion', target_id: expansion_id, action: 'update' });
      });
    },

    async deleteExpansion(expansion_id) {
      tx((t, ws) => {
        must(t.expansion[expansion_id], 'Utvidelsen').deleted_at = now();
        record(t, ws, { target_type: 'expansion', target_id: expansion_id, action: 'delete' });
      });
    },

    async restoreExpansion(expansion_id) {
      tx((t, ws) => {
        must(t.expansion[expansion_id], 'Utvidelsen').deleted_at = null;
        record(t, ws, { target_type: 'expansion', target_id: expansion_id, action: 'restore' });
      });
    },

    async attachExpansion(project_id, expansion_id) {
      tx((t, ws) => {
        const p = must(t.project[project_id], 'Prosjektet');
        const e = must(t.expansion[expansion_id], 'Utvidelsen');
        // skjema §6: the expansion must belong to the project's game.
        if (e.game_id !== p.game_id) throw new CommandError('Utvidelsen hører til et annet spill');
        if (t.project_expansion.some((pe) => pe.project_id === project_id && pe.expansion_id === expansion_id)) return;
        t.project_expansion.push({ project_id, expansion_id });
        record(t, ws, { target_type: 'project_expansion', target_id: expansion_id, action: 'attach' });
      });
    },

    async detachExpansion(project_id, expansion_id) {
      tx((t, ws) => {
        t.project_expansion = t.project_expansion.filter(
          (pe) => !(pe.project_id === project_id && pe.expansion_id === expansion_id),
        );
        record(t, ws, { target_type: 'project_expansion', target_id: expansion_id, action: 'detach' });
      });
    },

    // ---------- Miniatyrer ----------
    async createSubject(project_id, input?: SubjectPatch) {
      return tx((t, ws) => {
        must(t.project[project_id], 'Prosjektet');
        const taken = Object.values(t.miniature_subject)
          .filter((s) => s.project_id === project_id && !s.deleted_at)
          .map((s) => s.name);
        return insertSubject(t, ws, {
          project_id,
          expansion_id: input?.expansion_id ?? null,
          name: input?.name?.trim() || nextAutoName(AUTO.subject, taken),
          grouping: input?.grouping ?? 'single',
          physical_count: input?.physical_count ?? 1,
          category_label: input?.category_label ?? null,
        }).id;
      });
    },

    async updateSubject(subject_id, patch) {
      tx((t, ws) => {
        const s = must(t.miniature_subject[subject_id], 'Miniatyren');
        if (patch.name !== undefined) {
          if (!patch.name.trim()) throw new CommandError('Navnet kan ikke være tomt');
          s.name = patch.name.trim();
        }
        if (patch.grouping !== undefined) s.grouping = patch.grouping;
        if (patch.physical_count !== undefined) s.physical_count = patch.physical_count;
        if (patch.expansion_id !== undefined) s.expansion_id = patch.expansion_id;
        if (patch.category_label !== undefined) s.category_label = patch.category_label?.trim() || null;
        normaliseSubject(s);
        record(t, ws, { target_type: 'miniature_subject', target_id: subject_id, action: 'update' });
      });
    },

    async deleteSubject(subject_id) {
      tx((t, ws) => {
        must(t.miniature_subject[subject_id], 'Miniatyren').deleted_at = now();
        record(t, ws, { target_type: 'miniature_subject', target_id: subject_id, action: 'delete' });
      });
    },

    async restoreSubject(subject_id) {
      tx((t, ws) => {
        must(t.miniature_subject[subject_id], 'Miniatyren').deleted_at = null;
        record(t, ws, { target_type: 'miniature_subject', target_id: subject_id, action: 'restore' });
      });
    },

    async setSubjectImage(subject_id, file, filename) {
      const ws = store.snapshot.workspace_id;
      const sf = file ? await storeFile(store, ws, 'source_asset', file) : null;
      tx((t) => {
        const s = must(t.miniature_subject[subject_id], 'Miniatyren');
        if (!sf) {
          s.official_asset_id = null;
        } else {
          // skjema §6 Kilder: a manual upload is a kept source with one asset.
          const taken = Object.values(t.source).filter((x) => !x.deleted_at).map((x) => x.title);
          const source_id = newId();
          const asset_id = newId();
          t.stored_file[sf.id] = sf;
          t.source[source_id] = {
            id: source_id, workspace_id: ws, kind: 'image',
            title: filename?.trim() || nextAutoName(AUTO.image, taken),
            creator: null, url: null, locator: null, analysis_state: 'stored', retention: 'kept',
            created_by_task_id: null, created_at: now(), deleted_at: null,
          };
          t.source_asset[asset_id] = {
            id: asset_id, source_id, position: 0, locator: null, caption: null, file_id: sf.id, deleted_at: null,
          };
          s.official_asset_id = asset_id;
          record(t, ws, { target_type: 'source', target_id: source_id, action: 'create' });
        }
        record(t, ws, { target_type: 'miniature_subject', target_id: subject_id, action: 'update' });
      });
    },

    async addSubjectImages(subject_id, files) {
      if (!files.length) return;
      const ws = store.snapshot.workspace_id;
      const stored: (typeof files[number] & { sf: Awaited<ReturnType<typeof storeFile>> })[] = [];
      for (const f of files) stored.push({ ...f, sf: await storeFile(store, ws, 'source_asset', f.blob) });
      tx((t) => {
        const s = must(t.miniature_subject[subject_id], 'Miniatyren');
        if (s.deleted_at) throw new CommandError('Miniatyren er slettet');
        for (const f of stored) {
          const taken = Object.values(t.source).filter((x) => !x.deleted_at).map((x) => x.title);
          const source_id = newId();
          const asset_id = newId();
          const link_id = newId();
          t.stored_file[f.sf.id] = f.sf;
          t.source[source_id] = {
            id: source_id, workspace_id: ws, kind: 'image', title: f.title?.trim() || nextAutoName(AUTO.image, taken),
            creator: null, url: f.page_url ?? null, locator: null, analysis_state: 'stored', retention: 'kept',
            created_by_task_id: null, created_at: now(), deleted_at: null,
          };
          t.source_asset[asset_id] = { id: asset_id, source_id, position: 0, locator: null, caption: null, file_id: f.sf.id, deleted_at: null };
          t.source_link[link_id] = { id: link_id, source_id, target_type: 'subject', target_id: subject_id, use: 'visual_reference', layer_id: null, deleted_at: null };
          if (!s.official_asset_id) s.official_asset_id = asset_id;
          record(t, ws, { target_type: 'source', target_id: source_id, action: 'create' });
          record(t, ws, { target_type: 'source_link', target_id: link_id, action: 'attach' });
        }
        record(t, ws, { target_type: 'miniature_subject', target_id: subject_id, action: 'update' });
      });
    },

    async attachWebImages(subject_id, images, cover_image_url) {
      if (!images.length) throw new CommandError('Velg minst ett bilde');
      const files = await downloadImages(store, deps.fetchImage, images);
      tx((t, ws) => {
        const assets = attachImages(t, ws, subject_id, images, files, null, (tt, id, a) => record(t, ws, { target_type: tt, target_id: id, action: a }));
        if (cover_image_url && assets[cover_image_url]) {
          setCover(t, subject_id, assets[cover_image_url]!, (tt, id, a) => record(t, ws, { target_type: tt, target_id: id, action: a }));
          record(t, ws, { target_type: 'miniature_subject', target_id: subject_id, action: 'update' });
        }
      });
    },

    async saveVideoSource(subject_id, video) {
      if (!/^https:\/\/(www\.)?youtube\.com\/watch\?v=/.test(video.url)) throw new CommandError('Bare YouTube-videoer kan lagres her');
      tx((t, ws) => {
        const s = must(t.miniature_subject[subject_id], 'Miniatyren');
        if (s.deleted_at) throw new CommandError('Miniatyren er slettet');
        const log = (tt: Parameters<typeof record>[2]['target_type'], id: Id, a: Parameters<typeof record>[2]['action']) => record(t, ws, { target_type: tt, target_id: id, action: a });
        const source_id = sourceFor(t, ws, { url: video.url, title: video.title, creator: video.channel, kind: 'video' }, null, log);
        t.source[source_id]!.kind = 'video';
        const linked = Object.values(t.source_link).some((l) => !l.deleted_at && l.source_id === source_id && l.target_type === 'subject' && l.target_id === subject_id);
        if (linked) return;
        const id = newId();
        t.source_link[id] = { id, source_id, target_type: 'subject', target_id: subject_id, use: 'method', layer_id: null, deleted_at: null };
        log('source_link', id, 'attach');
      });
    },

    async saveGuideSource(subject_id, guide) {
      if (!/^https?:\/\//.test(guide.url)) throw new CommandError('Guiden mangler en nettadresse');
      tx((t, ws) => {
        const s = must(t.miniature_subject[subject_id], 'Miniatyren');
        if (s.deleted_at) throw new CommandError('Miniatyren er slettet');
        const log = (tt: Parameters<typeof record>[2]['target_type'], id: Id, a: Parameters<typeof record>[2]['action']) => record(t, ws, { target_type: tt, target_id: id, action: a });
        const source_id = sourceFor(t, ws, { url: guide.url, title: guide.title, creator: guide.site, kind: 'article' }, null, log);
        const src = t.source[source_id]!;
        if (src.kind === 'article') src.kind = 'guide';
        const linked = Object.values(t.source_link).some((l) => !l.deleted_at && l.source_id === source_id && l.target_type === 'subject' && l.target_id === subject_id && l.use === 'method');
        if (linked) return;
        const id = newId();
        t.source_link[id] = { id, source_id, target_type: 'subject', target_id: subject_id, use: 'method', layer_id: null, deleted_at: null };
        log('source_link', id, 'attach');
      });
    },

    async tagSource(subject_id, page, on) {
      if (!/^https?:\/\//.test(page.url)) throw new CommandError('Bare nettsider kan merkes');
      tx((t, ws) => {
        const s = must(t.miniature_subject[subject_id], 'Miniatyren');
        if (s.deleted_at) throw new CommandError('Miniatyren er slettet');
        const log = (tt: Parameters<typeof record>[2]['target_type'], id: Id, a: Parameters<typeof record>[2]['action']) => record(t, ws, { target_type: tt, target_id: id, action: a });
        const existing = Object.values(t.source).find((x) => !x.deleted_at && x.url === page.url);
        const links = existing ? Object.values(t.source_link).filter((l) => !l.deleted_at && l.source_id === existing.id && l.target_type === 'subject' && l.target_id === subject_id && l.use === 'evidence') : [];
        if (!on) {
          for (const l of links) { l.deleted_at = now(); log('source_link', l.id, 'detach'); }
          return;
        }
        if (links.length) {
          // Confirming the agent's suggestion («Trolig figuren») makes it the user's own tag.
          for (const l of links.filter((x) => x.suggested_by_task_id)) {
            l.suggested_by_task_id = null;
            log('source_link', l.id, 'update');
          }
          if (existing && existing.retention !== 'kept') existing.retention = 'kept';
          return;
        }
        // Tagging is the user's choice to keep the page (a draft found by the agent becomes kept).
        const source_id = sourceFor(t, ws, { url: page.url, title: page.title || page.url, creator: null, kind: 'article' }, null, log);
        const id = newId();
        t.source_link[id] = { id, source_id, target_type: 'subject', target_id: subject_id, use: 'evidence', layer_id: null, deleted_at: null };
        log('source_link', id, 'attach');
      });
    },

    async confirmIdentity(subject_id) {
      tx((t, ws) => {
        const s = must(t.miniature_subject[subject_id], 'Miniatyren');
        if (!s.identity) throw new CommandError('Miniatyren er ikke identifisert');
        s.identity = { ...s.identity, status: 'confirmed', updated_at: now() };
        record(t, ws, { target_type: 'miniature_subject', target_id: subject_id, action: 'update' });
      });
    },

    async rejectIdentity(subject_id) {
      tx((t, ws) => {
        const s = must(t.miniature_subject[subject_id], 'Miniatyren');
        if (!s.identity) return;
        const wrong = { official_name: s.identity.official_name, image_urls: s.identity.images.map((i) => i.image_url).slice(0, 3) };
        s.identity_rejected = [...(s.identity_rejected ?? []), wrong].slice(-5);
        s.identity = null;
        record(t, ws, { target_type: 'miniature_subject', target_id: subject_id, action: 'update' });
      });
    },

    async setSubjectCover(subject_id, asset_id) {
      tx((t, ws) => {
        must(t.miniature_subject[subject_id], 'Miniatyren');
        if (asset_id && (!t.source_asset[asset_id] || t.source_asset[asset_id]!.deleted_at)) throw new CommandError('Bildet finnes ikke');
        setCover(t, subject_id, asset_id, (tt, id, a) => record(t, ws, { target_type: tt, target_id: id, action: a }));
        record(t, ws, { target_type: 'miniature_subject', target_id: subject_id, action: 'update' });
      });
    },

    async detachSubjectImage(subject_id, asset_id) {
      tx((t, ws) => {
        const s = must(t.miniature_subject[subject_id], 'Miniatyren');
        const links = Object.values(t.source_link).filter((l) => !l.deleted_at && l.target_type === 'subject' && l.target_id === subject_id && l.use === 'visual_reference');
        for (const l of links) {
          const before = t.source_link_asset.filter((x) => x.link_id === l.id);
          if (!before.some((x) => x.source_asset_id === asset_id)) continue;
          t.source_link_asset = t.source_link_asset.filter((x) => !(x.link_id === l.id && x.source_asset_id === asset_id));
          // A link without assets would show the whole source, so it is removed too.
          if (before.length === 1) l.deleted_at = now();
          record(t, ws, { target_type: 'source_link', target_id: l.id, action: 'detach' });
        }
        if (s.official_asset_id === asset_id) {
          s.official_asset_id = null;
          record(t, ws, { target_type: 'miniature_subject', target_id: subject_id, action: 'update' });
        }
      });
    },

    // ---------- Palett ----------
    async addPaletteEntry(subject_id, product_id, input) {
      return tx((t, ws) => {
        const s = must(t.miniature_subject[subject_id], 'Miniatyren');
        must(t.paint_product[product_id], 'Malingen');
        const id = insertPaletteEntry(t, ws, {
          project_id: s.project_id, subject_id, product_id, role_label: input?.role_label?.trim() || null, note: input?.part?.trim() || null,
        });
        const p = t.project[s.project_id];
        if (p) p.content_revision++;
        return id;
      });
    },

    async updatePaletteEntry(entry_id, patch) {
      tx((t, ws) => {
        const e = must(t.palette_entry[entry_id], 'Palettraden');
        if (patch.role_label !== undefined) e.role_label = patch.role_label?.trim() || null;
        if (patch.part !== undefined) e.note = patch.part?.trim() || null;
        const p = t.project[e.project_id];
        if (p) p.content_revision++;
        record(t, ws, { target_type: 'palette_entry', target_id: entry_id, action: 'update' });
      });
    },

    async removePaletteEntry(entry_id) {
      tx((t, ws) => {
        const e = must(t.palette_entry[entry_id], 'Palettraden');
        e.deleted_at = now();
        const p = t.project[e.project_id];
        if (p) p.content_revision++;
        record(t, ws, { target_type: 'palette_entry', target_id: entry_id, action: 'delete' });
      });
    },

    // ---------- Filer ----------
    async getFileUrl(file_id) {
      const cached = urlCache.get(file_id);
      if (cached) return cached;
      const f = store.getTables().stored_file[file_id];
      if (!f || f.deleted_at) return null;
      const blob = await blobs.getBlob(f.storage_key);
      if (!blob) return null;
      const url = URL.createObjectURL(blob);
      urlCache.set(file_id, url);
      return url;
    },

    async storeImage(file) {
      if (!/^image\/(jpeg|png|webp|gif)/.test(file.type)) throw new CommandError('Velg et bilde (JPEG, PNG, WebP eller GIF)');
      const sf = await storeFile(store, store.snapshot.workspace_id, 'import', file);
      tx((t) => { t.stored_file[sf.id] = sf; });
      return sf.id;
    },

    async resetToSampleData() {
      // Snapshot of the data folder first, so even this can be undone from backups/.
      await blobs.backup?.('before-reset');
      const state = await buildSampleData(blobs);
      // The paint collection is the user's own, not sample data: it stays (paints from the old sample data do not).
      const old = store.getTables();
      const samples = new Set(sampleProducts(old).map((p) => p.id));
      const ws = state.workspace_id;
      for (const p of Object.values(old.paint_product)) {
        if (samples.has(p.id)) continue;
        state.tables.paint_product[p.id] = { ...p, workspace_id: ws };
      }
      state.tables.inventory_entry = old.inventory_entry
        .filter((e) => state.tables.paint_product[e.product_id])
        .map((e) => ({ ...e, workspace_id: ws }));
      // The shopping list belongs to the collection; links to the old projects go.
      for (const n of Object.values(old.shopping_need)) {
        if (state.tables.paint_product[n.product_id]) state.tables.shopping_need[n.id] = { ...n, workspace_id: ws };
      }
      state.tables.shopping_need_project = old.shopping_need_project
        .filter((l) => state.tables.shopping_need[l.need_id] && state.tables.project[l.project_id]);
      // Their history comes along too (it also tells them apart from sample paints).
      for (const r of Object.values(old.change_record)) {
        if (state.tables.paint_product[r.target_id]) state.tables.change_record[r.id] = { ...r, workspace_id: ws };
      }
      urlCache.forEach((u) => URL.revokeObjectURL(u));
      urlCache.clear();
      store.replace(state);
    },
  };
  return commands;
}
