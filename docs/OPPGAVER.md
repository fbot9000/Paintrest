# Oppgaver

Hva som skal gjøres, og hvem som gjør det. Hvordan du tar en oppgave og leverer den, står i [PROSESS.md](PROSESS.md).

## Rehabiliteringen (fra 5. desember 2026)

Brukeren har satt funksjonsutviklingen på pause. Til rehabiliteringen er ferdig, tar agentene bare R-oppgavene under, i rekkefølgen og med avhengighetene i [rehabilitering/PLAN.md](rehabilitering/PLAN.md). O-oppgavene venter. Feil som hindrer bruk av appen, kan rettes.

Målet er et like helhetlig, oversiktlig og håndterbart prosjekt som The Educator's Cookbook, ikke bare bedre dokumentasjon. Grunnlaget er [revisjonen](rehabilitering/REVISJON-2026-12-05.md).

**Én agent om gangen** til arbeidsprosessen er avgjort (R-4).

### R-1 Prinsippene og planen for rehabiliteringen i repoet

- **Status:** ferdig (5. desember 2026, se commit-loggen)
- **Avhenger av:** –
- **Berører:** `docs/`, `CLAUDE.md`, `README.md`
- **I dag:** prinsippene er godkjent av brukeren 5. desember, men ligger utenfor repoet. Revisjonen og produktspesifikasjonen er utkast utenfor repoet.
- **Ferdig når:** `docs/PRINSIPPER.md`, `docs/PRODUKTSPESIFIKASJON.md` (utkast) og `docs/rehabilitering/` finnes, beslutningene er skrevet, B-5 er lukket, og CLAUDE.md, PROSESS.md og kildedokumentene viser til prinsippene i stedet for del A av VURDERING.

### R-2 Vurder grensesnittet: hva er verdt å bevare

- **Status:** ferdig (6. desember 2026, se commit-loggen)
- **Avhenger av:** R-1
- **Berører:** `docs/rehabilitering/`, `docs/PRODUKTSPESIFIKASJON.md`
- **I dag:** alle flatene er vurdert ([R-2-grensesnittet.md](rehabilitering/R-2-grensesnittet.md)). Del 1 er besvart 6. desember. Del 2 er besvart samme dag, og vurderingen er godkjent.
- **Ferdig når:** hver skjerm og flyt er vurdert mot prinsippene, med «bevar», «juster» eller «erstatt» og en begrunnelse, og brukeren har godkjent vurderingen.

### R-3 Dokumentene: ett sted for hver ting

- **Status:** ferdig (10. desember 2026, se commit-loggen). Alle seks stegene i planen er gjort
- **Avhenger av:** R-1. D5 er besvart 9. desember ([beslutningen](beslutninger/2026-12-09-kildedokumentene-arkiveres-og-avvik-avvikles.md))
- **Berører:** `docs/`
- **I dag:** hver regel står ett sted, kildedokumentene og AVVIK er arkivert, ARKITEKTUR er bundet til koden med en test, og produktvalgene og ordlisten står i produktspesifikasjonen.
- **Ferdig når:** kriteriene for dokumentene i planen er oppfylt.

### R-4 Arbeidsprosessen

- **Status:** ledig
- **Avhenger av:** D6 i planen
- **Berører:** `CLAUDE.md`, `docs/PROSESS.md`
- **I dag:** push rett til `main`, to spor og egne commits for å ta en oppgave. Ingen har ansvaret for helheten, og eksperimenter havner i `main`.
- **Ferdig når:** PROSESS.md beskriver prosessen brukeren har valgt, med et eget spor for eksperimenter og en fast form for overlevering.

### R-5 Kodegrensene

