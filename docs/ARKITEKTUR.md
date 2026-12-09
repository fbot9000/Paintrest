# Arkitektur og drift

Hvordan koden er bygd opp, hvor dataene ligger, og hvordan AI-nøkkelen beskyttes.

## Kodestruktur

```
src/domain/types.ts      tabellene fra skjema §6 (snake_case, samme navn)
src/domain/commands.ts   brukerkommandoene: grensesnittet skjermene skriver gjennom
src/domain/views.ts      lesefunksjoner (skjema §9)
src/domain/shopping.ts   handlelisten: hva som står på den, regnet ut fra planene og shopping_need
src/domain/research.ts   kommandoene for agentens oppgaver og forslag
src/domain/plan-versions.ts   hvilke deler og steg som er de samme i to planversjoner, og å bake inn et avvik
src/domain/agent.ts      agentens forslag: formene, malingene de nevner, og hvordan et forslag beskrives
src/domain/agent-normalise.ts   modellens svar sjekket for form: forslag og identifiseringer
src/domain/agent-context.ts   det agenten får lese for en oppgave, og kildene som er kjent fra før
src/domain/paints.ts     malingssamlingen: å kjenne igjen en maling, listene og hvor en maling brukes
src/domain/paint-import.ts   importen av malinger: utkastet, svarene fra AI og importen uten AI
src/data/plan-version.ts  skriver en ny planversjon (brukerens og agentens), med avvik og fremdrift
src/data/local-*.ts      v0-implementasjon av kommandolaget, satt sammen av paint-, plan-, knowledge- og shopping-commands.ts
src/data/research-commands.ts   brukerens kommandoer for agentens oppgaver: turer og godkjenning av forslag (kjører i nettleseren)
src/data/research-scope.ts   hva agenten kan foreslå i en oppgave, og sjekken av omfanget
src/data/agent-commands.ts   det agenten selv kan skrive: utkast, forslag og oppgavens logg
src/data/research-library.ts   agentens utkast til biblioteket: teknikker og oppskrifter
src/data/rows.ts         én skrivevei for miniatyrer, malinger, palettrader, teknikker og oppskrifter, brukt av både brukerens og agentens kommandoer
src/data/server-persistence.ts  lagring gjennom Paintrest-serveren, med revisjon
src/data/seed.ts         eksempeldata
src/agent/runs.ts        agentkjøringene, som fortsetter når du bytter fane eller side
src/agent/runner.ts      én tur med agenten: sender til serveren og lagrer forslagene gjennom agentens kommandoer
src/agent/start.ts       ett sted å starte et oppdrag fra: bildejakt, maleplan, kartlegging, research, spillfakta og produktbilder
src/agent/apply.ts       resultatet av spillfakta og produktbilder, og det du velger å bruke av dem
src/agent/ui/            agentkolonnen (AgentPanel, AgentWork), forslagene og endringene i den (proposals.tsx), agentens meldinger og fremdrift (messages.tsx, også brukt av sidene) og bryteren «Vis agenten» (agentLayer)
src/app/                 oppsettet, rutene og det flere skjermer deler: konteksten, lagringsstatusen, bilder du har limt inn (pasted.ts), dra og slipp av bilder (dragImages.ts) og det simulerte BGG-søket (bgg-fake.ts)
src/features/*           skjermene
src/ui/*                 komponenter og stil som flere områder bruker (også Chip og SearchBox)
server/                  Paintrest-serveren: datamappen, nøklene, modellkall, nettsøk, sidehenting og agenten
server/agent/            agenten på serveren (R-5): loop.ts kjører ett oppdrag steg for steg, mission.ts sier hva et oppdrag er, actions.ts leser JSON-handlingene, verify.ts sjekker kilder og bilder, instructions.ts har den felles instruksen
server/agent/missions/   ett oppdrag per fil: images, plan, knowledge, game-survey, game-info, paint-image og panel (instruks, budsjett, faser og kontroller). index.ts er lista over oppdragene
shared/agent.ts          meldingene mellom nettleseren og serveren for agenten (ResearchInput, ResearchEvent og fokusene)
shared/paint-import.ts   meldingene for malingsimporten
shared/paints.ts         malingstypene (PAINT_KINDS)
shared/url.ts            små hjelpere for adresser (hostOf)
```

### Lagene

Hvert lag importerer bare fra seg selv og lagene i tabellen. `server/layers.test.ts` sjekker det og feiler ved et brudd. Testfilene sjekkes ikke, fordi de kan sette opp data fra hvilket som helst lag.

| Lag | Kan importere |
|---|---|
| `shared/` | ingenting |
| `server/` | `shared/` |
| `src/domain/` | `shared/` |
| `src/data/` | `domain/`, `shared/` |
| `src/ui/` | `domain/`, `shared/` |
| `src/agent/` | `app/`, `data/`, `domain/`, `ui/`, `shared/` |
| `src/features/` | `agent/`, `app/`, `domain/`, `ui/`, `shared/`. Ikke `data/`: skjermene går gjennom `app/` eller `agent/` |
| `src/app/` | alt i `src/` |
| `src/main.tsx` | `app/`, `data/`, `domain/`, `ui/`, `shared/` |

