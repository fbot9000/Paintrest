# Plan for rehabiliteringen

Startet 5. desember 2026. Oppgavene (R-1 til R-8) står i [OPPGAVER.md](../OPPGAVER.md). Bakgrunnen og funnene står i [revisjonsrapporten](REVISJON-2026-12-05.md).

## Målet

Paintrest skal bli like helhetlig, oversiktlig og håndterbart som The Educator's Cookbook, og ikke bare få bedre dokumentasjon. For brukeren betyr det at noe virker helt, ikke at mye virker nesten.

Dette er ikke en omstart. Det verdifulle i det som er laget, tas vare på, også kode, design, data og det vi har lært av eksperimentene. Eksperimenter kan arkiveres uten å være en del av appen.

## Det som er bestemt

Alt dette bestemte brukeren 5. desember 2026:

- **[Prinsippene](../PRINSIPPER.md)** er godkjent og erstatter del A av `kilder/VURDERING.md` ([beslutningen](../beslutninger/2026-12-05-prinsippene-for-paintrest.md)).
- **Grensesnittet først, agenten etterpå:**
  - Funksjonsutviklingen er satt på pause.
  - Grensesnittet bygges først, og agentstøtten kommer etterpå.
  - Ingenting i grensesnittet erstattes før det er vurdert hva som er verdt å bevare.

  Se [beslutningen](../beslutninger/2026-12-05-rehabilitering-grensesnittet-forst.md).
- **[Produktspesifikasjonen](../PRODUKTSPESIFIKASJON.md)** er utgangspunktet for å samle de konkrete produktvalgene. Skillet mellom «bestemt» og «forslag» beholdes.

## Rekkefølge

```
R-1  Prinsippene og planen i repoet                      ferdig 5. des
 │
 ├── R-2  Vurder grensesnittet: hva er verdt å bevare    ferdig 6. des
 │     │
 │     └── R-7  Kjernen virker helt: plan → maleklar → malepulten på iPad   ferdig 6. des
 │            │
 │            ├── R-8  Testversjon 2, med tilbakemelding       klar 10. des, venter på brukerens test
 │            │
 │            └── R-9  Spillsiden og figursiden i det nye utseendet   bestemt 13. des, ledig
 │
 ├── R-3  Dokumentene: ett sted for hver ting            ferdig 10. des
 ├── R-4  Arbeidsprosessen                               venter på D6
 ├── R-5  Kodegrensene                                   ferdig 6. des
 └── R-6  Datamodellen                                   ferdig 10. des
```

R-3, R-5 og R-6 skal være ferdige før R-8. R-7 bygger på det R-2 og R-5 har ryddet. R-9 bygger på R-7 og gir spillsiden og figursiden utseendet brukeren valgte 13. desember ([beslutningen](../beslutninger/2026-12-13-spillsiden-og-figursiden.md)). Det erstatter «bevar» fra R-2 for utseendet til de to sidene, men ikke innholdet.

### R-2 Vurder grensesnittet

Hver skjerm og hver flyt vurderes mot prinsippene og lakmustesten. Hver av dem får «bevar», «juster» eller «erstatt», med en begrunnelse.

- **Agenten gjør:** en første gjennomgang i appen, med eksempeldata.
- **Brukeren gjør:** avgjør.

Resultatet går inn i produktspesifikasjonen som «bestemt», og bestemmer innholdet i R-7. Arbeidsdokument: [R-2-grensesnittet.md](R-2-grensesnittet.md). Begge delene er besvart, og vurderingen er godkjent 6. desember.

### R-3 Dokumentene

Revisjonen, del 4.2 og 5, beskriver arbeidet:

- **Tabell over hva som avgjør hva.** CLAUDE.md får en tabell over hvilke dokumenter som avgjør hva. Arkivet er bare referanse.
- **Produktvalg samles i produktspesifikasjonen.** Valg fra BRUKERVEILEDNING, ARKITEKTUR og beslutningene samles der, merket «bestemt» eller «forslag».
- **ARKITEKTUR skrives på nytt etter koden.** Den skal ha:
  - modulkart
  - datamodell med historikk for skjemaversjonene
  - agentens oppdrag
  - API
  - lagring
  - A11 og A12 som tekniske regler
