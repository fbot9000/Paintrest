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
- Detaljene står under «Maleplan» i «Reglene i koden, per område».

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

## Reglene i koden, per område

Flyttet fra AVVIK.md 9. desember 2026 (R-3 steg 2), med teksten nesten uendret. Avsnittene sjekkes mot koden når ARKITEKTUR skrives på nytt i R-3 steg 4. Valgene agentene tok selv, og som du ikke har godtatt, står i [testversjoner/neste.md](testversjoner/neste.md).

### Data og transaksjoner

- **Sletting er skjuling** (`deleted_at`), slik at «Gjenopprett» virker overalt. Unntaket er malinger, som kan slettes for godt etter at de er skjult (se «Malingene»). Fysisk sletting av annet og en papirkurv er ikke avklart.
- **Enkeltfigur betyr én figur.** Når `grouping = single`, settes `physical_count` til 1.
- **`openPart` skriver ikke `change_record`.** «Sist åpnede del» er et minne for grensesnittet, ikke en endring av innhold.
- **Kobling til BGG** matcher utvidelser på navn: en manuell utvidelse med samme navn som en utvidelse fra BGG får thing-id i stedet for at det lages en ny rad.
- **Datamappen er et filbasert mellomsteg** før en ekte database. Hele tilstanden lagres hver gang. Tabellene og radformatet følger skjemaet fra november, så overgangen til SQLite eller PostgreSQL blir en flytting av rader, ikke en ny modell. Valget av database og tilgang fra iPad utenfor maskinen er ikke tatt. Skjemaets `content_revision` per rad er uendret, og samtidighet styres med revisjonen av hele fila (se «Lagring»).
- **Nye felt er valgfrie**, så eldre data trenger ingen migrering, og skjemaversjonen økes ikke for dem. Felt som er lagt til utover skjemaet fra november:
  - `paint_product`: `swatch_hex`, `swatch_estimated`, `product_code`, `image_file_id`, `image_source`
  - `game`: `website_url`, `cover_source`
  - `ai_credential`: `base_url`, `hosted_search`
  - `miniature_subject`: `identity`, `identity_rejected`
  - `source.role`, `source_asset.image_kind` (konseptillustrasjon, offisielt bilde, malt eksempel eller annet), `source_link.suggested_by_task_id`
  - `research_proposal`: `ref` (F1, F2 …, så agenten kan vise til egne utkast), `last_error` (hvorfor en godkjenning stoppet), `applied_target_id`, og `dismissed` og `closed_by` i nyttelasten
  - `research_message.model_id` (hvilken modell som svarte)
  - `task_scope`: `subject_focus`, `game_focus`, `paint_choice`, `image_file_ids`
  - `paint_plan_version.summary`, `ProductRef.product_id` i planteksten
  - `local_deviation`: `closed_as`, `closed_in_version_id`, `carried_from_id`
  - `shopping_need`: `origin`, `created_at`, `updated_at`
- **Testbrytere på serveren:** `PAINTREST_ALLOW_LOCAL_FETCH=1` og `PAINTREST_SEARCH_BASE_URL` brukes bare i tester mot simulerte tjenester. De skal ikke settes ved vanlig bruk.

### Agentens oppgaver

- **Hvilke oppgaver som finnes:**
  - Agentpanelet har én åpen oppgave per prosjekt, uten merke. «Ny oppgave» lukker den åpne og starter en ny. En åpen oppgave fra før merkene kom, blir panelets.
  - Bildejakt og maleplan har hver sin `research_task` per miniatyr, merket med `task_scope.subject_focus` (`{ subject_id, kind: 'images' | 'plan' }`) ([beslutningen](beslutninger/2026-11-11-egne-oppgaver-for-verkstedet.md)). En tur i panelet deler da aldri samtale med en kjøring i verkstedet, og de kan gå samtidig.
  - Kartleggingen har `task_scope.game_focus`, med resultattypene `reference_selection` og `catalog_subject`. Eldre kartleggingsoppgaver får `catalog_subject` når de kjøres igjen.
  - Research til biblioteket har `area_kind = new_knowledge`, `work_project_id = null`, `allow_new_knowledge = true` og resultattypen `technique` eller `recipe` (begge for «Fra bilde»).
  - Spillfakta (`focus.kind = 'game_info'`, høyst 10 steg) og produktbilder (`focus.kind = 'paint_image'`, høyst 8 steg) lager ingen oppgave, meldinger eller forslag. Svaret ligger i kjøringen i nettleseren til du bruker det eller lukker panelet. Sidene agenten leser der, lagres derfor ikke som kilder.