- **Status:** ferdig 6. desember 2026 (Claude Code-økt på Macen). Alle fem stegene er gjort, og kriteriene for koden er oppfylt. Du ser gjennom det samlet i testversjon 2 (R-8)
- **Avhenger av:** R-1. Steg 1 (felles typer for klienten og serveren, og døde rester) kan starte straks
- **Berører:** `server/`, `src/`
- **I dag:** agenten er spredt over mange filer, og noen ting kan opprettes flere steder (revisjonen 2.7). Etter steg 1 står meldingene mellom klienten og serveren for agenten og malingsimporten i `shared/`, og `hostOf`, `record` og `must` finnes ett sted. Etter steg 2 opprettes hver ting ett sted (`src/data/rows.ts`), og agenten og importen kjenner igjen malinger med samme regel. Etter steg 3 står agenten i `server/agent/`, med ett oppdrag per fil i `missions/`, og i nettleseren i `src/agent/` (kjøringene, start, resultat og agentkolonnen). Etter steg 4 sjekker `server/layers.test.ts` lagene, og Chip, SearchBox og CSS-en for filtre og søk står i `src/ui/`. Etter steg 5 kjenner løkka på serveren ingen oppdrag, et nytt oppdrag krever tre filer for agenten (oppdragsfila, lista i `missions/index.ts` og fokuset i `shared/agent.ts`), og ingen fil er over 600 linjer utenom `types.ts` og testene. Typene for innstillingene (AI-nøkkelen og søket) er ikke flyttet ennå, fordi serveren lagrer en annen form enn den sender.
- **Ferdig når:** kriteriene for koden i planen er oppfylt, uten endring i hva brukeren ser.

### R-6 Datamodellen

- **Status:** ferdig (10. desember 2026, Claude Code-økt på Macen)
- **Avhenger av:** D4 og D13 i planen, begge besvart 10. desember. Stegene står i planen
- **Berører:** `src/domain/types.ts`, `src/data/store.ts`, `server/data-store.ts`
- **I dag:** skjemaversjon 7. Merket `PROTOTYPE` er fjernet, serveren lagrer bare gjeldende skjemaversjon, og v7 er den første migreringen som endrer felt. Den er prøvd på en kopi av dataene dine.
- **Ferdig når:** kriteriene for datamodellen i planen er oppfylt.

### R-7 Kjernen virker helt

- **Status:** ferdig 6. desember 2026 (Claude Code-økt på Macen). En ekte iPad prøves i testversjon 2 (R-8)
- **Avhenger av:** R-2
- **Berører:** `src/features/workspace/`, `src/features/painting/`, `src/features/miniatures/`, `src/features/projects/`, `src/features/images/`, `src/features/agent/`, innstillingene og toppen i `src/app/App.tsx`, datamodellen for planer og avvik
- **I dag:** mye virker nesten, men ingen flyt er prøvd fra start til slutt med ekte data. Innholdet er bestemt 6. desember ([beslutningen](beslutninger/2026-12-06-kjerneflyten-maleklar-og-malepulten.md)): maleklar i stedet for godkjent, bilde per steg, notat ved malepulten, brikker i stedet for tellere, og agentkolonnen bak en innstilling. Del 2 av R-2 la til samme dag ([beslutningen](beslutninger/2026-12-06-bildene-agentlaget-og-biblioteket.md)): de valgte bildene som tavle på Bilder-fanen, én bryter som også skjuler AI-knappene og «Fordel bilder», og bare «Lagret» i toppen.
- **Steg**, i denne rekkefølgen. Hvert steg pushes for seg:
  1. Én bryter for agentlaget (agentkolonnen, AI-knappene og «Fordel bilder»), og bare «Lagret» i toppen
  2. Brikker i stedet for tellere, fremdriftsstolper og statusmerker
  3. De valgte bildene som tavle på Bilder-fanen
  4. Maleklar i stedet for godkjent. Ferdig 6. desember. Dataene endres ikke: en godkjent plan er maleklar (se ARKITEKTUR)
  5. Bilde per steg. Ferdig 6. desember
  6. Notat ved malepulten i stedet for «Rediger». Ferdig 6. desember. Dataene endres ikke: avvikene vises som notater (se ARKITEKTUR)
  7. Hele kjernen prøvd på Macen med en kopi av dine data. Ferdig 6. desember:
     - Kopien hadde 53 miniatyrer i 3 prosjekter, 6 godkjente planer og ingen avvik. De 6 planene ble maleklare uten at noe ble flyttet.
     - På Balor (Avalon) ble en plan skrevet, lagret under arbeid («Fortsett planen» på kortet), merket maleklar og fulgt i Painting Mode i iPad-størrelse (1024 × 768): bilde ved steget, notat, delen ferdig og figuren ferdig. Notatet ble låst med ferdigstillingen, og brikken gikk fra tom til full.
     - En av de gamle planene (Merlin) åpnet som før i Painting Mode.
     - Originalen i `data/` ble ikke endret. Kopien er slettet.
     - Ikke prøvd: en ekte iPad og agentens deler (agenten er av).
