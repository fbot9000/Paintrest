/** What every agent run shares: the tools it is given, the web mode, and the paint rule. (R-5: moved from server/research-agent.ts.) */
import type { PageResult, VideoInfo } from '../fetch-page.ts';
import type { HostedSearch, ResponsesProvider } from '../provider.ts';
import type { WebSearch } from '../search.ts';
import type { RunHint } from '../../shared/agent.ts';

export interface ResearchDeps {
  provider: ResponsesProvider;
  search: WebSearch | null;
  /** UiB's built-in search tool in the Responses API, or null when switched off. */
  hostedSearch?: HostedSearch | null;
  openPage: (url: string) => Promise<PageResult>;
  /** Shows images to the model and returns its written assessment. `references` are labelled known pictures shown first (game survey). */
  lookAtImages?: (imageUrls: string[], question: string, reference: string | null, references?: { label: string; image: string }[]) => Promise<string>;
  /** Fetches an image as a data URL (the identity's picture becomes the reference for «look»). */
  imageAsDataUrl?: (url: string) => Promise<string>;
  /** Asks YouTube about a video (oEmbed). */
  videoInfo?: (url: string) => Promise<VideoInfo>;
  /** What the user did since the last step (tagged sources); emptied on each call. */
  takeHints?: () => RunHint[];
  signal?: AbortSignal;
}

/** hosted: the model searches through UiB itself; search: Paintrest searches (Tavily/Brave); none: no web. */

export type WebMode = 'hosted' | 'search' | 'none';

export const MAX_TOOL_STEPS = 12;

/**
 * Which paints to use is the user's choice, never a hidden preference
 * (brukerbeslutning 11.11.2026). The agent says in its message which choice it followed.
 */
export function paintRule(choice: 'both' | 'owned' | 'best' | null | undefined, kind: 'recipe' | 'plan' | 'general'): string {
  const what = kind === 'recipe' ? 'oppskrift' : 'maleplan';
  if (choice === 'owned') {
    return `MALINGSVALG (valgt av brukeren): BARE MALINGER BRUKEREN HAR (ownership "owns" i "paints"). Bruk ikke andre malinger. Går det ut over resultatet, si hva som mangler og hva det betyr, i meldingen og i "uncertainty". Sett "paint_choice": "owned" i payload.`;
  }
  if (choice === 'best') {
    return `MALINGSVALG (valgt av brukeren): BESTE VALG. Velg malingene som gir best resultat, uavhengig av hva brukeren har. Eierstatus skal ikke påvirke valget. Si i meldingen hvilke av dem brukeren ikke har. Sett "paint_choice": "best" i payload.`;
  }
  if (choice === 'both') {
    return `MALINGSVALG (valgt av brukeren): BEGGE. Lag TO ${what}-forslag:
  1. "paint_choice": "owned" – bare malinger brukeren har (ownership "owns"). Si hva som mangler hvis resultatet blir dårligere.
  2. "paint_choice": "best" – malingene som gir best resultat, uavhengig av hva brukeren har.
Gi dem samme navn med «– med malinger du har» og «– beste valg» til slutt. Har brukeren allerede alle de beste malingene, lag bare ett forslag med "paint_choice": "best" og si det i meldingen.`;
  }
  return `Malingsvalg: Brukeren bestemmer om du skal holde deg til malinger brukeren har. La ikke eierstatus ("ownership") styre valget ditt på egen hånd. Har brukeren ikke sagt noe, velg malingene som passer best, og si i meldingen hvilke brukeren ikke har. Ber brukeren om malinger de har, eller om begge deler, gjør det.`;
}

export const MAX_LOOK = 8;

export const MAX_MESSAGES = 30;