- **Resultattypene:** Prosjektoppgaver får `catalog_subject`, `paint_plan`, `reference_selection`, `catalog_change` og `plan_revision` (`IMPLEMENTED_TYPES`). `game_identity`, `palette_entry` og `project_method` fra skjemaet brukes ikke. Når Paintrest får en ny type, legges den til på åpne prosjektoppgaver i det øyeblikket du starter en runde (`syncResultTypes`), med `change_record` og `initiated_by = user`. Agenten kan ikke gjøre det selv. Kartleggingen får ikke nye typer automatisk.
- **Omfanget sjekkes i nettleseren.** Kommandolaget kjører i nettleseren, så sjekken av omfanget og godkjenningen kjører der (`src/data/research-scope.ts` og `src/data/research-commands.ts`). Serveren lagrer hele tilstanden og sjekker bare revisjonen, ikke innholdet. Den kontrollerer agentens svar (kilder og bilder) før nettleseren får dem. Når databasen kommer, flyttes sjekkene til serveren, med samme regler.
- **Agenten endrer direkte i prosjektet, med angre** ([stor frihet](beslutninger/2026-11-10-agenten-far-stor-frihet-i-prosjektet.md), [direkte med angre](beslutninger/2026-11-10-agenten-endrer-direkte-med-angre.md)). I runder fra agentpanelet tas endringene i bruk med en gang: nye, endrede, delte, sammenslåtte og slettede miniatyrer, og maleplaner der alle malingene finnes i katalogen. Hver runde blir ett endringssett (`agent_change_set`, skjemaversjon 4) med før- og etterbildet av hver rad. «Angre» fører alt tilbake samlet, og nektes uten å endre noe hvis en rad er endret etterpå. Forslagene ligger igjen som logg (`change_set_id`), og `change_record` skrives som før, med `undo` ved angre.
  - **Det som venter på deg:** en ny versjon av en plan med åpne notater, bildeutvalg, planer med malinger som ikke finnes i katalogen, og runder du starter fra en egen visning (bildejakt, maleplan, «Planen virker ikke»).
  - **Det som står fast:** Hvert forslag godkjennes i én transaksjon, og «Godkjenn alle» finnes for forslag som ikke trenger valg. En ny planversjon stopper hvis planen er endret siden forslaget ble laget. Sletting skjuler bare. Deling og sammenslåing lager nye miniatyrer og skjuler originalene. Agenten kan ikke røre noe utenfor arbeidsprosjektet: andre prosjekter, malingskatalogen (nye malinger krever ditt valg) eller biblioteket.
  - Sonen «ferdig» fra beslutningen er ikke i bruk.
- **Duplikater:** `writeProposal` avviser et nytt `catalog_subject` hvis navnet eller det offisielle navnet (uten hensyn til store og små bokstaver) finnes på en miniatyr i prosjektet, eller på et ventende forslag i en åpen oppgave i prosjektet. Det gjelder også agentpanelet, der endringer ellers tas i bruk direkte.
- **Utvidelser:** Instruksen sier at bare figurer fra grunnspillet og utvidelsene i prosjektet skal foreslås. Foreslår agenten likevel en ukjent utvidelse, står det på forslaget, og miniatyren får en usikkerhet når den legges til.
- **Beskjed underveis (`POST /api/agent/hint`):** Nettleseren gir hver bildejakt en `run_id`. Merker du en side mens jakten går, legger serveren beskjeden i en kø for kjøringen, og agenten får den før neste steg. Køen finnes bare i serverens minne mens kjøringen går.

### Kilder og bilder

