/**
 * The messages between the browser and the server for the research agent:
 * what the browser asks for (ResearchInput with a focus) and what the server
 * streams back (ResearchEvent). Both sides import these types from here, so
 * they cannot drift apart. Types only; nothing here runs.
 */

export type ResearchEvent =
  | { type: 'status'; text: string }
  | { type: 'search'; query: string; why: string | null }
  | { type: 'search_done'; query: string; hits: { title: string; url: string }[] }
  | { type: 'open'; url: string; why: string | null }
  | { type: 'open_done'; url: string; title: string; image_count: number; site?: string; author?: string | null; language?: string | null;
      /** The page's images, so the user can look and pick while the agent is still working. */
      images?: { url: string; alt: string; caption: string | null; context: string | null }[] }
  | { type: 'image_search'; query: string; why: string | null }
  | { type: 'image_search_done'; query: string; images: ImageHit[] }
  | { type: 'look'; count: number; why: string | null }
  | { type: 'look_done'; summary: string }
  | { type: 'phase'; phase: HuntPhase | SurveyPhase; text: string }
  /** subject_ref is set when a game survey identifies one of several miniatures. */
  | { type: 'identity'; identity: SubjectIdentity; subject_ref?: string }
  /** Something the user did while the agent worked (for example tagged a source), passed on to the agent. */
  | { type: 'hint'; text: string }
  | { type: 'tool_error'; action: string; target: string; error: string }
  | { type: 'final'; message: string; proposals: unknown[]; model: string; warnings: string[]; trace: TraceStep[]; pages: PageSeen[];
      /** Image hunt: who the figure is, found and checked in phase 1 (null when not found or already known). */
      identity?: SubjectIdentity | null;
      /** Game survey: who each miniature is, by ref (M1, M2 …). */
      identities?: { subject_ref: string; identity: SubjectIdentity }[];
      /** Game survey: the sources for the whole game, with what they are good for and which miniatures they show. */
      game_sources?: GameSource[];
      /** Game lookup from the game page: facts and picture suggestions, checked against the pages of this run. */
      game_info?: GameInfo | null;
      /** Product picture (O-15): pictures of the paint, checked against the pages of this run. */
      paint_images?: { images: PaintImage[]; uncertainty: string | null } | null }
  | { type: 'error'; error: string };

/** A page the agent opened in this turn; the client stores it as a draft source. */
export interface PageSeen {
  url: string;
  title: string;
  site: string;
  author: string | null;
  language: string | null;
  image_count: number;
}

export interface TraceStep {
  /** 'anchor' is never sent now; stored messages from hunts before the three phases keep it. */
  action: 'search' | 'open' | 'look' | 'anchor' | 'identify' | 'image_search' | 'hint';
  target: string;
  result: string;
}

export interface ResearchInput {
  context: unknown;
  messages: { role: 'user' | 'assistant'; content: string }[];
  result_types: string[];
  model?: string;
  /** Image hunt for one miniature: a research strategy of its own, more steps and the look tool. */
  focus?: AnyFocus | null;
  /** Changes inside the project are applied directly and can be undone (open zone). */
  direct_apply?: boolean;
  /** Lets the user's actions during the run (tagged sources) reach the agent; see RunHint. */
  run_id?: string | null;
}

/** What the user did while the agent was working. Collected by the server and given to the agent before its next step. */
export type RunHint =
  | { kind: 'tagged_source'; url: string; title: string }
  | { kind: 'untagged_source'; url: string; title: string };

/** A page the user has tagged as showing this miniature («Viser figuren»). */
export interface TaggedSource {
  url: string;
  title: string;
  summary?: string | null;
}

/** Who the figure is, carried over from an earlier hunt. Confirmed means the user said it is right. */
export type KnownIdentity = SubjectIdentity & { status: 'proposed' | 'confirmed' };

/** An identification the user said was wrong; the agent must not choose it again. */
export interface RejectedIdentity {
  official_name: string | null;
  image_urls: string[];
}

export type AnyFocus = ImageFocus | PlanFocus | KnowledgeFocus | GameFocus | GameInfoFocus | PaintImageFocus;