- **Ferdig når:** du kan lage en plan, avgjøre at den er maleklar og følge den på iPad ved malepulten, og det er prøvd på Macen med ekte data.

### R-8 Testversjon 2

- **Status:** pågår (10. desember 2026, Claude Code-økt på Macen)
- **Avhenger av:** R-7
- **Berører:** `docs/testversjoner/`
- **I dag:** [testversjon 2](testversjoner/2-2026-12-10.md) er klar (10. desember, commit `71b5002`) og venter på brukerens test. Valgene agentene tok selv er godtatt 10. desember. Testversjon 1 fikk aldri tilbakemelding.
- **Ferdig når:** brukeren har testet versjonen, og tilbakemeldingen og avgjørelsene står i dokumentet.

### R-9 Spillsiden og figursiden i det nye utseendet

- **Status:** ferdig (14. desember 2026, 39b8462, 8715956, 797eb0f og prøven på Macen)
- **Avhenger av:** R-7. D15 avgjør hvordan kategoriene foreslås, men steg 1 kan starte med kategoriene som står i dataene
- **Berører:** `src/features/projects/`, `src/features/game/`, `src/features/miniatures/`, `src/features/workspace/`, `src/features/images/`, `src/ui/`, ruten for prosjektet og figuren i `src/app/App.tsx`
- **I dag:** spillsiden, miniatyrgalleriet og verkstedet (fanene Bilder, Maleplan og Palett) er ryddige, men ser ut som skjemaer og kort. Brukeren godkjente et nytt utseende 13. desember ([beslutningen](beslutninger/2026-12-13-spillsiden-og-figursiden.md), skissene 4b og 4c i lerretet som beslutningen lenker til).
- **Steg**, i denne rekkefølgen. Hvert steg pushes for seg:
  1. Spillsiden: spillet øverst, kategoriene som innganger, figurene på hyller med bilde, navn og farger, og den valgte figuren stort. Legg til én eller mange, lag en kategori og flytt en figur. **Ferdig 13. desember.** Prøvd i nettleseren med eksempeldataene, i full bredde og på iPad-bredde
  2. Figursiden: bildene, malingene i planen som klatter, og delene som kort med bilde og steg. Fanene i verkstedet blir borte, uten at noe du kan gjøre i dag, forsvinner. **Ferdig 13. desember.** Prøvd i nettleseren med eksempeldataene, i full bredde og på iPad-bredde
  3. Fargene fra bildene uten AI: forslag til palett, og «I bildene, men ikke i planen». **Ferdig 14. desember.** Prøvd i nettleseren med eksempeldataene, og fargelesingen er prøvd på fem bilder av Avalon
  4. Hele flyten prøvd på Macen med en kopi av dine data, fra spillsiden til malepulten. **Ferdig 14. desember.** Prøvd på Avalon med åtte kategorier og 40 miniatyrer: spillsiden, figursiden, en del, «+ del» på en maleklar plan, malepulten og tilbake, i full bredde og på iPad-bredde. To feil ble rettet: spillsiden åpnet på en kategori uten bilder, og malingene øverst på figursiden manglet skjulte malinger som planen fortsatt bruker. Dataene dine ble ikke endret; prøven gikk på en kopi
  - Opprydding etterpå (14. desember, brukeren sa ja): reglene i `workspace.css` som ingen kode brukte lenger etter steg 2, er slettet. Fila gikk fra 246 til 133 linjer, og figursiden ser lik ut: stilene på siden ble sammenlignet før og etter. Regelen for `.plan-editor` i `plan.css`, som heller ikke var i bruk, er også slettet