- **Sider agenten åpner, lagres som utkast:** `source` med `retention = draft` og `created_by_task_id`, med agentens sammendrag og et utdrag på originalspråket som kildelag (`source_layer`: `original`, og `translation` på norsk). Oversettelsen er laget av modellen og ikke kontrollert. Utkastene vises som «Funnet av agenten» for alle miniatyrene i spillet, og agenten får dem i `known_sources` (med `role`, `shows_confirmed` og `shows_suggested`). De blir `kept` når du lagrer bilder eller godkjenner et forslag som bruker dem. En kilde med samme adresse gjenbrukes.
- **Kartleggingen** lagrer også sider den bare så i et søk (for eksempel Reddit). `source.role` (`official`, `painted`, `guide` eller `other`) og sammendraget settes bare på sider som hører til prosjektet. Hvilke miniatyrer en side viser, lagres som `source_link` med `use = evidence` og `suggested_by_task_id` («Trolig figuren»). Når du bekrefter, tømmes feltet, og lenken blir ditt merke. Fjerner du den, skjules lenken, og en senere kartlegging foreslår den ikke igjen. En side et annet spill bruker, kan få lenken, men rolle og innhold endres ikke (grunnregel 1, [grunnreglene](beslutninger/2026-11-10-grunnregler-for-agentens-frihet.md)).
- **«Viser figuren»** lagres som `source_link` med `use = evidence` til miniatyren, og kilden blir `kept`. Å fjerne merket skjuler lenken. Kildene til en godkjent `catalog_subject` har samme slags lenke.
- **Videoer og guider:** En video lagres som `source` med `kind = video` og `source_link.use = method`, uten fil. En maleguide lagres som `kind = guide` og `use = method`. Et forslag kan ha bare videoer eller bare guider. YouTube-adresser i ulike former (`youtu.be/…`, `watch?v=…&t=…`, `/shorts/…`) regnes som samme side.
- **Bilder lastes ned når du lagrer dem**, gjennom serveren, og lagres som `stored_file`. Bildeadressen står i `source_asset.locator`, og sidens adresse i `source.url`. Kan originalen ikke hentes, brukes søketjenestens lille kopi (`thumbnail_url`).
- **Serverens kontroll av bilder:** Et bilde godtas bare fra bildelisten på en side agenten har åpnet, eller fra et bildesøk (`image_search`), i samme kjøring. Et bilde fra bildesøket kan lagres uten at siden er åpnet. Kilden blir da siden søketjenesten oppga. Guider godtas bare når de er åpnet eller funnet i et søk.
- **Fordel bildene** (`placeImages`): Å lagre bilder fra et `reference_selection` er ikke en godkjenning av hele forslaget. Bildene lastes ned og lenkes til miniatyren (`visual_reference`), med agentens sammendrag av sidene. Et forkastet bilde legges i `payload.dismissed`, så det kan angres. Når alle bildene er lagret eller forkastet, og forslaget verken har videoer eller guider, får det `decision = approved` (minst ett lagret) eller `rejected`, og `closed_by = 'images'`. Angrer du, åpnes det igjen. Et forslag du selv har forkastet, åpnes ikke igjen. Et bilde som er lagret på én miniatyr, regnes som brukt i alle forslag.
- **Ny illustrasjon skjuler ikke den gamle.** Velger du et annet bilde som illustrasjon (`official_asset_id`), lenkes det forrige til miniatyren som referansebilde.
- **Figuren** (`miniature_subject.identity`): offisielt navn, andre navn, utgave, rolle eller fraksjon, beskrivelse, opptil tre offisielle bilder (`concept_art`, `official` eller `render`), maler, sikkerhet, begrunnelse og kilder, med status `proposed` eller `confirmed`. Agenten skriver den som `proposed` etter en bildejakt eller kartlegging, med `change_record` (`initiated_by = agent`). Den skriver aldri over en bekreftet figur, og ikke i et annet prosjekt. «Feil figur» flytter navn og bilder til `identity_rejected` (høyst 5).
- **Bildejakt og kartlegging:** Svarer agenten med `final` før siste fase, holder serveren svaret og slår det sammen med svaret på slutten. `anchor` fra før tolkes som `identify` med ett bilde. `look` med `compare_with` viser de offisielle bildene av opptil fire miniatyrer først. En miniatyr du har bekreftet, kan ikke identifiseres på nytt.