Lagringen melder status gjennom en tilbakekalling (`serverPersistence(setSaveStatus)`), og `FileImage` i `ui/` får adressene til filene fra `FileUrlProvider`, som `app/context.tsx` setter. Derfor trenger ingen av dem `app/`.

`shared/` brukes av både nettleseren og serveren. Typene for det som sendes mellom dem, står bare der, så de to sidene ikke kan skille lag. Filene i `shared/` importerer ikke noe utenfor `shared/`, og de skal virke både i Vite og når Node kjører serveren direkte. Derfor har importene `.ts` på slutten. `src/domain/ai.ts` og `src/domain/types.ts` sender typene videre, så skjermene importerer dem som før.

De fleste sidene lastes først når de åpnes (`route.lazy` i `src/app/App.tsx`, O-10). Prosjektsiden og oppsettet lastes med appen. Hovedfila er da omtrent 410 kB i stedet for 790 kB.

Skjermene skriver aldri rett til data. De kaller `Commands`. Senere erstattes `createLocalCommands` med en klient mot applikasjonslaget og PostgreSQL. Typer, kommandogrensesnitt, lesefunksjoner og skjermer kan stå som de er.

Hver kommando kjører som én transaksjon og skriver `change_record` med `initiated_by = user`. Hvis kommandoen feiler, endres ingenting. `record` og `must` i `src/data/tx-helpers.ts` brukes av alle kommandoene, også agentens (`recordBy` med `initiated_by = agent`).

**Én skrivevei per ting.** En miniatyr, en maling, en palettrad, en teknikk eller en oppskrift opprettes bare i `src/data/rows.ts` (`insertSubject`, `insertProduct` og de andre). Brukerens kommandoer og agentens godkjenning kaller de samme funksjonene, så standardverdiene og kontrollene er de samme. Eneste unntak er eksempeldataene i `src/data/seed.ts`.

**Én regel for å kjenne igjen en maling.** `findProduct` i `src/domain/paints.ts` avgjør om to malinger er den samme: koden, produsenten med andre navn og skrivemåter, navnet og serien. `matchProduct` bruker den for planer, oppskrifter og agentens utkast, og importen bruker den direkte.

Avvik fra dokumentene og antakelser står i [AVVIK.md](AVVIK.md).

## Agenten på serveren

`server/agent/index.ts` er det eneste resten av serveren bruker (`runResearch`). Løkka i `loop.ts` kjenner ingen oppdrag. Den kjører verktøyene og stegene, og spør oppdraget om resten gjennom `MissionRun` i `mission.ts`: instruksen, budsjettet (`MAX_…_STEPS`), statuslinja, fasene, påminnelsene før et svar godtas, og hvordan svaret sjekkes og sendes. Et oppdrag som ikke har en del, får det panelet gjør. `missions/index.ts` velger oppdraget ut fra fokuset, og `missions/panel.ts` er et spørsmål i panelet uten oppdrag. Instruksen som panelet, bildejakten, kartleggingen og maleplanen deler, står i `instructions.ts`.

Et nytt oppdrag krever tre filer for agenten: en fil i `missions/`, én linje i `missions/index.ts` og fokuset i `shared/agent.ts`. TypeScript sier fra hvis linja i `index.ts` mangler. I appen trengs i tillegg en start i `src/agent/start.ts` (og en type i `runs.ts`), og stedet der du bruker resultatet. I nettleseren starter `src/agent/start.ts` hvert oppdrag, og `src/agent/apply.ts` lagrer det du velger fra spillfakta og produktbilder. Forslag som godkjennes i agentkolonnen, går gjennom `src/data/research-commands.ts`. Malingsimporten har sin egen kjøring i `src/features/paints/importStore.ts`.

## Maleplan: nye versjoner

En lagret planversjon endres aldri. En endring blir en ny versjon, og den forrige får `state = superseded`. Alle nye versjoner skrives av `writePlanVersion` i `src/data/plan-version.ts`, både når du lagrer «Rediger planen» (`savePlanVersion`) og når et forslag fra agenten tas i bruk.

Om den gjeldende versjonen er maleklar, står på miniatyren: `plan_state = 'approved'` er maleklar, `'draft'` er under arbeid (navnene er beholdt fra før, så dataene ikke måtte endres). Les det med `isPlanReady` i `src/domain/views.ts`, og endre det med `setPlanReady` eller `ready` i `savePlanVersion`. Brikkene og handlelisten bruker `isPlanReady`.

Notatene ved malepulten er `local_deviation` (R-7: «avvik» heter «notat» i appen, men ikke i koden). Nye notater er `note` eller `swap_product`. `change_instruction` og `extra_step` lages ikke lenger, men vises og bakes inn som før.

Et steg kan vise ett av miniatyrens bilder (`plan_step_asset`, R-7). I planteksten heter det `image_asset_id` på steget, og det følger samme regel som teknikken og oppskriften: utelatt betyr at et steg som finnes i forrige versjon, beholder sitt. `stepImage` i `src/domain/plan-versions.ts` leser det, og `writePlanVersion` skriver det.