- **Ordliste** i produktspesifikasjonen.
- **BRUKERVEILEDNING og STATUS** ordnes etter område.
- **Motsigelsene i revisjonen, del 2.5,** rettes.
- **Til arkivet** (D5, besvart 9. desember): kildedokumentene med VURDERING, BIT7-KUNNSKAP.md, og AVVIK.md, alle arkivert 9. desember. De 16 avsnittene med «Antatt av agenten» er flyttet til [testversjoner/neste.md](../testversjoner/neste.md).

Stegene, i denne rekkefølgen. Hvert steg pushes for seg:

| Steg | Innhold |
|---|---|
| 1 | Arkivet: kildedokumentene, VURDERING og BIT7-KUNNSKAP til `docs/arkiv/`, lenkene rettet, og de 16 valgene fra AVVIK til `testversjoner/neste.md`. **Ferdig 9. desember** |
| 2 | AVVIK fordeles: funksjonene til BRUKERVEILEDNING og ARKITEKTUR, antakelsene om tjenestene til ARKITEKTUR, produktvalgene til produktspesifikasjonen. Så arkiveres AVVIK.md. **Ferdig 9. desember.** Funksjonene og antakelsene står i ARKITEKTUR («Reglene i koden, per område» og «Ubekreftet mot de ekte tjenestene»). Produktvalgene står i beslutningene og BRUKERVEILEDNING, og samles i produktspesifikasjonen i steg 6 |
| 3 | Hver regel ett sted: godkjenningsmodellen, lagringen og språket. Motsigelsene i revisjonen, del 2.5, rettes, og foreldede beslutninger merkes «erstattet av …». **Ferdig 9. desember.** Godkjenningsmodellen står i produktspesifikasjonen, lagringen i ARKITEKTUR og språket i CLAUDE.md. De andre stedene viser dit. Sju beslutninger har fått en merknad i «Status» |
| 4 | ARKITEKTUR skrives på nytt etter koden: modulkart, datamodell med skjemaversjonene, agentens oppdrag, API, lagring, og A11 og A12. En test binder den til koden. **Ferdig 10. desember.** `server/architecture.test.ts` sjekker modulkartet, tabellene, skjemaversjonene, oppdragene og API-et. Reglene som kom fra AVVIK, er sjekket mot koden, og fire feil er rettet |
| 5 | BRUKERVEILEDNING og STATUS ordnes etter de seks områdene, uten bitnumre. **Ferdig 10. desember.** Brukerveiledningen har fått det som ikke bruker AI: prosjektlisten, spillsiden, miniatyrene, Painting Mode, biblioteket og toppfeltet med innstillingene |
| 6 | Produktvalgene og ordlisten samles i produktspesifikasjonen. Ord som D9 ikke har avgjort, merkes «forslag». **Ferdig 10. desember.** Alle produktvalgene i beslutningene står i spesifikasjonen, med lenke. Ordlisten har 35 rader, og fire av dem er bestemt |

### R-5 Kodegrensene

Revisjonen, del 4.3–4.5. Ingen steg endrer det brukeren ser. Der testene mangler, skrives de før koden flyttes.

| Steg | Innhold |
|---|---|
| 1 | Felles typer for klienten og serveren, felles små hjelpere. Døde rester fjernes, med D12 for det som er data. **Ferdig 6. desember:** `shared/` finnes, og `images.css`, `isCurrentSchema` og `IMAGE_KIND_LABEL` er fjernet. Plassholderrutene venter på D7 |
| 2 | Én skrivevei per ting, og én regel for å kjenne igjen en maling. **Ferdig 6. desember:** `src/data/rows.ts` og `matchProduct` bygd på `findProduct` |
| 3 | Agenten som én modul, med ett oppdrag per fil. **Ferdig 6. desember:** `server/research-agent.ts` er delt i `server/agent/` med `missions/`, og instruksene er uendret. I nettleseren står kjøringene, start, resultat og agentkolonnen i `src/agent/`. Et nytt oppdrag krever fortsatt endringer i flere enn tre filer (se ARKITEKTUR.md) |
| 4 | Lagdelingen, en test som sjekker importene, og felles komponenter og CSS. **Ferdig 6. desember:** `server/layers.test.ts`, lagene i ARKITEKTUR.md, og Chip, SearchBox og CSS-en for filtre og søk i `src/ui/`. To kriterier for koden er ikke oppfylt: seks filer er over 600 linjer, og et nytt oppdrag krever fem filer |
| 5 | De to kriteriene for koden som står igjen etter steg 4. Løkka og instruksene på serveren får ingen kode for enkeltoppdrag: hvert oppdrag sier selv hvilke instrukser det har, hvor mange steg det får, hva som sjekkes og hvordan svaret avsluttes. Målet er at et nytt oppdrag krever endringer i høyst tre filer. Deretter deles de seks filene over 600 linjer etter område, uten at koden endres: `research-commands.ts`, `domain/agent.ts`, `local-commands.ts`, `domain/paints.ts`, `PaintingMode.tsx` og `AgentPanel.tsx`. Oppdragene og filene pushes hver for seg. Lagt til 6. desember etter avtale med deg. **Ferdig 6. desember:** løkka kjenner ingen oppdrag, og et nytt oppdrag krever tre filer for agenten (se ARKITEKTUR.md). De seks filene er delt etter område, og ingen fil i `src/` eller `server/` er over 600 linjer, utenom `types.ts` og testene |

