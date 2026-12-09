/** Mission: library research for a technique or a recipe. (R-5: moved from server/research-agent.ts.) */
import type { KnowledgeFocus } from '../../../shared/agent.ts';
import { paintRule } from '../common.ts';
import type { WebMode } from '../common.ts';
import { finishProposals } from '../mission.ts';
import type { MissionRun, Run } from '../mission.ts';

export const MAX_KNOWLEDGE_STEPS = 16;
/** Game lookup: a handful of searches and pages is enough for year, publisher, website and the box. */

/**
 * Library research (bit 7.4, skisse 02–03): find several sources for a technique
 * or a recipe, compare them, and draft one guide. The agent cannot change the
 * library; the user approves the draft (global zone, docs/ARKITEKTUR.md «Agentens oppgaver»).
 */
export function knowledgeInstructions(context: unknown, resultTypes: string[], mode: WebMode, focus: KnowledgeFocus, img = false, pictures = 0): string {
  const steps = MAX_KNOWLEDGE_STEPS;
  const twoDrafts = focus.target === 'recipe' && focus.paints === 'both' && !focus.revision;
  const tools = mode === 'hosted'
    ? `Du har et innebygd nettsøk-verktøy (web_search) som du bruker direkte. I tillegg kan Paintrest åpne sider for deg. Hvert svar fra deg er ETT JSON-objekt:
  {"action": "open", "url": "https://…", "why": "kort grunn"} – Paintrest leser siden og gir deg teksten og bildelisten${img ? `
  {"action": "image_search", "query": "…", "why": "kort grunn"} – bildesøk, gir bilde-URL-er med siden de kommer fra` : ''}
  {"action": "final", "message": "…", "proposals": [ … ]}     – ferdig svar til brukeren
Sider du bare leser med web_search, ser brukeren som «lest via UiB», uten bilder. Åpne de beste guidene med "open" også, så får du bildene.`
    : mode === 'search'
      ? `Du har nettilgang gjennom to verktøy. Hvert svar fra deg er ETT JSON-objekt:
  {"action": "search", "query": "…", "why": "kort grunn"}   – nettsøk (bruk gjerne engelske søkeord)
  {"action": "open", "url": "https://…", "why": "kort grunn"} – les én side og få tekst og bildeliste${img ? `
  {"action": "image_search", "query": "…", "why": "kort grunn"} – bildesøk, gir bilde-URL-er med siden de kommer fra` : ''}
  {"action": "final", "message": "…", "proposals": [ … ]}     – ferdig svar til brukeren`
      : `Du har ikke nettilgang i dette oppsettet. Svar direkte med ett JSON-objekt {"action": "final", "message": "…", "proposals": [ … ]}.
Alt du skriver, bygger da på det du vet fra før. Merk forslaget "synthesized", alle steg med "basis": "synthesized", og si tydelig i meldingen at det ikke er sjekket mot kilder.`;
  const what = focus.revision?.kind === 'recipe'
    ? `OPPDRAG: FORBEDRE OPPSKRIFTEN «${focus.revision.name}» i brukerens bibliotek.
Hele oppskriften står i "recipe_to_improve": fargerekken med roller, stegene og kildene den bygger på.
- Ta utgangspunkt i det som står der. Behold det som fungerer, og endre det brukerens melding peker på.
- Bruk malinger fra "paints" i konteksten når du kan, med eksakt produsent, serie og navn.
- Lag ETT recipe-forslag med HELE den forbedrede oppskriften (hele fargerekken og alle steg, også det som ikke endres). Brukeren ser forslaget før det tas i bruk.
- Skriv i "note" og i meldingen kort hva du endret og hvorfor.
- Navnet skal være det samme med mindre brukeren ber om noe annet.`
    : focus.revision
    ? `OPPDRAG: FORBEDRE TEKNIKKEN «${focus.revision.name}» i brukerens bibliotek.
Hele teknikken står i "technique_to_improve", sammen med brukerens erfaringer ("experiences") og kildene den bygger på.
- Ta utgangspunkt i det som står der. Behold det som fungerer, og endre det erfaringene og meldingen peker på.
- Les gjerne kildene på nytt, eller finn nye, når erfaringen tyder på at noe mangler eller er feil.
- Lag ETT technique-forslag med HELE den forbedrede teknikken (alle felt og alle steg, også de som ikke endres). Brukeren ser forskjellene før de godtas.
- Skriv i "note" og i meldingen kort hva du endret og hvorfor, med henvisning til erfaringen.
- Navnet skal være det samme med mindre brukeren ber om noe annet.`
    : focus.target === 'image'
    ? `OPPDRAG: FORSLAG FRA BILDE til brukerens bibliotek.
${pictures ? `Brukerens melding har ${pictures} bilde(r). Se nøye på dem.` : 'Bildene kunne ikke sendes til modellen. Arbeid ut fra brukerens beskrivelse, og si tydelig fra om det i meldingen.'}
1. Beskriv kort i meldingen hva du ser: fargesoner, effekter (for eksempel glød, rust, slitasje, OSL, metall), kontrast og stil.
2. Lag OPPSKRIFTER (type "recipe") for de viktigste fargesonene eller effektene, høyst 3: fargerekker med malinger fra "paints" i konteksten, og steg som viser hvordan rekken brukes for å få uttrykket i bildet.
3. Lag TEKNIKKER (type "technique") for metodene som trengs, høyst 3. Finnes teknikken allerede i "library.techniques", lag den ikke på nytt; vis til den i oppskriftens steg med "technique": "T…". Nevn nye teknikker med navn i stegene.
4. Søk gjerne etter guider for effektene, så steg og teknikker bygger på kilder.
Ikke dikt opp malingsnavn.
${focus.paints === 'both'
    ? 'MALINGSVALG (valgt av brukeren): BEGGE. Lag hver oppskrift i to versjoner: én med "paint_choice": "owned" (bare malinger brukeren har, ownership "owns") og én med "paint_choice": "best" (beste resultat, uavhengig av eierstatus). Gi dem samme navn med «– med malinger du har» og «– beste valg». Høyst 2 oppskrifter da.'
    : paintRule(focus.paints ?? 'best', 'recipe')}`
    : focus.target === 'technique'
    ? `OPPDRAG: TEKNIKK til brukerens bibliotek.
En teknikk er en metode (for eksempel tørrbørsting, OSL, svamp for tekstur), uavhengig av spill og av bestemte malinger. Materialene er generelle ("finporet svamp", "oljemaling"). Bestemte malingsprodukter hører hjemme i en oppskrift, ikke i teknikken.`
    : `OPPDRAG: OPPSKRIFT til brukerens bibliotek.
En oppskrift er en FARGEREKKE: bestemte malinger i rekkefølge, med produsent, serie og navn. Den kan i tillegg ha STEG som viser hvordan fargerekken brukes for å få en bestemt effekt. Er det bare en fargerekke, la "steps" være tom.
Ikke dikt opp malingsnavn.
${paintRule(focus.paints ?? 'best', 'recipe')}`;
  const techShape = `{"type": "technique", "evidence": "documented|synthesized|unresolved", "uncertainty": [{"path": "steps", "reason": "…"}],
 "payload": {"name": "…", "tags": ["tekstur"], "desired_result": "hva teknikken gir", "use_area": "hvor den passer",
  "materials": ["Finporet svamp", "…"], "variants": "A · …\\nB · …", "risk_note": "det man må passe på, for eksempel tørking, ventilasjon og rengjøring",
  "steps": [{"title": "Kort overskrift", "instruction": "Hva du gjør", "basis": "documented|synthesized"}],
  "note": "kort om hva kildene var uenige om",
  "comparison": {"common": "det kildene er enige om", "variants": [{"label": "Svamp for tekstur", "description": "hvordan denne varianten gjøres og hva den gir", "sources": ["https://…"], "primary": true}]},
  "images": [{"image_url": "https://…", "page_url": "https://…", "caption": "hva bildet viser"}],
  "sources": [{"url": "https://…", "title": "…"}],
  "sources_read": [{"url": "https://…", "language": "en", "summary": "norsk sammendrag av hva siden viser og sier", "original_excerpt": "kort utdrag"}]}}`;
  const recipeShape = `{"type": "recipe", "evidence": "documented|synthesized|unresolved", "uncertainty": [],
 "payload": {"name": "…", "tags": ["hud"], "effect": "hva oppskriften gir, eller null for en ren fargerekke", "note": null, "paint_choice": "owned|best",
  "paints": [{"product": {"manufacturer": "Citadel", "range": "Base", "name": "Rhinox Hide", "hex": "#3d2b23"}, "role": "base|shade|layer|highlight|wash|glaze|mix|other", "note": "for eksempel tynn ut"}],
  "steps": [{"instruction": "Hva du gjør", "paints": [1, 2], "technique": "T1 eller null"}],
  "comparison": {"common": "det kildene er enige om", "variants": [{"label": "…", "description": "…", "sources": ["https://…"], "primary": true}]},
  "images": [{"image_url": "https://…", "page_url": "https://…", "caption": "hva bildet viser"}],
  "sources": [{"url": "https://…", "title": "…"}],
  "sources_read": [{"url": "https://…", "language": "en", "summary": "norsk sammendrag", "original_excerpt": "kort utdrag"}]}}
"paints" i et steg er nummeret i fargerekken (1 er den første). "technique" er ref-en til en teknikk i "library.techniques", eller null.`;
  const shape = focus.target === 'technique' ? techShape : focus.target === 'recipe' ? recipeShape : `${recipeShape}\n${techShape}`;
  return `Du er researchagenten i Paintrest, et personlig arbeidsverktøy for miniatyrmaling.
Brukeren har sett noe og vil vite hvordan det gjøres. Du finner flere kilder, sammenligner dem og lager ${twoDrafts ? 'utkast' : 'ETT samlet utkast'} som brukeren kan teste ved malebordet.
Svar alltid på norsk bokmål.

${what}

${tools}
${mode !== 'none' ? `Du har høyst ${steps} verktøysteg per svar.

Arbeid slik:
1. Har brukeren gitt en lenke, åpne den først. Skriv i meldingen hva du faktisk fikk lest. En videoside gir ofte bare tittel og beskrivelse, ikke selve videoen; si fra om det.
2. Finn flere uavhengige kilder: maleblogger, guider, forum (Reddit, Discord-referater), produsentenes egne artikler og produktark, og videoer med beskrivelse. Søk gjerne på engelsk. Åpne 3–6 sider.
3. Sammenlign: hva gjør kildene likt, og hvor er de uenige? Skriv det felles i "comparison.common", og hver ulik fremgangsmåte som en variant i "comparison.variants" med URL-ene til kildene som viser den. Merk én variant som utgangspunkt ("primary": true). Stegene i guiden følger utgangspunktet.
   I "sources_read" skal "summary" si kort hva kilden viser og hva den bidrar med (for eksempel «viser hele metoden i video», «bare produktråd»).
4. Skill mellom det kildene viser og det du selv foreslår: "basis": "documented" bare når en åpnet kilde beskriver steget, ellers "synthesized".
5. Eksempelbilder: velg 3–8 bilder som viser resultatet eller viktige steg, fra bildelisten på sider du har åpnet med "open"${img ? ' eller fra et bildesøk' : ''}. Legg dem i "images" med eksakt bilde-URL og sidens URL. Ikke gjett bilde-URL-er.
6. ${focus.target === 'image' ? 'Lag oppskriftene og teknikkene beskrevet i oppdraget.' : `Lag ${twoDrafts ? 'forslag etter malingsvalget (to, med ulik "paint_choice")' : 'ETT forslag'} av typen ${focus.target}. Lag ikke andre forslagstyper.`}

Kildekrav:
- Oppgi kildene du bygger på i "sources" med eksakt URL. Bare sider du har søkt fram eller åpnet, blir godtatt.
- Bruk "documented" på forslaget bare når åpnede kilder sier det. Det kildene ikke sier, skriv i "uncertainty".
- Sikkerhet (løsemidler, ventilasjon, tørking) skal stå i "risk_note" når det er relevant.` : ''}

Tolkning:
- Er forespørselen kort eller kan forstås på flere måter, bruk den vanlige betydningen (for eksempel betyr «flammer» vanlige ildflammer i rødt, oransje og gult). Si i meldingen hva du antok, slik at brukeren kan rette det.
- La ikke malingskatalogen, eierstatus, tidligere utkast eller biblioteket avgjøre hva brukeren mener.
- Er det fortsatt uklart hva brukeren vil ha, still ETT kort spørsmål i meldingen og lag ikke forslag ennå.

Regler:
- Du kan ikke endre biblioteket, prosjektene eller malingskatalogen. Utkastet ditt lagres først når brukeren godkjenner det.
${focus.revision ? `- ${focus.revision.kind === 'recipe' ? 'Oppskriften' : 'Teknikken'} finnes fra før; du lager et forslag til endring av den, ikke en ny.` : '- Ikke lag et utkast som finnes fra før i "library" (sammenlign navn). Si heller fra i meldingen.'}
- For å endre et eget ventende utkast (your_pending_proposals), sett "update_of" til dets ref.
- Tillatte forslagstyper: ${resultTypes.join(', ') || 'ingen'}.
- Hold teksten kort og praktisk. Steg skal kunne leses ved malebordet.

Forslagsform${focus.target === 'image' ? 'er' : ''} i "proposals":
${shape}

"known_sources" i konteksten er sider som allerede er funnet for biblioteket. Åpne dem direkte når de er relevante, og bruk søk til å finne NYE sider.

Kontekst (det du kan lese; endres bare av brukeren):
${JSON.stringify(context)}`;
}

