/** The agent's commands: what it may write on its own (drafts, proposals and the task's log), always inside the task's scope. R-5: moved from research-commands.ts. */
import { newId, now } from '../domain/ids';
import type { CatalogSubjectPayload, NormalisedProposal } from '../domain/agent';
import type { AgentCommands, ProposalWrite } from '../domain/research';
import type { ResearchProposal } from '../domain/types';
import type { Store } from './store';
import { addSourceLayers, sourceBelongsTo } from './images-tx';
import { must, recordBy } from './tx-helpers';
import type { Who } from './tx-helpers';
import { libraryMayWrite } from './research-library';
import { duplicateMiniature, checkScope } from './research-scope';

export function createAgentCommands(store: Store): AgentCommands {
  const tx = store.transaction.bind(store);
  return {
    addAssistantMessage(task_id, body, model_id, trace) {
      return tx((t) => {
        must(t.research_task[task_id], 'Oppgaven');
        const id = newId();
        t.research_message[id] = { id, task_id, role: 'assistant', body, created_at: now(), model_id, ...(trace?.length ? { trace } : {}) };
        return id;
      });
    },

    addSystemMessage(task_id, body) {
      return tx((t) => {
        const id = newId();
        t.research_message[id] = { id, task_id, role: 'system', body, created_at: now() };
        return id;
      });
    },

    writeProposal(task_id, p: NormalisedProposal, provider, model_id): ProposalWrite {
      try {
        return tx((t) => {
          const scope = checkScope(t, task_id, p);
          const ts = now();
          if (scope.result_type === 'catalog_subject' && !p.update_of) {
            const dup = duplicateMiniature(t, task_id, p.payload as CatalogSubjectPayload);
            if (dup) throw new Error(dup);
          }
          if (p.update_of) {
            // update_proposal: only the agent's own pending draft on the same task.
            const existing = Object.values(t.research_proposal).find((x) => x.task_id === task_id && x.ref === p.update_of);
            if (!existing) throw new Error(`Fant ikke utkastet ${p.update_of} på denne oppgaven`);
            if (existing.decision !== 'pending') throw new Error(`Utkastet ${p.update_of} er allerede behandlet`);
            Object.assign(existing, {
              result_type: scope.result_type, payload: p.payload, evidence: p.evidence, uncertainty: p.uncertainty,
              base_version_id: scope.base_version_id, provider, model_id, updated_at: ts, last_error: null,
            } satisfies Partial<ResearchProposal>);
            return { ok: true as const, id: existing.id, ref: existing.ref, updated: true };
          }
          const n = Object.values(t.research_proposal).filter((x) => x.task_id === task_id).length + 1;
          const id = newId();
          t.research_proposal[id] = {
            id, task_id, result_type: scope.result_type, payload: p.payload, evidence: p.evidence,
            uncertainty: p.uncertainty, decision: 'pending', base_version_id: scope.base_version_id,
            provider, model_id, created_at: ts, updated_at: ts, ref: `F${n}`, last_error: null,
          };
          return { ok: true as const, id, ref: `F${n}`, updated: false };
        });
      } catch (e) {
        return { ok: false, reason: e instanceof Error ? e.message : String(e) };
      }
    },

    recordSources(task_id, pages, read) {
      if (!pages.length && !read.length) return [];
      return tx((t, ws) => {
        const created: string[] = [];
        for (const pg of pages) {
          if (Object.values(t.source).some((x) => !x.deleted_at && x.url === pg.url)) continue;
          const id = newId();
          t.source[id] = {
            id, workspace_id: ws, kind: 'article', title: pg.title, creator: pg.author ?? pg.site, url: pg.url, locator: null,
            analysis_state: 'stored', retention: 'draft', created_by_task_id: task_id, created_at: now(), deleted_at: null,
            ...(pg.language ? { language: pg.language } : {}),
          };
          recordBy(t, ws, 'source', id, 'create', { initiated_by: 'agent', task_id });
          created.push(pg.title);
        }
        const scope = t.task_scope[task_id];
        if (scope?.area_kind === 'new_knowledge') addSourceLayers(t, read.filter((r) => libraryMayWrite(t, task_id, r.url)));
        else addSourceLayers(t, read, scope?.work_project_id ?? undefined);
        return created;
      });
    },

    recordIdentity(task_id, subject_id, identity) {
      return tx((t, ws) => {
        const s = t.miniature_subject[subject_id];
        const project_id = t.task_scope[task_id]?.work_project_id;
        // Only a miniature in the task's own project (open zone), and never over what the user confirmed.
        if (!s || s.deleted_at || !project_id || s.project_id !== project_id) return null;
        if (s.identity?.status === 'confirmed') return null;
        const name = identity.official_name ?? s.name;
        const wrong = (s.identity_rejected ?? []).some((r) => (r.official_name && identity.official_name && r.official_name.trim().toLowerCase() === identity.official_name.trim().toLowerCase())
          || identity.images.some((i) => r.image_urls.includes(i.image_url)));
        if (wrong) return null;
        s.identity = { ...structuredClone(identity), status: 'proposed', found_by_task_id: task_id, updated_at: now() };
        recordBy(t, ws, 'miniature_subject', subject_id, 'update', { initiated_by: 'agent', task_id });
        return name;
      });
    },

    recordGameSources(task_id, sources, subjectRefs) {
      if (!sources.length) return { sources: 0, links: 0 };
      return tx((t, ws) => {
        const project_id = t.task_scope[task_id]?.work_project_id;
        if (!project_id) return { sources: 0, links: 0 };
        const who: Who = { initiated_by: 'agent', task_id };
        let saved = 0;
        let links = 0;
        for (const g of sources) {
          if (!/^https?:\/\//.test(g.url)) continue;
          let src = Object.values(t.source).find((x) => !x.deleted_at && x.url === g.url);
          if (!src) {
            // Also pages only seen in a search (Reddit, Instagram …): kept as drafts so the next run finds them.
            const id = newId();
            src = { id, workspace_id: ws, kind: g.role === 'guide' ? 'guide' : 'article', title: g.title, creator: null, url: g.url, locator: null,
              analysis_state: 'stored', retention: 'draft', created_by_task_id: task_id, created_at: now(), deleted_at: null };
            t.source[id] = src;
            recordBy(t, ws, 'source', id, 'create', who);
            saved++;
          }
          // A page shared with another game may get a link, but its content is left alone (grunnregel 1 for agentens frihet).
          if (sourceBelongsTo(t, src.id, project_id)) {
            if (g.role !== 'other' || !src.role) src.role = g.role;
            if (g.summary) addSourceLayers(t, [{ url: src.url!, title: src.title, site: '', language: null, summary: g.summary, original_excerpt: null }], project_id);
          }
          for (const ref of g.shows) {
            const subject_id = subjectRefs[ref];
            const s = subject_id ? t.miniature_subject[subject_id] : undefined;
            if (!s || s.deleted_at || s.project_id !== project_id) continue;
            // An existing link (the user's tag, or an earlier suggestion) is left as it is; a removed one is not suggested again.
            const before = Object.values(t.source_link).filter((l) => l.source_id === src!.id && l.target_type === 'subject' && l.target_id === s.id && l.use === 'evidence');
            if (before.length) continue;
            const id = newId();
            t.source_link[id] = { id, source_id: src.id, target_type: 'subject', target_id: s.id, use: 'evidence', layer_id: null, deleted_at: null, suggested_by_task_id: task_id };
            recordBy(t, ws, 'source_link', id, 'attach', who);
            links++;
          }
        }
        return { sources: saved, links };
      });
    },

    recordContext(task_id, refs) {
      tx((t) => {
        const ts = now();
        for (const r of refs) {
          const id = newId();
          t.context_ref[id] = { id, task_id, ...r, captured_at: ts };
        }
      });
    },
  };
}
