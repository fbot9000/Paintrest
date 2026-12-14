# Status

Hva som er bygget, hva som er sjekket, og kjente risikoer. Dette er det eneste stedet for status. Hva som skal gjøres, står i [OPPGAVER.md](OPPGAVER.md).

**Sist oppdatert:** 14. desember 2026, etter R-9 (spillsiden og figursiden i det nye utseendet, prøvd med en kopi av dine data). [Testversjon 2](testversjoner/2-2026-12-10.md) er klar.

**Rehabiliteringen pågår** fra 5. desember 2026. Ingenting nytt bygges til den er ferdig. Se [rehabilitering/PLAN.md](rehabilitering/PLAN.md).

## Helse

| Sjekk | Resultat |
|---|---|
| `npm test` | 294 tester i 27 filer går gjennom. To av filene sjekker koden mot seg selv: lagene, og at ARKITEKTUR stemmer med koden (også at ingen kode er merket `PROTOTYPE`) |
| `npm run build` | Typesjekk og bygg går gjennom. Hovedfila er 387 kB (116 kB gzip), og sidene lastes når de åpnes |
| Ekte tjenester | **Ikke testet.** UiB, Brave, Tavily, YouTube, Kickstarter, Gamefound og Naver er bare testet mot etterligninger, fordi skymiljøet stenger dem ute. Se «Ubekreftet mot de ekte tjenestene» i [ARKITEKTUR](ARKITEKTUR.md#ubekreftet-mot-de-ekte-tjenestene) |
| BoardGameGeek | Simulert. Navn og id-er er oppdiktet |
| Kjernen med ekte data | Prøvd på Macen 6. desember med en kopi av dataene: plan → maleklar → Painting Mode i iPad-størrelse → ferdig. Ikke prøvd på en ekte iPad |

## Bygget, per område

Slik virker funksjonene: [BRUKERVEILEDNING.md](BRUKERVEILEDNING.md). Hva som skal gjøres, står i [OPPGAVER.md](OPPGAVER.md). Agenten og alt som bruker AI, er skjult til du slår på «Vis agenten» under «⋯ → Innstillinger».

| Område | Bygget | Mangler |
|---|---|---|
| Prosjekter | Nytt prosjekt med en gang («Nytt spill N»). Spillet med navn, år, utgiver, nettside og illustrasjon, og «Finn bilde og fakta med AI». Utvidelser med kobling og løsning. Spillsiden i det nye utseendet (R-9 steg 1): kategoriene som innganger, figurene på hyller med farger, den valgte figuren stort, én eller mange nye miniatyrer, ny kategori og flytting. Lista med brikker, filtre, og miniatyrer som legges til, endres, slettes og gjenopprettes | Ekte BGG-oppslag (det er simulert). Siden «Palett og prosess» for prosjektet er en plassholder |
| Maleplan og Painting Mode | Figursiden i det nye utseendet (R-9 steg 2): bildene, malingene i planen som klatter, delene som kort med bilde og steg, bryteren «Maleklar», og planen, paletten og «Finn flere bilder» under på samme side. Fargene i bildene leses uten AI (R-9 steg 3): «I bildene, men ikke i planen» med den nærmeste malingen du har, «+ del» og «+ palett». Planen skrives eller redigeres som en ny versjon, under arbeid eller maleklar, med dra og slipp av deler, steg og malinger. Et steg kan ha et bilde, en teknikk og en oppskrift. Notater fra malepulten kan bakes inn i neste versjon, og fremdriften følger med. Painting Mode for iPad med deler, steg, malinger med eierstatus, blandinger, notater, «Finn fram malingene», delen ferdig, gruppeteller, «Marker ferdig» og historikk | – |
| Malinger | Samlingen med søk og filtre, en og en eller importert fra en liste, rediger, skjul og slett for godt, fjern eksempelmalingene. Produktbilder og malekjeder med AI. Handlelisten fra de maleklare planene og det du legger til selv, med prioritet, filter per prosjekt og «Kjøpt» | – |
| Bibliotek | Teknikker og oppskrifter, søk og merkelapper, teknikken som artikkel, verkstedguiden for iPad, og erfaring, også knyttet til en miniatyr. Research med agenten, og forbedring av teknikker og oppskrifter | «Bruk i prosjekt» fra biblioteket. Teknikken og oppskriften velges fra steget i maleplanen |
| Agenten | Agentkolonnen (Jobber nå, Venter på deg, Samtale) i prosjektet og på figursiden, med endringer som kan angres. Bildejakt i tre faser, kartlegging av spillet, maleplan og «Planen virker ikke», spillfakta, produktbilder, research til biblioteket og AI-import av malinger. «Fordel bilder» og kildelisten på figursiden. Av til du slår den på | En egen side for kildene. En felles bildeinnboks er bestemt og kommer etter rehabiliteringen |
| Plattform | Paintrest-serveren og datamappen ved siden av prosjektet, med revisjon og sikkerhetskopier. Serveren lagrer bare gjeldende skjemaversjon (7). Uten server lagres dataene i nettleseren (IndexedDB). Nøklene er kryptert på serveren. Se [ARKITEKTUR.md](ARKITEKTUR.md) | Ingenting: Paintrest er en lokal app uten database og innlogging ([D4](beslutninger/2026-12-10-paintrest-er-en-lokal-app.md)) |

## Kjente risikoer

- **AI-delene er ikke testet mot de ekte tjenestene.** Svarformater, nettsøk via UiB, bilder til modellen og søketjenestene er bygget etter dokumentasjon og testet mot etterligninger.
- **Ingen innlogging.** Kjøres appen med `--host`, kan alle på samme nett bruke AI-nøkkelen gjennom serveren, men ikke lese den.
- **Nettvernet er laget for en lokal maskin.** Det beskytter ikke mot DNS-rebinding, og passer ikke for en delt server.
- **Hele tilstanden lagres i én fil.** Samtidige lagringer fra flere faner avvises i stedet for å slås sammen. Valget av database er ikke tatt.
- **En del kjennes igjen mellom to versjoner på navnet når agenten lager versjonen.** Gir agenten en del nytt navn, følger ikke avkrysningen og avvikene med til den delen. Avvikene havner da under «Avvik for hele planen». Agenten er bedt om å beholde navnene, men det er ikke prøvd mot UiB.
- **Agenten oppdager ikke om en godkjent versjon er blitt nyere** mens den jobber. Hva den brukte, lagres (`context_ref`), men leses aldri.