- **Ferdig når:** spillsiden og figursiden ser ut og virker som skissene med dine egne data, ingen data går tapt, BRUKERVEILEDNING, STATUS og ARKITEKTUR er oppdatert, og det er prøvd på Macen.

## Venter på brukeren

Spørsmål og handlinger bare brukeren kan ta. Ingen agent begynner på det som avhenger av dem, før de er besvart.

### B-1 Agentkolonnen: spørsmålene fra skissene

**Besvart** 24. november 2026. Verkstedet får samme agentkolonne ([beslutningen](beslutninger/2026-11-24-agentkolonne-i-verkstedet.md)). Skissene er forslag, ikke krav, og resten avgjøres ut fra [enkle prosesser med nok kontroll](beslutninger/2026-11-24-enkle-prosesser-nok-kontroll.md). Figma-fila endres ikke.

### B-2 Slett de gamle branchene på GitHub

**Ferdig** 24. november 2026. Bare `main` står igjen.

### B-3 Prioriter oppgavene

**Ferdig** 24. november 2026. Se «Uka 24.–29. november» over.

### B-4 Legg kildedokumentene i repoet

**Ferdig** 24. november 2026. Dokumentene ligger i [kilder/](arkiv/kilder/README.md), med en vurdering i [kilder/VURDERING.md](arkiv/kilder/VURDERING.md).

### B-5 Bekreft prinsippene fra kildedokumentene

**Besvart** 5. desember 2026. Brukeren godkjente [PRINSIPPER.md](PRINSIPPER.md), som erstatter del A av VURDERING ([beslutningen](beslutninger/2026-12-05-prinsippene-for-paintrest.md)).

### B-6 Avklaringene i rehabiliteringen

D3–D14 i [rehabilitering/PLAN.md](rehabilitering/PLAN.md) står åpne. R-oppgavene sier hvilke de venter på.

### B-8 Det nye utseendet: tre avklaringer

D15–D17 i [rehabilitering/PLAN.md](rehabilitering/PLAN.md): hvordan kategoriene foreslås, hvor det store bildet av spillet kommer fra, og om malepulten skal få samme stil. R-9 kan starte før de er besvart.

### B-7 Test testversjon 2

[Testversjon 2](testversjoner/2-2026-12-10.md) er klar 10. desember 2026. Test de ti punktene. Valgene agentene tok selv er godtatt 10. desember. R-8 er ferdig når tilbakemeldingen på testen står i dokumentet.

## Oppgaver

Status er `ledig`, `pågår (hvem, dato)` eller `ferdig (dato, commit)`. «Berører» viser hvilke deler av koden oppgaven trolig endrer, slik at to agenter ikke tar oppgaver som kolliderer.

### O-1 Rediger en godkjent maleplan, og ta med avvik og fremdrift til nye versjoner (bit 4)

- **Status:** ferdig (24. november 2026, a7aced5 og 5ef819a)
- **Avhenger av:** –
- **Berører:** `src/features/workspace/` (Maleplan-fanen), `src/features/painting/`, `src/data/local-commands.ts`, `src/data/research-commands.ts` (godkjenning av planversjoner), `src/domain/commands.ts`, `src/domain/views.ts`
- **I dag:**
  - Du kan redigere agentens planforslag før godkjenning, og agenten kan foreslå nye versjoner. Du kan ikke redigere en godkjent plan selv. «Lag maleplan» på miniatyrkortet lager bare en tom versjon 1.
  - En ny versjon får nye id-er på deler og steg. Painting Mode viser bare avvik og gruppetall for gjeldende versjon, og avkrysninger på de gamle delene. Ut fra koden forsvinner derfor åpne avvik, avkrysninger og gruppetall fra visningen (`research-commands.ts`, `views.ts`). Ikke prøvd i appen.