### Spillet

- `game.cover_source` (`image_url`, `page_url`, `page_title`) settes bare når illustrasjonen tas fra nettet, og fjernes når du laster opp et eget bilde eller fjerner illustrasjonen.
- **Spillfakta:** Ingenting skrives før «Bruk valgte». Fakta skrives med `updateGame` og illustrasjonen med `setGameCover`, med `change_record` og `initiated_by = user`.
- **Serveren sjekker spillfakta** (`verifyGameInfo`): År og utgiver beholder kilden bare når agenten har åpnet siden eller fått den i et søk i samme kjøring. De merkes «sjekket» når verdien står i sidens tekst, eller i søketreffets tittel og utdrag. Et år utenfor 1800 til to år frem i tid avvises. Nettsiden må være åpnet eller funnet med eksakt adresse, ellers fjernes den, etter én beskjed til agenten om å åpne den. Svarer agenten uten å ha åpnet noen side, sendes den tilbake én gang.
- Agentene får nettsiden i prosjektets kontekst (`project.website`).

### Maleplan

- **Godkjenning av en plan fra agenten** skriver i én transaksjon: planversjonen med `summary`, `palette_entry` med `scope_kind = subjects` for miniatyren (delen i `note`, rollen i `role_label`, og `content_revision` økes), lenker med `use = method` til kildene som ble brukt, og en omtrentlig farge på malinger som opprettes som ubekreftet. Du kan redigere forslaget før det tas i bruk (`editPlanProposal`), men ikke bytte miniatyren det gjelder.
- **Malingsvalget** ([du velger malingene selv](beslutninger/2026-11-11-du-velger-malingene-selv.md)): Instruksene har ikke «foretrekk malinger brukeren eier». Har du ikke valgt, velger agenten det som passer best og sier hvilke malinger du ikke har. Forslaget viser hvilket valg det bygger på (`paint_choice`). En miniatyr har én plan om gangen, så «Begge» finnes bare i biblioteket.
- **Bildene og guidene:** De valgte bildene sendes som `input_image`. Avviser modellen bilder, fortsetter oppdraget uten dem. Maleplanen får også lagrede guider og maleguidene for spillet (`game_guides`).
- **«Planen virker ikke»** starter en kjøring i miniatyrens egen planoppgave (`subject_focus.kind = 'plan'`), med planen åpnet som revisjonsmål (`openRevisionTarget`). Forslaget blir en `plan_revision` med `base_version_id`, og godkjenningen stopper hvis en nyere versjon er tatt i bruk i mellomtiden. Problemet (`PlanFocus.problem`: tekst, og delen eller null for hele planen) står i instruksen. Serveren kutter teksten til 1500 tegn og delnavnet til 120. Painting Mode sender de fire første referansebildene, illustrasjonen først. Et planforslag for en annen miniatyr i planoppgaven avvises.
- **Teknikk og oppskrift i et steg:** `plan_step.technique_version_id` og `recipe_version_id` peker på `technique.id` og `recipe.id` så lenge biblioteket ikke har versjoner. Kolonnenavnene er beholdt, så versjoner kan innføres senere. Steget peker på oppskriften, men får ikke malingene fra den. Skjulte teknikker og oppskrifter tilbys ikke, men et steg som bruker en, beholder den, og Painting Mode viser den uten lenke. Agenten oppgir ikke lenkene. Et steg den beholder, får lenkene fra forrige versjon. «Bruk i prosjekt» fra biblioteket er ikke bygget.
- **Notater i en ny versjon:** Du velger hvilke som bakes inn (`baked_deviation_ids`). Et bakt notat får `closed_as = 'baked'` og `closed_in_version_id` på den gamle versjonen. De andre kopieres til den nye versjonen med `carried_from_id`, og originalen får `closed_as = 'carried'`. Mister et notat steget sitt, følger det med på delen, og mister det delen, gjelder det hele planen (`element_id = null`). Agenten får de åpne notatene i konteksten (`plan.open_deviations`) og blir bedt om å beholde navnene på delene og teksten i stegene den ikke endrer.
- **«Marker ferdig»** forsegler de åpne notatene, og de vises ikke lenger. For en malegruppe forsvinner de da også for figurene som gjenstår. Dialogen sier det.
- **Notattypene** er `note`, `swap_product`, `change_instruction` og `extra_step`. Endret blanding finnes ikke.
- **Eksakte produkter:** En plan du skriver i Paintrest, peker på produktet med id (`ProductRef.product_id`), også når produktet er skjult. Agentens referanser har ikke id og kjennes igjen med `matchProduct`.