- **Samme del i to versjoner:** delen den ble redigert fra (`from_element_id`), ellers samme type og samme navn. **Samme steg:** steget det ble redigert fra (`from_step_id`), ellers samme instruks i samme del. Regelen står i `matchVersion` i `src/domain/plan-versions.ts`.
- **Det som følger med:** åpne avvik du ikke baker inn (kopieres, med `carried_from_id`), avkrysninger (`part_progress`) og gruppetall (`group_progress`).
- **Det som ikke endres:** den gamle versjonens deler og steg, forseglede avvik og `paint_completion`.
- Detaljene og hva som er antatt, står i avvik 42 i [AVVIK.md](AVVIK.md).

## Lagring: datamappen ved siden av prosjektet

Paintrest-serveren eier dataene. De ligger i en fast mappe på maskinen, ikke i nettleseren. Derfor ser du de samme dataene uansett port, nettleser eller fane.

```
~/Skunkworks/Paintrest/      samlemappen
  app/                       dette prosjektet (git)
  data/                      datamappen
    data.json                prosjektene, med revisjonsnummer
    files/                   bildene (files/trash/ for bilder som er fjernet; ingenting slettes)
    backups/                 sikkerhetskopier av data.json, de 30 siste beholdes
    master.key, ai_credential.json, search_credential.json   krypterte nøkler
```

- Serveren bruker mappen `data` ved siden av prosjektmappen. Flyttes samlemappen, følger dataene med ([beslutningen](beslutninger/2026-12-05-samlemappe-for-kode-og-data.md)).
- En annen mappe velges med `PAINTREST_DATA_DIR=/annen/mappe npm run dev`.
- Serveren nekter å starte hvis datamappen ligger i prosjektmappen, slik at nøklene og dataene ikke havner i git ([beslutningen](beslutninger/2026-12-05-datamappen-utenfor-prosjektet.md)).
- Første gang serveren finner en tom datamappe og nettleseren har data fra før, tilbyr appen å flytte dem. Kopien i nettleseren blir liggende urørt.
- Nøkler fra den gamle mappen `.paintrest-data/` i prosjektet kopieres til datamappen ved oppstart.
- Øverst til høyre står det hvor dataene er lagret og når. Feiler en lagring, står det der, og appen prøver igjen hvert 5. sekund.
- Hver lagring sier hvilken revisjon den bygger på. Har en annen fane lagret i mellomtiden, avviser serveren lagringen, og appen ber deg laste inn på nytt. Ingenting overskrives i stillhet.
- Sikkerhetskopi tas ved oppstart, omtrent hvert 10. minutt med endringer, før tilbakestilling og når du trykker «Ta sikkerhetskopi nå» under «⋯ → Innstillinger».
- **Gjenoppretting:** stopp appen, kopier ønsket fil fra `backups/` til `data.json`, og start på nytt.
- Uten server (for eksempel den publiserte forhåndsvisningen) lagrer appen i nettleseren (IndexedDB) og sier det i toppfeltet.

## AI-nøkkel (UiB)

Appen virker fullt ut uten AI. Nøkkelen legges inn under «⋯ → Innstillinger: AI, nettsøk og data». Adressen er fylt ut med UiB sin: `https://models.api.uib.no/v1`.

- Nøkkelen sendes én gang fra nettleseren til Paintrest-serveren (`server/`). Serveren krypterer den med AES-256-GCM og lagrer den i `data/ai_credential.json`.
- Hovednøkkelen ligger i `data/master.key`, eller i miljøvariabelen `PAINTREST_MASTER_KEY` (64 heksadesimale tegn). Begge filene har tilgang bare for eieren. Datamappen ligger utenfor prosjektet og kommer aldri med i git.
- Nettleseren får aldri nøkkelen tilbake, bare de fire siste tegnene.
- Bare `server/provider.ts` bruker den dekrypterte nøkkelen, i ett kall om gangen (`GET /models` og `POST /responses`, `Authorization: Bearer …`).
- Den publiserte forhåndsvisningen på claude.ai har ingen server. Der står det at nøkkelen må legges inn i en lokal kjøring.

```bash
npm test   # også serveren: kryptering, at nøkkelen ikke lekker, feilmeldinger
```

## Ubekreftet mot de ekte tjenestene

Det som er antatt om UiB, Brave, Tavily, YouTube og de andre tjenestene, og ikke prøvd mot dem, skal stå her ([beslutningen](beslutninger/2026-12-09-kildedokumentene-arkiveres-og-avvik-avvikles.md)). R-3 flytter antakelsene fra AVVIK.md hit. Nye antakelser føres her.

## Tester på GitHub

`.github/workflows/tester.yml` kjører `npm ci`, `npm test` og `npm run build` med Node 22 ved hver push til `main`, ved pull requests og når den startes for hånd. Resultatet står ved hver commit på GitHub, og under «Actions».

## Bygg for innebygd forhåndsvisning

Noen verter tillater bare en enkel `#navn` i adressen. Bygg da med minneruting:

```bash
VITE_ROUTER=memory npm run build
```