- **Ferdig når:**
  - Du kan endre en godkjent plan og få en ny versjon. Den forrige blir `superseded` og endres ikke (skjema §6 «Maleplan»).
  - Ved hver ny versjon, fra deg eller fra agenten, ser du de åpne avvikene og velger hvilke som skal bakes inn i planen. Resten følger med som avvik. Avkrysninger og gruppetall følger med for delene som finnes i begge versjonene ([beslutningen](beslutninger/2026-11-24-ny-planversjon-avvik-og-fremdrift.md)).
  - Hvordan en del kjennes igjen mellom to versjoner, står i ARKITEKTUR.
  - Forseglede avvik og `paint_completion` er urørt.
  - Tester dekker dette, og flyten er prøvd i nettleseren.

### O-2 Bruk en teknikk eller oppskrift i et plansteg (7.7)

- **Status:** ferdig (24. november 2026, 0939199). «Bruk i prosjekt» fra biblioteket er ikke bygget
- **Avhenger av:** O-1
- **Berører:** Maleplan-fanen, `src/features/painting/`, `src/features/library/`
- **I dag:** `plan_step.technique_version_id` og `recipe_version_id` er alltid `null`.
- **Ferdig når:** et plansteg kan peke på en teknikk eller oppskrift, og Painting Mode lenker til verkstedguiden. Se 7.7 i [BIT7-KUNNSKAP.md](arkiv/BIT7-KUNNSKAP.md).

### O-3 Palett og prosess for prosjektet (bit 3)

- **Status:** ledig
- **Avhenger av:** hva siden skal inneholde. Kildedokumentene ønsket palett med omfang og metoder for prosjektet (C10 i [kilder/VURDERING.md](arkiv/kilder/VURDERING.md))
- **Berører:** `src/features/projects/`, ruten `palett` i `src/app/App.tsx`
- **I dag:** siden er en plassholder («snart»). Paletten per miniatyr finnes i verkstedet.

### O-4 Egen side for kildene (resten av bit 6)

- **Status:** ledig
- **Avhenger av:** O-17 (kildelisten i verkstedet flytter inn i Bilder-fanen)
- **Berører:** `src/features/images/`, `src/features/workspace/`
- **I dag:** «Fordel bilder» og kildelisten i verkstedet finnes.

### O-5 Nye malingstyper: ink, dry og air

- **Status:** ferdig (24. november 2026, c7e4225)
- **Avhenger av:** –
- **Berører:** `src/domain/types.ts` (`ProductKind`), `src/domain/paints.ts`, `src/features/paints/`, `server/paint-import.ts`
- **I dag:** typene er primer, base, layer, shade, contrast, technical, metallic, medium og other. AI-importen legger ink og dry under other.
- **Ferdig når:** `ink`, `dry` og `air` finnes som typer i skjemaet for malinger, i filtrene og i AI-importen. Wash blir værende under shade. Malinger som er lagt inn fra før, beholder typen sin. Avvik 37 er oppdatert ([beslutningen](beslutninger/2026-11-24-malingstyper-ink-dry-air.md)).

### O-6 Forbedre oppskrifter med agenten

- **Status:** ferdig (24. november 2026, da392c2)
- **Avhenger av:** –
- **Berører:** `src/features/library/`, `src/data/research-commands.ts`, `server/agent/`
- **I dag:** bare teknikker kan forbedres (7.6).

### O-7 Knytt en erfaring til en miniatyr

- **Status:** ferdig (24. november 2026, 9a96fb0)
- **Avhenger av:** –
- **Berører:** `src/features/library/ExperienceDialog.tsx`
- **I dag:** feltet `subject_id` finnes på `technique_experience`, men skjermen bruker det ikke.

### O-8 Test mot de ekte tjenestene

