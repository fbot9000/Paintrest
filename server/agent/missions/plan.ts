/** Mission: a paint plan for one miniature. (R-5: moved from server/research-agent.ts.) */
import type { PlanFocus } from '../../../shared/agent.ts';
import { paintRule } from '../common.ts';
import type { WebMode } from '../common.ts';
import { identityText } from './images.ts';
import { generalInstructions } from '../instructions.ts';
import { finishProposals, knownPages } from '../mission.ts';
import type { MissionRun, Run } from '../mission.ts';
import { normUrl } from '../verify.ts';

export const MAX_PLAN_STEPS = 16;

/** The plan mission's part of the instructions, added after the general ones. */
export function planInstructions(plan: PlanFocus, mode: WebMode, imagesAttached: boolean): string {
  const planId = plan.identity && plan.identity.status === 'confirmed' ? plan.identity : null;
  const planGuides = (plan.guides ?? []).slice(0, 8);
  const planTagged = (plan.tagged_sources ?? []).slice(0, 8);
  const planGameGuides = (plan.game_guides ?? []).filter((g) => !planGuides.some((x) => x.url === g.url)).slice(0, 6);
  return `

OPPDRAG: MALEPLAN for miniatyren «${plan.subject_name}» (${plan.subject_ref}) fra spillet «${plan.game}».
${planId ? `Figuren er identifisert, og brukeren har bekreftet det:\n${identityText(planId)}\nBruk det offisielle navnet og de andre navnene når du søker etter maleguider.\n` : ''}${imagesAttached ? `Brukerens melding har ${plan.reference_images.length} bilde(r) av miniatyren som brukeren har valgt som referanse. Planen skal gjenskape uttrykket i dem.` : 'Du har ingen bilder av miniatyren; bygg på kilder og beskrivelser.'}
${planGuides.length ? `Brukeren har lagret disse maleguidene og videoene for figuren. Åpne dem FØRST, og bygg på det de sier om malinger og metode:\n${planGuides.map((g) => `- ${g.url} — ${g.title}`).join('\n')}\n` : ''}${planGameGuides.length ? `Kartleggingen av spillet fant disse maleguidene for spillet. Åpne de som passer figuren, før du søker etter nye:\n${planGameGuides.map((g) => `- ${g.url} — ${g.title}${g.summary ? ` (${g.summary.slice(0, 160)})` : ''}`).join('\n')}\n` : ''}${planTagged.length ? `Brukeren har merket disse sidene som at de viser figuren:\n${planTagged.map((g) => `- ${g.url} — ${g.title}`).join('\n')}\n` : ''}Arbeid slik:
1. Analyser uttrykket: hvilke deler og fargesoner figuren har (for eksempel kappe, hud, rustning, våpen, base), hvilke farger, hvor mørk og kontrastrik den er, og eventuelle effekter (glød, OSL, rust).
2. Let etter maleguider for denne figuren eller lignende uttrykk${mode !== 'none' ? ` (${planGuides.length ? 'de lagrede guidene først, så ' : ''}known_sources; koreanske og japanske malere oppgir ofte malingene sine, og agenten må oversette)` : ''}. Bruk det kildene faktisk sier om malinger og metode.
3. Velg en arbeidsmåte som passer (for eksempel svart grunning med zenithal og slapchop, kontrastmaling, eller lagvis med glasur) og begrunn kort.
4. Lag ETT paint_plan-forslag for ${plan.subject_ref}${plan.revision ? ' (ny versjon av den åpnede planen)' : ''}: felles operasjoner først (grunning, zenithal, avslutning), så én del per fargesone. Hvert steg har en konkret instruks og eksakte malinger med produsent, serie og navn, og rolle. Følg malingsvalget nedenfor.${plan.revision ? `
${plan.problem ? `   Brukeren maler etter planen og sier at den ikke virker${plan.problem.part ? ` for «${plan.problem.part}»` : ''}: «${plan.problem.text}». Finn ut hvorfor, og endre det som trengs for å løse akkurat det. Behold resten av planen slik den er. Si kort i summary hva som er endret og hvorfor.
` : ''}   Behold navnet på delene som finnes i planen fra før, og teksten i stegene du ikke endrer. Det er slik Paintrest kjenner igjen delene, så avkrysninger og avvik følger med til den nye versjonen. Står det åpne avvik på planen (open_deviations i konteksten), er det endringer brukeren gjorde mens de malte. Ta dem inn der de gjør planen bedre. Brukeren velger selv hvilke som blir en del av planen.` : ''}
5. Legg i payload:
   "summary": norsk sammendrag av arbeidsmåte og fargevalg (3–6 setninger),
   "palette": [{"product": {"manufacturer": "…", "range": "…", "name": "…", "hex": "#rrggbb"}, "role_label": "kappe – skygge", "part": "Kappe"}] – én rad per maling planen bruker, med omtrentlig farge,
   "sources" og "sources_read" (med norsk sammendrag) for kildene du brukte,
   "paint_choice": "owned" eller "best" etter malingsvalget.
   Gi også "hex" (omtrentlig farge) på hvert "product" i stegene.
${paintRule(plan.paints ?? null, 'plan')}
Lag ikke andre forslagstyper i dette oppdraget.`;
}

/** A paint plan: the chosen pictures go with the message, and the pages the user saved or tagged count as found. */
export function paintPlan(run: Run, focus: PlanFocus): MissionRun {
  // Tagged while the agent works: the instructions are rebuilt with the new list.
  let live = focus;
  knownPages(run, [...(focus.tagged_sources ?? []), ...(focus.guides ?? []), ...(focus.game_guides ?? [])]);
  return {
    maxSteps: MAX_PLAN_STEPS,
    pictures: (focus.reference_images ?? []).slice(0, 4),
    imageSearch: false,
    instructions: (o) => generalInstructions(o, { maxSteps: MAX_PLAN_STEPS, task: planInstructions(live, o.mode, o.imagesAttached) }),
    status: () => `Maleplan for ${focus.subject_name}${run.imagesAttached ? ` · ${focus.reference_images.length} bilder` : ''}`,
    onHint: (url, title, tagged) => {
      const rest = (live.tagged_sources ?? []).filter((t) => normUrl(t.url) !== normUrl(url));
      live = { ...live, tagged_sources: tagged ? [...rest, { url, title }] : rest };
      return '';
    },
    lookReference: () => focus.reference_images[0] ?? null,
    finish: async (a) => finishProposals(run, a.message || '', a.proposals),
  };
}