/**
 * Product picture for one paint (O-15, brukerbeslutning 24.11.2026): the agent finds pictures
 * at the maker or a shop, and the user picks one. Nothing is stored here.
 */
export interface PaintImageFocus {
  kind: 'paint_image';
  maker: string | null;
  range: string | null;
  name: string;
  code: string | null;
  /** product_kind, for the search words (air, dry, ink …). */
  paint_kind: string | null;
}

/** A product picture, checked against an opened page or an image search. */
export interface PaintImage {
  image_url: string;
  thumbnail_url: string | null;
  page_url: string;
  page_title: string | null;
  site: string;
  /** maker: the maker's own site; shop: a shop; other. */
  source_kind: 'maker' | 'shop' | 'other';
  caption: string | null;
  confidence: 'high' | 'medium' | 'low' | null;
}

/**
 * Facts and illustration for the game, from the game page (brukerønske 11.11.2026):
 * picture suggestions for the game's illustration, the year, the publisher and the official website.
 * Nothing is stored here; the user chooses what to use.
 */
export interface GameInfoFocus {
  kind: 'game_info';
  game: string;
  /** What the game page holds now, so the agent can confirm or correct it. */
  year: number | null;
  publishers: string[];
  website: string | null;
  expansions: string[];
  /** Official pages a game survey already found for this game; opened first. */
  known_pages: TaggedSource[];
}

/**
 * One fact about the game and the page it builds on.
 * checked: Paintrest found the value in the text of the page (opened page, or the search hit's title and snippet);
 * source: the page was read or found, but the value could not be checked in its text;
 * model: no page behind it, from the model's own knowledge.
 */
export interface GameFact<T> {
  value: T;
  source: { url: string; title: string } | null;
  basis: 'checked' | 'source' | 'model';
}

/** A picture suggested as the game's illustration, checked against an opened page or an image search. */
export interface GameInfoImage {
  image_url: string;
  thumbnail_url: string | null;
  page_url: string;
  page_title: string | null;
  site: string;
  /** box: the front of the box; cover_art: the main illustration (key art) without the box. */
  kind: 'box' | 'cover_art' | 'other';
  caption: string | null;
  confidence: 'high' | 'medium' | 'low' | null;
}

/** What the game lookup found, after the server's checks. */
export interface GameInfo {
  /** The game's name as the sources write it, so the user can see that it is the right game. */
  official_name: string | null;
  year_published: GameFact<number> | null;
  publishers: GameFact<string[]> | null;
  /** read: the page was opened (by Paintrest or UiB); found: it came up in a search but was not opened. */
  website: { url: string; title: string | null; basis: 'read' | 'found'; why: string | null } | null;
  images: GameInfoImage[];
  sources: { url: string; title: string; opened: boolean }[];
  uncertainty: string | null;
}

/**
 * Game survey (brukerønske 11.11.2026): one run for the whole game, started from the miniature list.
 * Phase «sources» finds the best sources for the game; phase «match» works out which miniature is which
 * and which pictures show which. The results are stored for the game, so later runs do not rediscover them.
 */
export interface GameFocus {
  kind: 'game';
  game: string;
  miniatures: {
    ref: string;
    name: string;
    /** Saved pictures of the miniature. */
    images: number;
    identity?: KnownIdentity | null;
    rejected?: RejectedIdentity[];
  }[];
}

export type SurveyPhase = 'sources' | 'match';

/** A source for the whole game, found in a survey: what it is and which miniatures it shows. */
export interface GameSource {
  url: string;
  title: string;
  role: 'official' | 'painted' | 'guide' | 'other';
  /** Miniature refs (M1, M2 …) the page shows, as the agent judged it. */
  shows: string[];
  summary: string | null;
  /** Whether the agent read the page, or only saw it in a search. */
  read: boolean;
}