### Malingene

- **`identity_status`:** En maling du legger inn eller lagrer med produsent og navn, blir `confirmed`. I en import blir den `confirmed` bare når den har produsent og AI-en ikke har tvil igjen. Malinger agenten oppretter fra en plan, er `unconfirmed`.
- **Samme maling** kjennes igjen på kode (med samme produsent), ellers på navn der produsent, serie og kode ikke motsier hverandre (`findProduct`). Navn sammenlignes uten store bokstaver, aksenter og tegnsetting, og noen produsentnavn regnes som like («The Army Painter» = «Army Painter», «Games Workshop» = «Citadel»). Skjulte malinger matches også: en import eller et nytt tillegg tar den skjulte raden i bruk igjen. Rader med produsent og kode matches før rader uten.
- **Eksempelmalinger** i eksisterende data kjennes igjen ved at de ble laget i samme øyeblikk som arbeidsrommet (`paint_product.created_at = workspace.created_at`) og ikke har noen `change_record`. «Fjern eksempelmalingene» skjuler dem og fjerner `inventory_entry`-radene. Ingenting fjernes automatisk ved oppstart. `buildSampleData` lager ingen malinger, og testene ber om de gamle med `examplePaints: true` ([beslutningen](beslutninger/2026-11-11-malingssamlingen-er-brukerens-egen.md)).
- **Tilbakestill eksempeldata** beholder malingssamlingen (`paint_product`, `inventory_entry` og deres `change_record`) og handlelisten, men ikke eksempelmalingene eller handlelistens koblinger til de gamle prosjektene.
- **Import med AI (`POST /api/paints/interpret`):** Ett modellkall per del, uten nettsøk. Modellen svarer med JSON (`read`: malinger, linjer den hoppet over og spørsmål; `discuss`: endringer `update`/`add`/`remove`, besvarte og nye spørsmål). Serveren fjerner linjer som ikke var med i forespørselen, ukjente typer og ugyldige farger, og merker felt som ikke står i teksten din som gjettet. Kan svaret ikke leses, spør serveren én gang til, og nettleseren deler så delen i to.
- **Filer:** `.xlsx` leses i nettleseren uten bibliotek (zip-katalogen og `DecompressionStream('deflate-raw')`), bare celleverdier. `.xls`, `.ods`, `.numbers`, PDF og Word leses ikke.
- **Malingstypene:** wash under `shade`, speedpaint og Xpress under `contrast`, lakk og medium under `medium`, effekter og tekstur under `technical`, og ink, dry og air under sine egne typer ([beslutningen](beslutninger/2026-11-24-malingstyper-ink-dry-air.md)). Serien (`range_name`) beholder det presise navnet. Malinger fra før utvidelsen beholder typen sin til du endrer den. Importen uten AI kjenner igjen ink, dry, air, layer og base i Type-kolonnen.
- **Slett for godt** (`purgeProducts`) går bare for skjulte malinger. I samme transaksjon fjernes `step_material`, `mix_component` (og en `mix_group` uten komponenter), åpne notater som bytter til eller fra malingen, `palette_entry`, `recipe_paint` (og pekerne fra `recipe_step.paint_ids`) og `inventory_entry`. Stegene og oppskriftene blir stående. Forseglede notater og `paint_completion.deviation_snapshot` røres ikke, og visningene hopper over en maling som ikke finnes. `change_record` får `delete`, og serveren tar en sikkerhetskopi først.
- **Produktbilder:** `image_file_id` peker på en `stored_file` med `purpose = product`, og `image_source` har samme form som `game.cover_source`. Et opplastet bilde har ingen kilde. Et byttet eller fjernet bilde merkes som slettet i `stored_file`. Serveren beholder bare bilder fra en side agenten har åpnet eller fra et bildesøk (`verifyPaintImages`), produsentens først. Bildet vises gjennom `ProductName`.
- **Malekjeder** er vanlig research til biblioteket for én oppskrift (`startKnowledgeTask('recipe')`), med malingsvalget `owned` eller `best`. Første melding ber om kjeden (`chainPrompt`) ([beslutningen](beslutninger/2026-11-24-malekjeder-er-oppskrifter.md)). Oppskriftene en maling er med i, regnes ut fra `recipe_paint` (`recipesWithPaint`).

