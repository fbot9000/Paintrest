/**
 * What a mission is (R-5 step 5). The loop runs the tools and the steps; a mission says what is
 * special about its kind of run: its instructions, its step limit, its phases, the nudges it gives
 * before a final answer, and how that answer is checked and sent. A mission that leaves a hook
 * out gets what the loop does for a plain question in the panel.
 *
 * A new mission is one file in missions/, one line in missions/index.ts, and its focus in
 * shared/agent.ts.
 */
import type { PageResult } from '../fetch-page.ts';
import type { SearchHit } from '../search.ts';
import { hostOf } from '../../shared/url.ts';
import type { ResearchEvent, ResearchInput, SubjectIdentity, IdentityImage, ImageHit, TraceStep } from '../../shared/agent.ts';
import type { ResearchDeps, WebMode } from './common.ts';
import type { Action } from './actions.ts';
import { normUrl, verifyProposals } from './verify.ts';

export type FinalEvent = Extract<ResearchEvent, { type: 'final' }>;
export type FinalAction = Extract<Action, { action: 'final' }>;

/** What the loop shares with the mission while it runs. */
export interface Run {
  readonly deps: ResearchDeps;
  readonly input: ResearchInput;
  emit(e: ResearchEvent): void;
  /** Tells the agent something new, in the same turn as the last tool result when there is one. */
  tell(text: string): void;
  /** Gives the agent a message from Paintrest as a turn of its own. */
  say(text: string): void;
  /** Builds the instructions again, after a new phase or something the user did. */
  rebuild(): void;
  readonly mode: WebMode;
  readonly vision: boolean;
  readonly imageSearch: boolean;
  readonly imagesAttached: boolean;
  /** Tool steps used, and how many the mission has. */
  readonly steps: number;
  readonly maxSteps: number;
  readonly opened: Map<string, PageResult>;
  readonly hostedOpened: Set<string>;
  readonly searched: Map<string, SearchHit>;
  readonly imageHits: Map<string, ImageHit>;
  readonly trace: TraceStep[];
  /** The final event, with the model, the steps and the pages of this run. */
  final(message: string, proposals: unknown[], warnings: string[], identity?: SubjectIdentity | null): FinalEvent;
}

export interface InstructionOptions {
  context: unknown;
  resultTypes: string[];
  mode: WebMode;
  vision: boolean;
  imagesAttached: boolean;
  imageSearch: boolean;
  /** The panel's changes are applied at once (direct_apply without a mission). */
  direct: boolean;
}

/** One run of a mission. Only maxSteps, instructions and finish are required. */
export interface MissionRun {
  maxSteps: number;
  /** Rounds beyond the tool steps, for reminders and phase changes. Default 4. */
  extraRounds?: number;
  /** Pictures sent with the user's last message. */
  pictures?: string[];
  /** What the pictures are called if the model does not accept them. Default «bildene av miniatyren». */
  picturesLabel?: string;
  /** false: the mission has no use for looking at images. */
  look?: boolean;
  /** false: the mission has no use for image search. */
  imageSearch?: boolean;
  instructions(o: InstructionOptions): string;
  /** The first line the user sees. Default: what kind of web access the agent has. */
  status?(): string;
  /** Before the first step: phases and reference pictures. */
  begin?(): Promise<void>;
  /** The user tagged (or untagged) a page while the agent worked. Returns more text for the agent when tagged. */
  onHint?(url: string, title: string, tagged: boolean): string;
  /** An action the mission handles itself. true: handled, go on to the next round. */
  onAction?(action: Action): Promise<boolean>;
  /** Before a tool step is taken. true: the mission changed phase or reminded the agent instead. */
  beforeTool?(): Promise<boolean>;
  /** What «look» asks, when the agent asks nothing. */
  lookQuestion?(): string;
  /** The known picture «look» shows first. */
  lookReference?(): string | null;
  /** Labelled known pictures for «look» with compare_with (game survey). */
  compare?(refs: string[]): Promise<{ label: string; image: string }[]>;
  /** Checks the final answer and sends the final event. */
  finish(answer: Pick<FinalAction, 'message' | 'proposals'> & Partial<FinalAction>): Promise<void>;
  /** Out of rounds: true when the mission sent what it found. */
  outOfRounds?(): Promise<boolean>;
}

/** The status line for a run without a mission of its own. */
export function webStatus(mode: WebMode): string {
  return mode === 'hosted' ? 'Agenten søker via UiB' : mode === 'search' ? 'Agenten planlegger søket' : 'Agenten svarer uten nettilgang';
}

/** Checks the proposals in an answer against this run's pages and sends them. */
export function finishProposals(run: Run, message: string, raw: unknown[], firstWarning?: string): void {
  const checked = verifyProposals(raw, run.opened, run.searched, run.imageHits, run.hostedOpened);
  if (firstWarning) checked.warnings.unshift(firstWarning);
  run.emit(run.final(message, checked.proposals, checked.warnings));
}

/** Pages from before this run (saved, tagged or found earlier) count as found: the agent may use them. */
export function knownPages(run: Run, pages: { url: string; title: string }[]): void {
  for (const s of pages) {
    if (/^https?:\/\//.test(s.url)) run.searched.set(normUrl(s.url), { title: s.title, url: s.url, snippet: '' });
  }
}

/** Pictures of an earlier identification count as seen: the agent may look at them and use them. */
export function knownImages(run: Run, images: IdentityImage[]): void {
  for (const i of images) {
    if (!/^https?:\/\//.test(i.image_url) || !/^https?:\/\//.test(i.page_url)) continue;
    run.imageHits.set(normUrl(i.image_url), { image_url: i.image_url, thumbnail_url: i.thumbnail_url ?? null, page_url: i.page_url, title: i.page_title ?? '', site: i.site ?? hostOf(i.page_url, '') });
  }
}