- **Status:** ledig. Del av testversjon 1 fredag (O-20)
- **Avhenger av:** at brukeren kjører appen lokalt med UiB-nøkkel. Skymiljøet når ikke tjenestene
- **Berører:** `docs/ARKITEKTUR.md` («Ubekreftet mot de ekte tjenestene»), `docs/STATUS.md`, og koden der svarene ikke stemmer
- **Ferdig når:**
  - Testversjon 1 har en egen del for de ekte tjenestene. De nye AI-funksjonene står først.
  - UiB (tekst, nettsøk, bilder), Brave, Tavily, YouTube oEmbed, Kickstarter, Gamefound og Naver er prøvd.
  - Resultatet står i ARKITEKTUR og STATUS.

### O-9 Ubrukt kode i agentpanelet

- **Status:** ferdig (24. november 2026, 8fa5504), sammen med O-13
- **Avhenger av:** –
- **Berører:** `src/agent/ui/AgentPanel.tsx`
- **I dag:** `revisePlan` og `suggestPlan` blir aldri kalt. `revisePlan` åpner planen som revisjonsmål og ber agenten om en ny versjon, nesten det O-13 trenger. Fjern det som ikke blir brukt.

### O-10 Del opp JavaScript-fila

- **Status:** ferdig (24. november 2026, c4ff086). Hovedfila er 410 kB
- **Avhenger av:** –
- **Berører:** `vite.config.ts`, `src/app/App.tsx`
- **I dag:** fila er 741 kB, og Vite varsler over 500 kB.

### O-11 Sjekk punktene i AVVIK mot kildedokumentene

- **Status:** strøket 9. desember 2026: kildedokumentene er ikke lenger målestokken ([beslutningen](beslutninger/2026-12-09-kildedokumentene-arkiveres-og-avvik-avvikles.md))
- **Avhenger av:** –
- **Berører:** `docs/AVVIK.md`
- **I dag:** dokumentene som helhet er vurdert i [kilder/VURDERING.md](arkiv/kilder/VURDERING.md). Punktene i AVVIK er ikke sjekket ett for ett, og flere er skrevet av agenter som ikke hadde dokumentene.
- **Ferdig når:** hvert punkt viser til riktig avsnitt i dokumentene, eller er rettet eller fjernet. Mest nyttig før arbeidet mot en ekte database begynner.

### O-12 Tester og bygg på GitHub ved hver push til main

- **Status:** ferdig (24. november 2026, b7eaf38). Første kjøring var grønn
- **Avhenger av:** –
- **Berører:** `.github/workflows/`
- **Ferdig når:** GitHub kjører `npm test` og `npm run build` ved hver push til `main`, og en rød `main` er synlig.

### O-13 «Planen virker ikke» i Painting Mode

- **Status:** ferdig (24. november 2026, 8fa5504)
- **Avhenger av:** O-1 (begge endrer Painting Mode og planversjonene)
- **Berører:** `src/features/painting/`, `src/agent/ui/AgentPanel.tsx`, `src/features/workspace/`
- **I dag:** finnes ikke. Kildedokumentene ønsket det (C2 i [kilder/VURDERING.md](arkiv/kilder/VURDERING.md), spec §5, datamodell §14).
- **Ferdig når:** fra en plan i Painting Mode kan du si at planen ikke virker og hva som er galt. Agenten lager et forslag til ny versjon av akkurat den planen. Gjeldende versjon og ferdigstillinger står til du godkjenner. Den nye versjonen følger [beslutningen om avvik og fremdrift](beslutninger/2026-11-24-ny-planversjon-avvik-og-fremdrift.md). `revisePlan` og `suggestPlan` er tatt i bruk eller fjernet (O-9).

### O-14 Handleliste