### Handlelisten

- **Tabellene** er `shopping_need` og `shopping_need_project`, med `product_id` unik per arbeidsrom og `priority` (`necessary`, `recommended`, `wishlist`). `origin` er `manual` når du la til malingen selv, og `plan` når raden bare holder prioriteten for en maling planene trenger ([beslutningen](beslutninger/2026-11-24-handleliste-fra-planene-og-manuelt.md)).
- **Behovene fra planene lagres ikke.** De regnes ut fra den gjeldende, maleklare planversjonen for hver miniatyr (`step_material` og `mix_component`), i `src/domain/shopping.ts`. Slettede miniatyrer og prosjekter teller ikke.
- **«Kjøpt»** setter `inventory_entry` til `owns` med `ownership_source = purchase`, og sletter `shopping_need` og koblingene til prosjekter, med `change_record`.

### Biblioteket

[Biblioteket er ikke låst](beslutninger/2026-11-11-biblioteket-er-ikke-last.md). Planen bak står i [arkivet](arkiv/BIT7-KUNNSKAP.md).

- **Tabellene** (skjemaversjon 5) er `technique`, `technique_step`, `technique_experience`, `recipe`, `recipe_paint` og `recipe_step`. De har ingen versjoner. Du endrer dem direkte, og `change_record` tar vare på historikken.
- **«Godkjent» er et merke** (`status: draft | approved`), ikke en lås.
- **En oppskrift er en fargerekke** (`recipe_paint`), og kan ha en fremgangsmåte (`recipe_step`) der hvert steg kan bruke malinger fra fargerekken og peke på en teknikk.
- **Merkelapper er fritekst** (`tags`). **Kildegrunnlaget kan være tomt** (`evidence: null`, og `basis` på teknikkens steg), som betyr ikke vurdert.
- **Praktisk erfaring lagres ikke.** Den regnes ut fra `technique_experience`: ingen erfaringer gir uprøvd, minst én gir prøvd, og minst én «fungerte» gir vellykket. En erfaring kan ha en miniatyr (`subject_id`). Avkryssing av steg i verkstedguiden lagres ikke.
- **Research til biblioteket:** `checkScope` avviser alt annet enn bibliotekets resultattyper, og prosjektoppgaver kan ikke lage bibliotekforslag. «Lagre i biblioteket» lager raden med status `draft`, og `research_proposal.applied_target_id` peker på den.
  - Agentens sammendrag (kildelag) legges bare på kilder oppgaven selv fant, eller som allerede er lenket til biblioteket. Kilder som hører til et spill, kan få en lenke til biblioteket, men innholdet endres ikke (grunnregel 1, [grunnreglene](beslutninger/2026-11-10-grunnregler-for-agentens-frihet.md)).
  - Serveren nedgraderer steg merket «vist i kilde» til «forslag fra agenten» når ingen kilde i utkastet er åpnet. Svarer agenten med et utkast uten å ha åpnet en side mens den har nettilgang, sendes den tilbake én gang.
  - **Sammenligning:** Utkastet kan ha `comparison` med felles trekk og varianter, som hver peker på kildene sine. Pekere til kilder som ikke er med i utkastet, fjernes. Ved lagring blir variantene tekst i `technique.variants` (eller `recipe.note`), med ditt valg først.
  - **Forbedring:** `task_revision_target` kan ha `target_type = 'technique'` eller `'recipe'`. Fordi biblioteket ikke har versjoner, lagres `updated_at` i `base_version_id`, og godkjenningen stopper hvis `updated_at` er endret etter at forslaget ble skrevet. Status, erfaringer, bilder og lenkede kilder blir værende, og nye kilder legges til. For en oppskrift erstattes fargerekken og stegene, og agenten får hele oppskriften i `recipe_to_improve`.
  - **Eksempelbilder:** Utkastet kan ha `images` fra en åpnet side eller et bildesøk. Bildene du krysser av, lagres som `source_asset` med en `visual_reference`-lenke til teknikken eller oppskriften.
  - **Fra bilde:** 1–4 bilder lagres som `stored_file` (`purpose = import`), og id-ene står i `task_scope.image_file_ids`. Bildene skaleres til høyst 1024 px og sendes som `input_image` med hver melding. Agenten foreslår høyst tre oppskrifter og høyst tre teknikker.
  - **Malingsvalget** står i `task_scope.paint_choice` og gjelder fra neste melding. «Begge» gir to utkast. Korte forespørsler tolkes med sin vanlige betydning, og agenten sier hva den antok.
