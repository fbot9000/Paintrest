import type { ResearchEvent, ResearchInput, RunHint } from '../../shared/agent.ts';
import type { PaintDiscussResult, PaintInterpretRequest, PaintReadResult } from '../../shared/paint-import.ts';

/**
 * The messages to and from the server are defined once, in shared/, and used
 * by both sides. They are re-exported here so the client imports them from one place.
 */
export type {
  GameFact, GameInfo, GameInfoImage, ImageHit, PageSeen, PaintImage, ResearchEvent, RunHint, TraceStep,
  TaggedSource as TaggedSourceRef,
} from '../../shared/agent.ts';
export type {
  PaintChangeWire, PaintDiscussResult, PaintInterpretRequest, PaintQuestionWire, PaintReadResult, PaintWire,
} from '../../shared/paint-import.ts';

/** What the browser sends to start one agent turn (server/research-agent.ts ResearchInput). */
export type AgentTurnInput = ResearchInput;

/**
 * Client view of the AI key (skjema §4: clients never see the key).
 * The browser only ever sends the key once, when the user saves it,
 * and only ever receives the public view below.
 */
export interface AiCredentialView {
  id: string;
  provider: string;
  label: string;
  base_url: string;
  default_model: string | null;
  /** UiB's built-in web search tool, or off. */
  hosted_search: HostedSearchSetting;
  key_hint: string;
  created_at: string;
  updated_at: string;
}

export type HostedSearchSetting = 'off' | 'web_search' | 'web_search_preview';

export interface HostedSearchTest {
  ok: true;
  tool: string;
  model: string;
  latency_ms: number;
  searches: string[];
  citations: { url: string; title: string }[];
  text: string;
}

export interface AiSettingsInput {
  label: string;
  base_url: string;
  /** Leave out to keep the stored key. */
  api_key?: string;
  default_model: string | null;
  hosted_search?: HostedSearchSetting;
}

export interface AiTestResult {
  ok: true;
  model: string;
  text: string;
  latency_ms: number;
}

export type FinalEvent = Extract<ResearchEvent, { type: 'final' }>;

export interface SearchCredentialView {
  provider: 'tavily' | 'brave';
  label: string;
  key_hint: string;
  updated_at: string;
}

export interface AiGateway {
  /** `unavailable` when the app runs without its server (e.g. a static preview). */
  getCredential(): Promise<{ status: 'ok'; credential: AiCredentialView | null } | { status: 'unavailable' }>;
  saveCredential(input: AiSettingsInput): Promise<AiCredentialView>;
  deleteCredential(): Promise<void>;
  listModels(): Promise<string[]>;
  test(model?: string): Promise<AiTestResult>;
  /** Asks UiB a question with the built-in web_search tool on. */
  testHostedSearch(model?: string, tool?: HostedSearchSetting): Promise<HostedSearchTest>;
  /** Runs one research turn; `onEvent` receives each step as it happens. */
  runAgent(input: AgentTurnInput, onEvent: (e: ResearchEvent) => void, signal?: AbortSignal): Promise<FinalEvent>;
  /** Passes something the user did to a running turn (by its run_id). False when that run has ended. */
  sendHint(run_id: string, hint: RunHint): Promise<boolean>;
  /** Address the browser can use to show an image found on the web (fetched by the server). */
  imageProxyUrl(url: string): string;
  fetchImage(url: string): Promise<Blob>;
  /** Reads a web page through the server and lists its images (no agent). */
  pageImages(url: string): Promise<{ url: string; title: string; site: string; author: string | null; images: { url: string; alt: string; caption: string | null }[] }>;

  getSearchCredential(): Promise<SearchCredentialView | null>;
  saveSearchCredential(input: { provider: 'tavily' | 'brave'; api_key?: string }): Promise<SearchCredentialView>;
  deleteSearchCredential(): Promise<void>;
  testSearch(query?: string): Promise<{ count: number; first: { title: string; url: string } | null; latency_ms: number }>;

  /** Reads part of a paint list (one AI call, no web). */
  readPaints(req: Extract<PaintInterpretRequest, { mode: 'read' }>, signal?: AbortSignal): Promise<PaintReadResult>;
  /** One dialog turn about the draft list: answers to questions or an instruction from the user. */
  discussPaints(req: Extract<PaintInterpretRequest, { mode: 'discuss' }>, signal?: AbortSignal): Promise<PaintDiscussResult>;
}
