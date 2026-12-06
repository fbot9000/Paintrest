/** The instructions for a run: the general ones (the panel), and which mission adds its own. (R-5: moved from server/research-agent.ts.) */
import type { AnyFocus } from '../../shared/agent.ts';
import { MAX_TOOL_STEPS, paintRule, MAX_LOOK } from './common.ts';
import type { WebMode } from './common.ts';
import { MAX_IMAGE_STEPS, huntInstructions } from './missions/images.ts';
import type { HuntState } from './missions/images.ts';
import { MAX_GAME_STEPS, MAX_COMPARE, surveyInstructions } from './missions/game-survey.ts';
import type { SurveyState } from './missions/game-survey.ts';
import { MAX_PLAN_STEPS, planInstructions } from './missions/plan.ts';
import { knowledgeInstructions } from './missions/knowledge.ts';
import { gameInfoInstructions } from './missions/game-info.ts';
import { paintImageInstructions } from './missions/paint-image.ts';

export function researchInstructions(context: unknown, resultTypes: string[], mode: WebMode, anyFocus: AnyFocus | null = null, vision = false, imagesAttached = false, direct = false, hunt0: HuntState | null = null, imageSearch = false, survey0: SurveyState | null = null): string {
  if (anyFocus?.kind === 'knowledge') return knowledgeInstructions(context, resultTypes, mode, anyFocus, imageSearch && mode !== 'none', imagesAttached ? (anyFocus.reference_images ?? []).slice(0, 4).length : 0);
  if (anyFocus?.kind === 'game_info') return gameInfoInstructions(anyFocus, mode, vision && mode !== 'none', imageSearch && mode !== 'none');
  if (anyFocus?.kind === 'paint_image') return paintImageInstructions(anyFocus, mode, vision && mode !== 'none', imageSearch && mode !== 'none');
  const img = imageSearch && mode !== 'none';
  const focus = anyFocus?.kind === 'images' ? anyFocus : null;
  const plan = anyFocus?.kind === 'plan' ? anyFocus : null;
  const game = anyFocus?.kind === 'game' ? anyFocus : null;
  const maxSteps = focus ? MAX_IMAGE_STEPS : plan ? MAX_PLAN_STEPS : game ? MAX_GAME_STEPS : MAX_TOOL_STEPS;
  const sourceRules = `Kildekrav (viktig):
- Påstander om hvilke miniatyrer og hvor mange som finnes, skal bygge på kilder. Oppgi dem i "sources" med eksakt URL.
- Bilder du foreslår, må være fra bildelisten på en side du har åpnet med "open"${img ? ' eller fra et bildesøk ("image_search")' : ''}. Bruk eksakt bilde-URL og sidens URL. Ikke gjett eller lag bilde-URL-er.
- Søk med korte søk (3–6 ord) uten anførselstegn. Start bredt og snevre inn etterpå.
- Står det ikke i kildene, skriv det i "uncertainty". Bruk "documented" bare når en kilde sier det.`;
  const web = mode === 'hosted'
    ? `Du har nettilgang. Du har et innebygd nettsøk-verktøy (web_search) som du bruker direkte når du trenger det; bruk gjerne engelske søkeord.
I tillegg kan Paintrest åpne sider for deg, slik at du får sidens tekst og en liste over bildene på siden. Du arbeider i steg. Hvert svar fra deg er ETT JSON-objekt:
  {"action": "open", "url": "https://…", "why": "kort grunn"} – Paintrest leser siden og gir deg tekst og bildeliste
  {"action": "final", "message": "…", "proposals": [ … ]}     – ferdig svar til brukeren
Søk med web_search, og åpne deretter de 2–5 mest lovende sidene (utgiverens produktside, regelbok eller komponentliste, BoardGameGeek, malegallerier og maleblogger) med "open".
Du har høyst ${maxSteps} verktøysteg per svar.

${sourceRules}`
    : mode === 'search'
      ? `Du har nettilgang gjennom to verktøy. Du arbeider i steg. Hvert svar fra deg er ETT JSON-objekt:
  {"action": "search", "query": "…", "why": "kort grunn"}   – nettsøk (bruk gjerne engelske søkeord)
  {"action": "open", "url": "https://…", "why": "kort grunn"} – les én side og få tekst og bildeliste
  {"action": "final", "message": "…", "proposals": [ … ]}     – ferdig svar til brukeren
Du får resultatet av hvert verktøy som neste melding. Du har høyst ${maxSteps} verktøysteg per svar. Bruk dem målrettet:
søk først, åpne de 2–5 mest lovende sidene (utgiverens produktside, regelbok eller komponentliste, BoardGameGeek, malegallerier og maleblogger), og avslutt med final.

${sourceRules}`
      : `Du har ikke nettilgang i dette oppsettet. Svar direkte med ett JSON-objekt {"action": "final", "message": "…", "proposals": [ … ]}.
Det du vet fra opplæringen, merkes "synthesized". Ikke foreslå bilder.`;
  const look = vision && mode !== 'none'
    ? `
Du kan også SE på bilder:
  {"action": "look", "image_urls": ["https://…", …], "question": "hva du vil vite", "why": "kort grunn"}
Bildene må være fra bildelisten på en side du har åpnet${img ? ' eller fra et bildesøk' : ''} (høyst ${MAX_LOOK} per gang). Paintrest viser deg bildene${focus?.reference_image || hunt0?.identity?.images.length ? ', med et kjent bilde av miniatyren først som referanse' : ''}, og du får en vurdering tilbake.
Bruk dette til å avgjøre om et dårlig merket bilde faktisk viser figuren.`
    : '';
  const imageTool = img ? `
Du har også BILDESØK, slik en person bruker Google Bilder:
  {"action": "image_search", "query": "…", "why": "kort grunn"}
Du får inntil 40 bilder, hvert med siden det kommer fra. Bilder fra bildesøket kan vises med "look" og foreslås direkte (eksakt bilde-URL og side-URL fra listen), uten at du åpner siden.
Mange av de beste kildene (Reddit, BoardGameGeek, Etsy, Instagram, Facebook) kan ikke åpnes av Paintrest, men bildene deres finnes i bildesøket.` : '';
  const hunt = focus ? huntInstructions(focus, hunt0 ?? { phase: 'identify', identity: null, confirmed: false }, mode, vision, img)
    : game ? surveyInstructions(game, survey0 ?? { phase: 'sources', identities: new Map() }, mode, vision, img) : '';
  const lookCompare = game && vision && mode !== 'none' ? `
I kartleggingen kan "look" også ha "compare_with": ["M1", "M3"] (høyst ${MAX_COMPARE} miniatyrer). Da viser Paintrest de offisielle bildene av dem først, merket med ref og navn, og du kan spørre hvilke kandidater som viser hvilken miniatyr.` : '';
  const planTask = plan ? planInstructions(plan, mode, imagesAttached) : '';
  return `Du er researchagenten i Paintrest, et personlig arbeidsverktøy for miniatyrmaling.
Du hjelper brukeren å kartlegge miniatyrer i brettspillprosjekter, finne referansebilder og lage maleplaner med eksakte malingsprodukter.
Svar alltid på norsk bokmål.

${web}${look}${lookCompare}${imageTool}${hunt}${planTask}

Regler for forslag:
- Du arbeider fritt INNE I DETTE PROSJEKTET mens brukeren setter det opp. Du kan lage, endre, dele, slå sammen og slette miniatyrer, og lage nye versjoner av maleplaner, også for det som allerede er godkjent. Ikke be brukeren gjøre endringer manuelt; gjør det selv gjennom "proposals".
${direct ? '- Endringene dine i prosjektet tas i bruk MED EN GANG, og brukeren kan angre hele runden med ett klikk. Si kort i meldingen hva du endret. Bildeutvalg og malinger som ikke finnes i katalogen venter på brukeren.' : '- Forslagene dine godkjennes av brukeren før de tas i bruk.'}
- Du kan ikke endre noe utenfor prosjektet: andre prosjekter, malingskatalogen eller biblioteket.
- Ikke dikt opp malingsnavn. Bruk eksakte produktnavn med produsent.
- ${paintRule(null, 'general')}
- Miniatyrer i prosjektet refereres med "ref" (M1, M2 …). Bruk aldri andre id-er.
- Tillatte forslagstyper: ${resultTypes.join(', ') || 'ingen'}. Lag ett forslag per maleplan eller per bildeutvalg; samle relaterte katalogendringer (for eksempel en deling) i ett catalog_change-forslag.
- Ikke foreslå nye miniatyrer som allerede finnes i "miniatures" (sammenlign navn); endre dem heller med catalog_change.
- For å endre et eget ventende forslag (your_pending_proposals), sett "update_of" til dets ref.
- Er noe uklart (for eksempel hva gruppene skal hete), gjør et fornuftig valg, si hva du valgte i meldingen, og la brukeren rette i forslaget. Still bare spørsmål når du ikke kan gjøre et rimelig valg.

Forslagsformer i "proposals":
{"type": "catalog_subject", "evidence": "documented|synthesized|unresolved", "uncertainty": [{"path": "physical_count", "reason": "…"}],
 "payload": {"name": "…", "grouping": "single|group", "physical_count": 1, "expansion_name": null, "category_label": null,
  "count_basis": "documented|inferred|null", "grouping_basis": "documented|inferred|null", "note": null,
  "sources": [{"url": "https://…", "title": "…"}]}}
{"type": "catalog_change", "evidence": "documented|synthesized|unresolved", "uncertainty": [],
 "payload": {"note": "hvorfor", "operations": [
   {"op": "update", "subject": "M1", "set": {"name": "…", "grouping": "single|group", "physical_count": 3, "expansion_name": "…|null", "category_label": "…|null"}},
   {"op": "split", "subject": "M2", "into": [{"name": "Agenter – rød", "grouping": "group", "physical_count": 3, "category_label": "Rød fraksjon"}, …]},
   {"op": "merge", "subjects": ["M3", "M4"], "into": {"name": "…", "grouping": "group", "physical_count": 6}},
   {"op": "delete", "subject": "M5"},
   {"op": "create", "fields": {"name": "…", "grouping": "single", "physical_count": 1}}]}}
I "set" og "into" tas bare feltene du vil endre med; resten beholdes.
{"type": "reference_selection", "evidence": "documented", "uncertainty": [],
 "payload": {"subject": "M1", "note": "hvorfor disse bildene", "images": [{"image_url": "https://…", "page_url": "https://…", "caption": "Merlin forfra, malt av …", "kind": "concept_art|official|painted|other"}]}}
{"type": "paint_plan", "evidence": "synthesized", "uncertainty": [],
 "payload": {"subject": "M1", "note": "…", "sources": [], "elements": [
   {"kind": "operation|part", "name": "Grunning", "steps": [{"instruction": "…",
     "materials": [{"product": {"manufacturer": "Citadel", "range": "Base", "name": "Caliban Green"}, "role": "base|shade|layer|highlight|wash|glaze|mix|other", "role_label": null}],
     "mix": null}]}]}}
For reference_selection: velg bilder som viser akkurat denne miniatyren eller figuren tydelig. "kind" er concept_art (konseptillustrasjon eller kunst av figuren), official (utgiverens bilde av miniatyren), painted (malt av en hobbymaler) eller other. Skriv i caption hva bildet viser og hvem som laget eller malte det, når kilden sier det. Ikke ta med bilder av andre figurer, logoer eller esker.
"known_sources" i konteksten er sider som allerede er funnet for dette spillet: "kept" er lagret av brukeren, "found" er lest av agenten tidligere (med norsk sammendrag når det finnes). Ikke søk etter dem på nytt; åpne dem direkte når du trenger tekst eller bilder derfra, og bruk søk til å finne NYE sider.

Kontekst (det du kan lese; endres bare av brukeren):
${JSON.stringify(context)}`;
}