- **Kilder fra UiB sitt nettsøk:** Paintrest ber UiB om `include: ["web_search_call.action.sources"]`, slik at treffene bak et søk regnes som «sett i søk». Sider UiB sitt verktøy åpnet selv (`web_search_call` med `open_page`), regnes som lest og merkes «Lest via UiB», men Paintrest får ikke teksten. Avviser UiB `include`, prøver Paintrest én gang til uten, og sender det ikke igjen.

### Grensesnittet

- **Klient:** React og TypeScript som webapp med hash-ruting ([beslutningen](beslutninger/2026-11-09-klient-react-og-typescript.md)).
- **Skrift:** DM Serif Display, DM Sans og DM Mono, lastet fra Google Fonts. Valgt ut fra skjermbildene i Figma, ikke kontrollert mot fila.
- **Hovednavigasjon:** «Prosjekter», «Malinger» og «Bibliotek». Research til biblioteket ligger under «Bibliotek» (`/bibliotek/research`). På smale skjermer vises bare logoen.
- **Opphavsrett:** Bilder som lagres, er for personlig bruk som referanse. Kilden og bildeadressen lagres sammen med bildet.
- **Eksempeldata:** Spillet og kildene er plassholdere fra Figma. BGG-oppslaget er simulert, og navnene og thing-id-ene (9000xx) er oppdiktet. De gamle eksempelmalingene, som bare testene bruker, er Citadel-navn med omtrentlige farger.
- **Fargene AI-en foreslår, er anslag.** De vises med «≈» i samlingen og merkes som gjettet i importen.

## Ubekreftet mot de ekte tjenestene

Det som er antatt om UiB, Brave, Tavily, YouTube og de andre tjenestene, og ikke prøvd mot dem, står her ([beslutningen](beslutninger/2026-12-09-kildedokumentene-arkiveres-og-avvik-avvikles.md)). Nye antakelser føres her. Utviklingsmiljøet har ikke nådd noen av tjenestene, så alt er testet mot etterligninger: en simulert modell (en lokal tjener som svarer som Responses API), simulerte søk og lokale sider. Kjedene for bildejakt, kartlegging, maleplan, «Planen virker ikke», spillfakta, produktbilder, malekjeder og research til biblioteket er kjørt i nettleseren mot dem.

