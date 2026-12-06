/** What the model returns, checked for shape: proposals and identifications (datamodell v3 §13). R-5: moved from agent.ts. */
import type { Evidence, Grouping, Id, MaterialRole, PaintChoice, SubjectIdentity } from './types';
import { hostOf } from '../../shared/url.ts';
import type { ProductRef, PaletteItem, SourceRef, KnowledgeImage, ReferenceImage, SourceRead, GuideRef, VideoRef, PlanElementPayload, RawProposal, NormalisedProposal, TechniqueStepPayload, KnowledgeComparison, TechniquePayload, RecipePayload, SubjectFields, CatalogOp } from './agent';

export const ROLES: MaterialRole[] = ['base', 'shade', 'layer', 'highlight', 'wash', 'glaze', 'mix', 'other'];

export const EVIDENCE: Evidence[] = ['documented', 'synthesized', 'unresolved'];

/**
 * Turns one model proposal into a typed payload, or explains why it cannot.
 * `subjectRefs` maps the short refs shown to the model (M1, M2 …) to subject ids.
 */
export function normaliseProposal(raw: RawProposal, subjectRefs: Record<string, Id>, techniqueRefs: Record<string, Id> = {}):
  { ok: true; value: NormalisedProposal } | { ok: false; reason: string } {
  const o = obj(raw.payload);
  const common = {
    update_of: typeof raw.update_of === 'string' && raw.update_of.trim() ? raw.update_of.trim() : null,
    evidence: (EVIDENCE as string[]).includes(String(raw.evidence)) ? (raw.evidence as Evidence) : 'synthesized' as Evidence,
    uncertainty: arr(raw.uncertainty).flatMap((u) => {
      const x = obj(u);
      const reason = str(x.reason);
      return reason ? [{ path: str(x.path) || '', reason }] : [];
    }),
  };

  if (raw.type === 'technique' || raw.type === 'recipe') {
    const name = str(o.name).trim();
    if (!name) return { ok: false, reason: `${raw.type === 'technique' ? 'Teknikken' : 'Oppskriften'} mangler navn` };
    const text = (v: unknown, max = 2000) => str(v).trim().slice(0, max) || null;
    const list = (v: unknown, max = 40) => arr(v).map((x) => str(x).trim()).filter(Boolean).slice(0, max);
    const sources = sourceRefs(o.sources);
    const read = sourcesRead(o.sources_read);
    const comparison = knowledgeComparison(o.comparison, sources);
    const images = knowledgeImages(o.images);
    if (raw.type === 'technique') {
      const steps = arr(o.steps).flatMap((x): TechniqueStepPayload[] => {
        const st = obj(x);
        const title = str(st.title).trim().slice(0, 200);
        const instruction = str(st.instruction).trim().slice(0, 2000);
        if (!title && !instruction) return [];
        return [{ title, instruction, basis: st.basis === 'documented' || st.basis === 'synthesized' ? st.basis : null }];
      }).slice(0, 40);
      const payload: TechniquePayload = {
        name: name.slice(0, 200), tags: list(o.tags, 12), desired_result: text(o.desired_result), use_area: text(o.use_area),
        materials: list(o.materials), variants: text(o.variants), risk_note: text(o.risk_note), steps, note: text(o.note),
        sources, ...(read.length ? { sources_read: read } : {}), ...(comparison ? { comparison } : {}), ...(images.length ? { images } : {}),
      };
      return { ok: true, value: { ...common, result_type: 'technique', payload } };
    }
    const paints = arr(o.paints).flatMap((x) => {
      const pe = obj(x);
      const product = productRef(typeof x === 'string' ? x : pe.product ?? pe);
      if (!product) return [];
      return [{ product, role: (ROLES as string[]).includes(String(pe.role)) ? pe.role as MaterialRole : null, note: text(pe.note, 400) }];
    }).slice(0, 40);
    if (!paints.length) return { ok: false, reason: `Oppskriften «${name}» har ingen malinger` };
    const steps = arr(o.steps).flatMap((x) => {
      const st = obj(x);
      const instruction = str(st.instruction).trim().slice(0, 2000);
      if (!instruction) return [];
      // The model numbers the paints from 1, as shown in the prompt.
      const idx = [...new Set(arr(st.paints).map((n) => Math.round(Number(n)) - 1).filter((n) => Number.isInteger(n) && n >= 0 && n < paints.length))];
      const ref = str(st.technique).trim();
      return [{ instruction, paints: idx, technique_id: techniqueRefs[ref] ?? techniqueRefs[ref.toUpperCase()] ?? null }];
    }).slice(0, 40);
    const payload: RecipePayload = {
      name: name.slice(0, 200), tags: list(o.tags, 12), effect: text(o.effect), note: text(o.note), paints, steps,
      sources, ...(read.length ? { sources_read: read } : {}), ...(comparison ? { comparison } : {}), ...(images.length ? { images } : {}),
      paint_choice: paintChoice(o.paint_choice),
    };
    return { ok: true, value: { ...common, result_type: 'recipe', payload } };
  }

  if (raw.type === 'catalog_change') {
    const ref = (v: unknown): Id | null => {
      const r = str(v).trim();
      return subjectRefs[r] ?? subjectRefs[r.toUpperCase()] ?? null;
    };
    const fields = (v: unknown): SubjectFields => {
      const f = obj(v);
      const out: SubjectFields = {};
      if (str(f.name).trim()) out.name = str(f.name).trim();
      if (f.grouping === 'single' || f.grouping === 'group') out.grouping = f.grouping;
      if (f.physical_count !== undefined && Number.isFinite(Number(f.physical_count))) out.physical_count = Math.max(1, Math.round(Number(f.physical_count)));
      if ('expansion_name' in f) out.expansion_name = str(f.expansion_name).trim() || null;
      if ('category_label' in f) out.category_label = str(f.category_label).trim() || null;
      if (out.physical_count && out.physical_count > 1 && !out.grouping) out.grouping = 'group';
      return out;
    };
    const named = (v: unknown) => {
      const f = fields(v);
      return f.name ? [{ ...f, name: f.name }] : [];
    };
    const operations: CatalogOp[] = [];
    for (const raw2 of arr(o.operations)) {
      const op = obj(raw2);
      if (op.op === 'update') {
        const id = ref(op.subject);
        if (!id) return { ok: false, reason: `Endringen viser til en ukjent miniatyr (${str(op.subject) || 'ingen'})` };
        operations.push({ op: 'update', subject_id: id, set: fields(op.set) });
      } else if (op.op === 'delete') {
        const id = ref(op.subject);
        if (!id) return { ok: false, reason: `Slettingen viser til en ukjent miniatyr (${str(op.subject) || 'ingen'})` };
        operations.push({ op: 'delete', subject_id: id });
      } else if (op.op === 'split') {
        const id = ref(op.subject);
        const into = arr(op.into).flatMap(named);
        if (!id || into.length < 2) return { ok: false, reason: 'En deling må vise til en miniatyr og ha minst to nye grupper med navn' };
        operations.push({ op: 'split', subject_id: id, into });
      } else if (op.op === 'merge') {
        const ids = arr(op.subjects).map(ref);
        const into = named(op.into)[0];
        if (ids.length < 2 || ids.some((x) => !x) || !into) return { ok: false, reason: 'En sammenslåing må vise til minst to kjente miniatyrer og ha et navn' };
        operations.push({ op: 'merge', subject_ids: ids as Id[], into });
      } else if (op.op === 'create') {
        const f = named(op.fields ?? op)[0];
        if (f) operations.push({ op: 'create', fields: f });
      }
    }
    if (!operations.length) return { ok: false, reason: 'Endringsforslaget har ingen gyldige operasjoner' };
    return { ok: true, value: { ...common, result_type: 'catalog_change', payload: { operations, note: str(o.note).trim() || null } } };
  }

  if (raw.type === 'catalog_subject') {
    const name = str(o.name).trim();
    if (!name) return { ok: false, reason: 'Miniatyrforslaget mangler navn' };
    const grouping: Grouping = o.grouping === 'group' ? 'group' : 'single';
    const count = Math.max(1, Math.round(Number(o.physical_count) || 1));
    return {
      ok: true,
      value: {
        ...common,
        result_type: 'catalog_subject',
        payload: {
          name,
          grouping,
          physical_count: grouping === 'single' ? 1 : count,
          expansion_name: str(o.expansion_name).trim() || null,
          category_label: str(o.category_label).trim() || null,
          count_basis: basis(o.count_basis),
          grouping_basis: basis(o.grouping_basis),
          note: str(o.note).trim() || null,
          sources: sourceRefs(o.sources),
          ...(normaliseIdentity(o.identity) ? { identity: normaliseIdentity(o.identity) } : {}),
          ...(arr(o.shown_on).length ? { shown_on: [...new Set(arr(o.shown_on).map(str).filter((u) => /^https?:\/\//.test(u)))].slice(0, 20) } : {}),
        },
      },
    };
  }

  if (raw.type === 'paint_plan') {
    const ref = str(o.subject).trim();
    const subject_id = subjectRefs[ref] ?? subjectRefs[ref.toUpperCase()];
    if (!subject_id) return { ok: false, reason: `Maleplanen viser til en ukjent miniatyr (${ref || 'ingen'})` };
    const elements: PlanElementPayload[] = arr(o.elements).map((e, i) => {
      const eo = obj(e);
      return {
        kind: eo.kind === 'operation' ? 'operation' : 'part',
        name: str(eo.name).trim() || `Del ${i + 1}`,
        steps: arr(eo.steps).map((s) => {
          const so = obj(s);
          const mixO = so.mix ? obj(so.mix) : null;
          const mixComponents = mixO ? arr(mixO.components).flatMap((c) => {
            const co = obj(c);
            const product = productRef(co.product);
            return product ? [{ product, parts: Math.max(1, Math.round(Number(co.parts) || 1)) }] : [];
          }) : [];
          return {
            instruction: str(so.instruction).trim(),
            materials: arr(so.materials).flatMap((m) => {
              const mo = obj(m);
              const product = productRef(mo.product);
              if (!product) return [];
              const role = (ROLES as string[]).includes(str(mo.role)) ? (mo.role as MaterialRole) : 'other';
              return [{ product, role, role_label: str(mo.role_label).trim() || null }];
            }),
            mix: mixComponents.length >= 2 ? { label: str(mixO!.label).trim() || null, components: mixComponents } : null,
          };
        }),
      };
    });
    if (!elements.length) return { ok: false, reason: 'Maleplanen har ingen deler' };
    const palette: PaletteItem[] = arr(o.palette).flatMap((x) => {
      const po = obj(x);
      const product = productRef(po.product);
      return product ? [{ product, role_label: str(po.role_label).trim() || null, part: str(po.part).trim() || null }] : [];
    });
    return { ok: true, value: { ...common, result_type: 'paint_plan', payload: {
      subject_id, elements, note: str(o.note).trim() || null, sources: sourceRefs(o.sources),
      summary: str(o.summary).trim() || null, palette, sources_read: sourcesRead(o.sources_read),
      paint_choice: paintChoice(o.paint_choice),
    } } };
  }

  if (raw.type === 'reference_selection') {
    const ref = str(o.subject).trim();
    const subject_id = subjectRefs[ref] ?? subjectRefs[ref.toUpperCase()];
    if (!subject_id) return { ok: false, reason: `Bildeutvalget viser til en ukjent miniatyr (${ref || 'ingen'})` };
    const images: ReferenceImage[] = arr(o.images).flatMap((i) => {
      const io = obj(i);
      const image_url = str(io.image_url).trim();
      const page_url = str(io.page_url).trim();
      if (!/^https?:\/\//.test(image_url) || !/^https?:\/\//.test(page_url)) return [];
      return [{
        image_url, page_url,
        page_title: str(io.page_title).trim() || page_url,
        site: str(io.site).trim() || hostOf(page_url),
        creator: str(io.creator).trim() || null,
        caption: str(io.caption).trim() || null,
        kind: (['concept_art', 'official', 'painted', 'other'] as const).find((k) => k === io.kind) ?? null,
        confidence: (['high', 'medium', 'low'] as const).find((k) => k === io.confidence) ?? null,
        reason: str(io.reason).trim() || null,
        original_text: str(io.original_text).trim() || null,
        page_language: str(io.page_language).trim() || null,
        thumbnail_url: /^https?:\/\//.test(str(io.thumbnail_url)) ? str(io.thumbnail_url) : null,
      }];
    });
    const videos = videoRefs(o.videos);
    const guides = guideRefs(o.guides);
    if (!images.length && !videos.length && !guides.length) return { ok: false, reason: 'Bildeutvalget har ingen gyldige bilder' };
    const sources_read = sourcesRead(o.sources_read);
    return { ok: true, value: { ...common, result_type: 'reference_selection', payload: { subject_id, images, note: str(o.note).trim() || null, sources_read, videos, guides } } };
  }

  return { ok: false, reason: `Ukjent forslagstype (${String(raw.type)})` };
}

// ---------- små hjelpere ----------

export function guideRefs(v: unknown): GuideRef[] {
  return arr(v).flatMap((x) => {
    const o = obj(x);
    const url = str(o.url).trim();
    if (!/^https?:\/\//.test(url)) return [];
    return [{
      url, title: str(o.title).trim() || url, site: str(o.site).trim() || hostOf(url), read: o.read === true, why: str(o.why).trim() || null,
      paints: arr(o.paints).map((p) => str(p).trim()).filter(Boolean).slice(0, 20), language: str(o.language).trim() || null,
    }];
  }).slice(0, 8);
}

/** The identification from an image hunt's final event, checked for shape (the server has checked the sources). */
export function normaliseIdentity(v: unknown): SubjectIdentity | null {
  if (!v || typeof v !== 'object') return null;
  const o = obj(v);
  const s = (x: unknown, n: number) => str(x).trim().slice(0, n) || null;
  const http = (x: unknown) => /^https?:\/\//.test(str(x));
  const images = arr(o.images).flatMap((x) => {
    const i = obj(x);
    if (!http(i.image_url) || !http(i.page_url)) return [];
    return [{
      image_url: str(i.image_url), page_url: str(i.page_url), page_title: s(i.page_title, 200), site: s(i.site, 120),
      kind: i.kind === 'concept_art' ? 'concept_art' as const : i.kind === 'render' ? 'render' as const : 'official' as const,
      thumbnail_url: http(i.thumbnail_url) ? str(i.thumbnail_url) : null,
    }];
  }).slice(0, 3);
  const id: SubjectIdentity = {
    official_name: s(o.official_name, 160), aliases: arr(o.aliases).map((a) => str(a).trim().slice(0, 120)).filter(Boolean).slice(0, 8),
    edition: s(o.edition, 200), faction: s(o.faction, 160), description: s(o.description, 800), images, painter: s(o.painter, 120),
    confidence: (['high', 'medium', 'low'] as const).find((c) => c === o.confidence) ?? null, why: s(o.why, 600),
    sources: arr(o.sources).flatMap((x) => { const q = obj(x); return http(q.url) ? [{ url: str(q.url), title: str(q.title).trim() || str(q.url) }] : []; }).slice(0, 10),
  };
  return id.official_name || id.description || id.images.length ? id : null;
}

export function videoRefs(v: unknown): VideoRef[] {
  return arr(v).flatMap((x) => {
    const o = obj(x);
    const url = str(o.url).trim();
    const video_id = str(o.video_id).trim();
    const title = str(o.title).trim();
    if (!/^https:\/\/(www\.)?youtube\.com\/watch\?v=[A-Za-z0-9_-]{11}$/.test(url) || !video_id || !title) return [];
    const thumb = str(o.thumbnail_url).trim();
    return [{ url, video_id, title, channel: str(o.channel).trim() || null, thumbnail_url: /^https?:\/\//.test(thumb) ? thumb : null, why: str(o.why).trim() || null }];
  }).slice(0, 8);
}

export function obj(v: unknown): Record<string, unknown> {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

export function arr(v: unknown): unknown[] {
  return Array.isArray(v) ? v : [];
}

export function str(v: unknown): string {
  return typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '';
}

export function sourcesRead(v: unknown): SourceRead[] {
  return arr(v).flatMap((x) => {
    const so = obj(x);
    const url = str(so.url).trim();
    if (!/^https?:\/\//.test(url)) return [];
    return [{ url, title: str(so.title).trim() || url, site: str(so.site).trim() || hostOf(url), language: str(so.language).trim() || null,
      summary: str(so.summary).trim() || null, original_excerpt: str(so.original_excerpt).trim() || null }];
  });
}

export function knowledgeImages(v: unknown): KnowledgeImage[] {
  return arr(v).flatMap((x) => {
    const o = obj(x);
    const image_url = str(o.image_url).trim();
    const page_url = str(o.page_url).trim();
    if (!/^https?:\/\//.test(image_url) || !/^https?:\/\//.test(page_url)) return [];
    const thumb = str(o.thumbnail_url).trim();
    return [{ image_url, thumbnail_url: /^https?:\/\//.test(thumb) ? thumb : null, page_url, page_title: str(o.page_title).trim() || hostOf(page_url),
      site: str(o.site).trim() || hostOf(page_url), caption: str(o.caption).trim().slice(0, 300) || null }];
  }).slice(0, 12);
}

export function paintChoice(v: unknown): Exclude<PaintChoice, 'both'> | null {
  return v === 'owned' || v === 'best' ? v : null;
}

/** Variants may only point to sources in the draft. Exactly one variant is the starting point. */
export function knowledgeComparison(v: unknown, sources: SourceRef[]): KnowledgeComparison | null {
  const o = obj(v);
  const key = (u: string) => u.trim().replace(/\/+$/, '').replace(/^https?:\/\/(www\.)?/, '').toLowerCase();
  const known = new Map(sources.map((s) => [key(s.url), s.url]));
  const variants = arr(o.variants).flatMap((x) => {
    const vo = obj(x);
    const label = str(vo.label).trim().slice(0, 120);
    const description = str(vo.description).trim().slice(0, 1000);
    if (!label && !description) return [];
    const urls = [...new Set(arr(vo.sources).map((u) => known.get(key(str(u)))).filter((u): u is string => !!u))];
    return [{ label: label || description.slice(0, 40), description, sources: urls, primary: vo.primary === true }];
  }).slice(0, 6);
  const common = str(o.common).trim().slice(0, 1500) || null;
  if (!variants.length && !common) return null;
  const first = Math.max(0, variants.findIndex((x) => x.primary));
  variants.forEach((x, i) => { x.primary = i === first; });
  return { common, variants };
}

export function sourceRefs(v: unknown): SourceRef[] {
  return arr(v).flatMap((x) => {
    const o = obj(x);
    const url = str(o.url).trim();
    if (!/^https?:\/\//.test(url)) return [];
    return [{ url, title: str(o.title).trim() || url, author: str(o.author).trim() || null, opened: o.opened === true, ...(o.via === 'uib' ? { via: 'uib' as const } : {}) }];
  });
}

export function basis(v: unknown): 'documented' | 'inferred' | null {
  return v === 'documented' || v === 'inferred' ? v : null;
}

export function productRef(v: unknown): ProductRef | null {
  if (typeof v === 'string' && v.trim()) return { manufacturer: null, range: null, name: v.trim() };
  const o = obj(v);
  const name = str(o.name).trim();
  if (!name) return null;
  const hex = str(o.hex).trim();
  return { manufacturer: str(o.manufacturer).trim() || null, range: str(o.range).trim() || null, name, hex: /^#[0-9a-fA-F]{6}$/.test(hex) ? hex.toLowerCase() : null };
}