### R-6 Datamodellen

Revisjonen, del 4.5, med svarene på D4 og D13 (10. desember). Stegene pushes hver for seg:

| Steg | Innhold |
|---|---|
| 1 | Forsøksfeltene blir faste: merket `PROTOTYPE` fjernes, og kommentarene sier hva feltet er. En test nekter nye `PROTOTYPE`-merker. Kommentarene om PostgreSQL rettes. Ingen data endres. **Ferdig 10. desember.** Testen står i `server/architecture.test.ts`. ARKITEKTUR sier nå at hver ny endring av formen øker skjemaversjonen |
| 2 | Serveren nekter å lagre en skjemaversjon den ikke kjenner, med en test. **Ferdig 10. desember.** `SCHEMA_VERSION` står i `shared/schema.ts`, og serveren lagrer bare den versjonen. Appen lager heller ikke lenger eksempeldata over data den ikke kjenner. Prøvd i nettleseren med en testmappe |
| 3 | Restene etter databasen: `technique_version_id` og `recipe_version_id` får navn etter det de peker på, og resultattypene som aldri er brukt, fjernes. Skjemaversjon 7, med migrering og test. Migreringen prøves på en kopi av dataene på Macen (jeg spør før jeg tar kopien). **Ferdig 10. desember.** Prøvd på en kopi av `data.json` (43 plansteg): stegene fikk de nye navnene, alle andre tabeller var like, og appen viste prosjektene og maleplanene og lagret kopien som versjon 7. Ingen av de fjernede resultattypene fantes i dataene |

## Avklaringer

D1–D14 står i revisjonen, del 7. D15–D17 kom med det nye utseendet 13. desember. Status 13. desember:

| | Spørsmål | Status |
|---|---|---|
| D1 | Prinsippene | **Besvart:** [PRINSIPPER.md](../PRINSIPPER.md) |
| D2 | Hvor sentral er agenten? | **Besvart:** grensesnittet først, og agenten hjelper (prinsipp 9) |
| D3 | Godkjenningsmodellen, per område | Delvis: prinsipp 9 gir rammen, og for planer er «maleklar» det du merker selv ([6. des](../beslutninger/2026-12-06-kjerneflyten-maleklar-og-malepulten.md)). Det som er bestemt, står samlet i [produktspesifikasjonen](../PRODUKTSPESIFIKASJON.md#hva-agenten-kan-gjøre-uten-å-spørre). Resten er åpent |
| D4 | Er PostgreSQL, flere brukere eller flere enheter et mål? | **Besvart 10. des:** nei. Paintrest er en lokal app for én bruker, med Mac og iPad på samme nett ([beslutningen](../beslutninger/2026-12-10-paintrest-er-en-lokal-app.md)) |
| D5 | Arkivere kildedokumentene og avslutte AVVIK? | **Besvart 9. des:** ja, og O-11 strykes. Agentenes små valg føres i `testversjoner/neste.md` ([beslutningen](../beslutninger/2026-12-09-kildedokumentene-arkiveres-og-avvik-avvikles.md)) |
| D6 | Arbeidsprosessen | Åpen. Til den er avgjort: én agent om gangen, som i OPPGAVER |
| D7 | Uferdige funksjoner (O-3, O-4, «Maleklar» og andre) | Åpen. «Maleklar» har nå en betydning: prinsipp 5 |
| D8 | Agentresultater som forsvinner ved ny innlasting | Åpen |
| D9 | Ordene | Delvis: «malepulten» og «maleklar» er tatt i bruk, og «notat» erstatter «avvik» ved malepulten. Resten er forslag i [ordlisten](../PRODUKTSPESIFIKASJON.md#ordlisten) |
| D10 | Testversjon 1: de 15 agentvalgene | **Besvart 10. des:** alle valgene i testversjon 2 er godtatt, også dem fra testversjon 1 som fortsatt gjelder ([beslutningen](../beslutninger/2026-12-10-valgene-i-testversjon-2-godtatt.md)) |
| D11 | Bildejakten | Delvis: en felles bildeinnboks kommer etter R-7, og agentens funn kan havne der ([6. des](../beslutninger/2026-12-06-bildene-agentlaget-og-biblioteket.md)). Resten er åpent |
| D12 | Rester som er data (`app/.paintrest-data/`, `~/Skunkworks/Painterest/`) | Åpen |
| D13 | Forsøkene i datamodellen (`PROTOTYPE`) | **Besvart 10. des:** alle blir faste ([beslutningen](../beslutninger/2026-12-10-forsoksfeltene-blir-faste.md)) |
| D14 | Hvor verifiseringen skjer | Delvis: R-7 er prøvd på Macen med en kopi av dataene (6. des). En ekte iPad prøves i R-8 |
| D15 | Kategoriene på spillsiden: lager du dem selv, eller foreslår Paintrest dem fra spillet (fraksjoner, helter, monstre)? | Åpen. R-9 starter med kategoriene som står i dataene |
| D16 | Det store bildet av spillet: hvor kommer det fra, et bilde du velger blant kildene, eller et som legges inn for seg? | Åpen |
| D17 | Skal malepulten få samme stil som spillsiden og figursiden? | Åpen |

## Fra del A av VURDERING til prinsippene

Del A av `kilder/VURDERING.md` var et forslag fra 24. november. Brukeren bekreftet ikke prinsippene enkeltvis, men godkjente [PRINSIPPER.md](../PRINSIPPER.md), som tar vare på dem slik:

| Del A | Nå |
|---|---|
| A1 appen kan brukes fullt ut uten AI | Prinsipp 9 |
| A2 du tar valgene, ingenting skjer i det skjulte | Prinsipp 9 |
| A3 eksakte malingsprodukter | Prinsipp 3, for den maleklare planen |
| A4 skill kildegrunnlag, antakelser, godkjente valg og erfaring | Prinsipp 8 |
| A5 agenten dikter ikke opp | Prinsipp 9 |
| A6 en godkjent plan endres aldri i stillhet | Prinsipp 9 (og prinsipp 5) |
| A7 planfremdrift og malefremdrift er to ting | Prinsipp 6 |
| A8 minst mulig administrasjon | Prinsipp 10 |
| A9 gjenbruk er en grunnverdi | Prinsipp 7 |
| A10 research på stor skjerm, maling på iPad | «To øyeblikk» |
| A11 API-nøkkelen er kryptert | Teknisk regel. Står i ARKITEKTUR, «Tekniske regler» (10. des), og gjelder fortsatt |
| A12 endringer har historikk | Teknisk regel. Står i ARKITEKTUR, «Tekniske regler» (10. des), og gjelder fortsatt |
| A13 nye objekter kan være ufullstendige | Prinsipp 4 |

## Når rehabiliteringen er ferdig

Kriteriene står i revisjonen, del 8. Disse er endret eller kommet til siden da:

- **Produktet:**
  - PRINSIPPER.md er godkjent (ferdig 5. desember).
  - Produktspesifikasjonen har ikke lenger produktvalg som også står i andre dokumenter.
- **Grensesnittet:**
  - R-2 er godkjent.
  - Kjernen (plan → maleklar → malepulten) består lakmustesten i prinsippene.
  - Brukeren har prøvd kjernen på iPad og sier at den virker helt.
- **Prosjektet:**
  - En ny agent kan bare ut fra CLAUDE.md, PRINSIPPER.md og PRODUKTSPESIFIKASJON.md svare riktig på hva Paintrest er, hva det ikke skal bli, og hvor en gitt ting hører hjemme i koden.