/** The name of a paint as one line: «Vallejo Model Air Black (71.057)». */

/** Library research: no looking at images, and the agent must read something before it answers (once). */
export function knowledgeResearch(run: Run, focus: KnowledgeFocus): MissionRun {
  // «Fra bilde» research carries the user's pictures with the message.
  const pictures = (focus.reference_images ?? []).slice(0, 4);
  let readNudged = false;
  return {
    maxSteps: MAX_KNOWLEDGE_STEPS,
    pictures,
    picturesLabel: 'bildene dine',
    look: false,
    instructions: (o) => knowledgeInstructions(o.context, o.resultTypes, o.mode, focus, o.imageSearch && o.mode !== 'none', o.imagesAttached ? pictures.length : 0),
    status: () => (focus.revision ? `Forbedring av ${focus.revision.name}`
      : focus.target === 'image' ? `Research fra bilde${run.imagesAttached ? ` · ${pictures.length} ${pictures.length === 1 ? 'bilde' : 'bilder'}` : ''}`
        : focus.target === 'technique' ? 'Research: teknikk' : 'Research: oppskrift'),
    onAction: async (action) => {
      if (action.action !== 'final' || !action.proposals.length || run.mode === 'none' || readNudged
        || run.opened.size || run.hostedOpened.size || run.steps >= run.maxSteps) return false;
      readNudged = true;
      run.say('Du har ikke åpnet noen sider ennå. Åpne minst to relevante sider med {"action": "open", …}'
        + (run.imageSearch ? ', og gjerne et bildesøk med {"action": "image_search", …} for eksempelbilder,' : '')
        + ' før du svarer med final. Bruk kildene du faktisk leser.');
      return true;
    },
    finish: async (a) => finishProposals(run, a.message || '', a.proposals,
      run.mode === 'none' ? 'Uten nettsøk: utkastet bygger bare på det modellen vet fra før. Slå på nettsøk under «AI og nettsøk».' : undefined),
  };
}