- **Status:** ferdig (24. november 2026, 195c7d9), unntatt knappen i Painting Mode, som er flyttet til O-18. Skjemaversjonen er 6
- **Avhenger av:** –
- **Berører:** `src/domain/types.ts` og `src/data/store.ts` (ny tabell, ny skjemaversjon), `src/data/local-commands.ts`, `src/domain/views.ts`, `src/features/paints/`, `src/app/App.tsx`
- **I dag:** finnes ikke (C3 i [kilder/VURDERING.md](arkiv/kilder/VURDERING.md)).
- **Ferdig når** ([beslutningen](beslutninger/2026-11-24-handleliste-fra-planene-og-manuelt.md)):
  - Malinger du ikke eier, og som står i godkjente maleplaner, står på listen som «nødvendig».
  - Du kan legge til selv og endre prioriteten: nødvendig, anbefalt eller ønskeliste.
  - Listen har én rad per maling, og kan filtreres per prosjekt.
  - «Kjøpt» setter malingen som eid.
  - En knapp i «Finn fram malingene» i Painting Mode venter til O-1 er ferdig, fordi begge endrer Painting Mode.

### O-18 Handlelisten fra «Finn fram malingene» i Painting Mode

- **Status:** ferdig (24. november 2026, d23fe4b)
- **Avhenger av:** O-1, O-13 og O-14
- **Berører:** `src/features/painting/`
- **I dag:** handlelisten finnes under «Malinger → Handleliste», men ikke i Painting Mode.
- **Ferdig når:** «Finn fram malingene» har en knapp som setter malinger du ikke har, på handlelisten, eller viser dem der.

### O-15 Produktbilder: agenten finner, du velger

- **Status:** ferdig (24. november 2026, 4043274). Nye valgfrie felt på `paint_product`, ingen ny skjemaversjon
- **Avhenger av:** O-5 (samme filer)
- **Berører:** `src/features/paints/`, `server/agent/`, `src/domain/types.ts` (felt for bildet)
- **Ferdig når:** fra en maling kan du be agenten finne et produktbilde hos produsenten eller en butikk. Du velger før noe lagres. Bildet vises i samlingen og der malingen brukes, og kilden lagres med lenke ([beslutningen](beslutninger/2026-11-24-produktbilder-agenten-finner-du-velger.md)).

### O-16 Malekjeder som oppskrifter

- **Status:** ferdig (24. november 2026, 40684a2)
- **Avhenger av:** O-5 (typene brukes i forslagene)
- **Berører:** `src/features/paints/`, `src/features/library/`, `src/data/research-commands.ts`, `server/agent/`
- **I dag:** oppskrifter i biblioteket er fargerekker med roller. Research til biblioteket kan lage dem, men ikke med utgangspunkt i én maling (C7 i [kilder/VURDERING.md](arkiv/kilder/VURDERING.md)).
- **Ferdig når** ([beslutningen](beslutninger/2026-11-24-malekjeder-er-oppskrifter.md)):
  - Fra en maling i samlingen kan du be agenten om en malekjede (shade, base, layer, highlight).
  - Du velger «Bare det jeg har» eller «Beste valg».
  - Forslaget lagres som oppskrift i biblioteket når du lagrer.
  - Malingen viser hvilke oppskrifter den inngår i.

### O-17 Agentkolonnen på miniatyrsiden og i verkstedet