/** Paint plan for one miniature, built from the pictures the user chose. */
export interface PlanFocus {
  kind: 'plan';
  subject_ref: string;
  subject_name: string;
  game: string;
  /** Up to 4 pictures of the miniature (data URLs), shown to the model with the request. */
  reference_images: string[];
  /** True when the miniature already has an approved plan that is opened for revision. */
  revision: boolean;
  /** The user's choice: only paints they own, or the best paints regardless. */
  paints?: 'owned' | 'best' | null;
  /** Who the figure is, confirmed by the user after an image hunt. */
  identity?: KnownIdentity | null;
  /** Painting guides and videos saved for the miniature. */
  guides?: TaggedSource[];
  /** Painting guides found for the whole game (game survey). */
  game_guides?: TaggedSource[];
  /** Pages the user tagged as showing the miniature. */
  tagged_sources?: TaggedSource[];
  /** O-13 «Planen virker ikke» in Painting Mode: what the user says is wrong, and which part (null: the whole plan). */
  problem?: { text: string; part: string | null } | null;
}

/** Library research (bit 7.4): a technique or a recipe for the user's own library. */
export interface KnowledgeFocus {
  kind: 'knowledge';
  /** image = suggestions for recipes and techniques from the user's pictures. */
  target: 'technique' | 'recipe' | 'image';
  /** Bit 7.6: improve this technique from the library instead of drafting a new one. */
  /** An improvement of a technique (bit 7.6) or a recipe (O-6) in the library. Absent kind = technique. */
  revision?: { name: string; kind?: 'technique' | 'recipe' } | null;
  /** Recipes: the user's paint choice. both = two drafts (owned / best). */
  paints?: 'both' | 'owned' | 'best' | null;
  /** «Fra bilde»: up to 4 pictures (data URLs), sent to the model with the request. */
  reference_images?: string[];
}

export interface ImageFocus {
  kind: 'images';
  subject_ref: string;
  subject_name: string;
  game: string;
  /** A known picture of the miniature (data URL), sent along when the agent looks at candidates. */
  reference_image?: string | null;
  /** Pictures the user found themselves (for example in Google Images), with the pages they are on. */
  user_images?: { image_url: string; page_url: string; title: string }[];
  /** Who the figure is, from an earlier hunt. Confirmed: phase 1 is skipped. Proposed: phase 1 checks it. */
  identity?: KnownIdentity | null;
  /** Identifications the user rejected («Feil figur»). */
  rejected?: RejectedIdentity[];
  /** Pages the user tagged as showing the miniature («Viser figuren»). */
  tagged_sources?: TaggedSource[];
  /** Pages a game survey found that probably show the miniature (not yet confirmed by the user). */
  suggested_sources?: TaggedSource[];
}

/**
 * Image hunt in three phases (brukerønske 11.11.2026):
 * identify – who the figure is: official name, other names, edition, appearance and official pictures;
 * painted – how others painted it, searched with what phase 1 found;
 * guides – painting guides and videos.
 */
export type HuntPhase = 'identify' | 'painted' | 'guides';

/** An official picture of the figure, checked against a page the agent opened or an image search. */
export interface IdentityImage {
  image_url: string;
  page_url: string;
  page_title: string | null;
  site: string | null;
  kind: 'concept_art' | 'official' | 'render';
  thumbnail_url: string | null;
}

/** Who the figure is. Found in phase 1 and used in the rest of the hunt, and later when the user confirms it. */
export interface SubjectIdentity {
  official_name: string | null;
  /** Other names: card name, Kickstarter name, sculpt name, translations. */
  aliases: string[];
  /** Where the figure comes from: base game, expansion, Kickstarter add-on, promo. */
  edition: string | null;
  /** Role, faction or class. */
  faction: string | null;
  /** What the figure looks like: pose, weapons, clothing, base, details. */
  description: string | null;
  images: IdentityImage[];
  /** The painter the publisher or campaign credits for the official paint job. */
  painter: string | null;
  confidence: 'high' | 'medium' | 'low' | null;
  why: string | null;
  /** The pages the identification builds on (opened or found in a search in this run). */
  sources: { url: string; title: string }[];
}

/** One picture from an image search, with the page it was found on. */
export interface ImageHit {
  image_url: string;
  /** Small copy that loads even when the original site blocks other servers (Brave's proxy). */
  thumbnail_url: string | null;
  page_url: string;
  title: string;
  site: string;
}