- **UiB-API-et:** Adresse, endepunkter og Bearer-autentisering er oppgitt av brukeren. Svarformatet (`data[].id` fra `/models`, og `output[].content[].text` eller `output_text` fra `/responses`) følger OpenAI-konvensjonen. Adressen lagres på `ai_credential` (`base_url`), så den kan endres uten ny kode.
- **Agentens svarformat:** Modellen blir bedt om å svare med ett JSON-objekt. Formatet er ikke lagt inn som `text.format`/`json_schema`, fordi det er ukjent om alle modellene hos UiB støtter det. Svar som ikke kan tolkes, vises som vanlig tekst, og eventuelle forslag i dem leses ikke inn. Instruksene og svarformatet for malingsimporten er heller ikke prøvd.
- **Verktøy gjennom JSON-handlinger, ikke funksjonskall.** Agenten svarer med én handling som JSON i hvert steg: `search`, `open` eller `final`, og i noen oppdrag også `look`, `image_search`, `identify` og `next_phase`. Grensen for verktøysteg per svar er 12 i agentpanelet, 16 for maleplan og research til biblioteket, 30 for bildejakt og 50 for kartlegging (`server/agent/missions/`). Det krever bare vanlige tekstsvar. Det er ikke testet om UiB støtter funksjonskall i Responses API.
- **Nettsøk via UiB:** Agenten sender `tools: [{"type": "web_search"}]` og leser `web_search_call` og `url_citation` fra svaret, som i OpenAIs Responses API. Det er ikke bekreftet at UiB sender verktøyet videre, eller for hvilke modeller. Svarer UiB med feil 400, 422 eller 501 når verktøyet er med, går agenten over til Tavily eller Brave, eller videre uten nettsøk, og panelet sier fra. Sitater fra UiB-søket regnes som søketreff. «Dokumentert» og bilder krever fortsatt at agenten har åpnet siden gjennom Paintrest. `ai_credential.hosted_search` sier om nettsøk via UiB er på (`web_search`, `web_search_preview` eller `off`), og det er på som standard.
- **Bilder til modellen (`look`, `input_image`):** Paintrest henter bildene og sender dem som data-URL, sammen med miniatyrens illustrasjon som referanse når den finnes. Om UiB sender bilder videre, og for hvilke modeller, er ikke bekreftet. Avviser UiB det, fortsetter agenten uten å se på bildene og bruker teksten rundt dem. Høyst 8 bilder vises om gangen.
- **Agentens forslag med åpne notater** og at agenten beholder navnene på delene når den lager en ny planversjon, er bare prøvd i enhetstester.
- **Søketjenestene:** Endepunktene er hentet fra dokumentasjonen til Tavily (`POST /search`, Bearer) og Brave (`GET /res/v1/web/search`, `X-Subscription-Token`). Prisene (Tavily: 1 000 gratis kreditter i måneden, Brave: kreditt på 5 dollar i måneden og kredittkort) er sjekket mot oppslag 9. november 2026.
- **Brave Image Search:** Feltene (`results[].title`, `url`, `source`, `thumbnail.src`, `properties.url`) er hentet fra Braves dokumentasjon slik den er gjengitt i søkeresultater 10. november 2026. Om bildefilene fra Reddit og BoardGameGeek lar seg hente direkte, er ikke kjent. Er de stengt, brukes Braves lille kopi.
- **YouTube og kampanjesider:** YouTube leses via `https://www.youtube.com/oembed?url=…&format=json` (`title`, `author_name`, `thumbnail_url`). Endepunktet er listet på oembed.com, men YouTube har ikke en egen dokumentasjonsside for det. Om Kickstarter og Gamefound slipper gjennom en vanlig sidehenting, og om bildene står i sidedataene, er ukjent.
- **Naver-blogger** leses gjennom mobilvisningen (`m.blog.naver.com`), fordi den vanlige visningen legger innlegget i en ramme.
- **Nettvern:** Sider og bilder hentes av serveren på brukerens maskin. Bare http og https på standardporter er tillatt, private nett blokkeres, og hver omdirigering sjekkes på nytt. Det er ikke beskyttet mot DNS-rebinding mellom oppslag og tilkobling. Det er godt nok for et lokalt verktøy, men ikke for en delt server.
- **Ingen innlogging:** Serveren lytter bare på 127.0.0.1. Kjøres Vite med `--host`, kan alle på samme nett nå `/api` gjennom proxyen, og dermed bruke nøkkelen, men ikke lese den. Hvilket nøkkellager som skal brukes i produksjon, er ikke avgjort.
- **Dra og slipp** er prøvd med mus, ikke med berøring på en ekte iPad. Mellom agentkolonnen og kortene virker det ikke med berøring.

## Tester på GitHub

`.github/workflows/tester.yml` kjører `npm ci`, `npm test` og `npm run build` med Node 22 ved hver push til `main`, ved pull requests og når den startes for hånd. Resultatet står ved hver commit på GitHub, og under «Actions».

## Bygg for innebygd forhåndsvisning

Noen verter tillater bare en enkel `#navn` i adressen. Bygg da med minneruting:

```bash
VITE_ROUTER=memory npm run build
```