- **Status:** ferdig (24. november 2026, 7f4aaf1). Valgene står i [testversjoner/neste.md](testversjoner/neste.md)
- **Avhenger av:** –
- **Berører:** `src/features/miniatures/`, `src/agent/`, `src/features/workspace/`. Ikke Painting Mode
- **I dag:** agentpanelet ligger til høyre i prosjektet. Kartleggingen viser fremdriften øverst på miniatyrlisten. Verkstedet har sin egen kolonne med agent og kilder. Skissene fra 18. november: [Figma](https://www.figma.com/design/Pyf2kdZuiqWqHIq3bzRDGV?node-id=24-2), fem tavler.
- **Ferdig når:**
  - Miniatyrsiden og verkstedet har én felles agentkolonne. Den viser hva agenten jobber med nå, og hva som venter på deg ([beslutningen](beslutninger/2026-11-24-agentkolonne-i-verkstedet.md)).
  - Det som venter, kan tas samlet («Legg til alle», «Godta alle»), og du kan ta ut enkeltting. Dra og slipp der det er naturlig, for eksempel et bildeforslag til en miniatyr.
  - Kildelisten i verkstedet ligger i Bilder-fanen.
  - Om nye miniatyrer fra chatten venter på «Legg til», eller legges inn med angre, velger agenten ut fra [enkle prosesser med nok kontroll](beslutninger/2026-11-24-enkle-prosesser-nok-kontroll.md). Valget føres i AVVIK.
  - Skissene er inspirasjon, ikke krav.

### O-19 Dra og slipp i maleplanen og paletten

- **Status:** ferdig (24. november 2026, 4ada0be). Valgene står i [testversjoner/neste.md](testversjoner/neste.md)
- **Avhenger av:** O-17 (samme mappe, samme spor)
- **Berører:** `src/features/workspace/` (Maleplan-fanen og Palett-fanen)
- **I dag:** deler og steg flyttes med menyen «⋯» eller knapper, og malinger velges fra en liste.
- **Ferdig når:** når du redigerer en plan, kan du dra deler og steg for å endre rekkefølgen, og dra en maling fra paletten inn i et steg. På iPad finnes det et like enkelt alternativ hvis dra og slipp ikke virker med berøring, slik «Fordel bilder» gjør det.

### O-20 Testversjon 1

- **Status:** ferdig (24. november 2026, 7239106). [Testversjon 1](testversjoner/1-2026-11-24.md). Taggen kunne ikke pushes, så hashen står i dokumentet
- **Avhenger av:** O-17 og O-19, eller torsdag kveld
- **Berører:** `docs/testversjoner/`
- **Ferdig når:**
  - Testversjon 1 er laget etter «Testversjoner» i [PROSESS.md](PROSESS.md), med alt som er nytt denne uka, også det fra tirsdag.
  - Den har en egen del for testen mot de ekte tjenestene (O-8).
  - De sju valgene brukeren godtok 24. november, er ikke med blant valgene som skal gås gjennom.
  - Taggen `testversjon-1` er pushet, eller commit-hashen står i dokumentet.

### O-21 Datamappen utenfor prosjektet

- **Status:** ferdig (5. desember 2026, se commit-loggen)
- **Avhenger av:** –
- **Berører:** `server/main.ts`, `server/data-store.ts`, `.gitignore`, dokumentene om lagring
- **I dag:** prosjektet var flyttet til `~/Paintrest`, som også var datamappen. Nøklene og dataene lå i git-mappen uten å være ignorert.
- **Ferdig når:** dataene ligger i `~/Paintrest-data`, serveren nekter å bruke en datamappe inne i prosjektet, og datafilene står i `.gitignore` ([beslutningen](beslutninger/2026-12-05-datamappen-utenfor-prosjektet.md)).

### O-22 Samlemappe for koden og dataene

- **Status:** ferdig (5. desember 2026, se commit-loggen)
- **Avhenger av:** O-21
- **Berører:** `server/main.ts`, dokumentene om lagring
- **I dag:** koden lå i `~/Paintrest` og dataene i `~/Paintrest-data`.
- **Ferdig når:** koden ligger i `~/Skunkworks/Paintrest/app` og dataene i `~/Skunkworks/Paintrest/data`, og serveren finner dataene i mappen `data` ved siden av prosjektet uten oppsett ([beslutningen](beslutninger/2026-12-05-samlemappe-for-kode-og-data.md)).

## Senere

- Ekte database i stedet for `data.json`. Valget er ikke tatt (se ARKITEKTUR).
- Ekte BGG-oppslag.
- Innlogging og nettvern for en delt server.
- Resten av ønskene i del C av [kilder/VURDERING.md](arkiv/kilder/VURDERING.md): «maleklar» (C4), import av malinger fra bilder (C5), remiks av oppskrifter (C6), løft til biblioteket (C8), uttrekk fra video (C9), versjonsbevisst kontekst (C11), godkjenning av mange planer (C12) og alternativer til malinger du ikke har (C14).
