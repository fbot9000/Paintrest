# Status

Hva som er bygget, hva som er sjekket, og kjente risikoer. Dette er det eneste stedet for status. Hva som skal gjøres, står i [OPPGAVER.md](OPPGAVER.md).

**Sist oppdatert:** 6. desember 2026, etter R-7 (kjernen virker helt) og R-5 (kodegrensene: agenten i `server/agent/` og `src/agent/`, en test for lagene, oppdrag i én fil hver, og ingen fil over 600 linjer).

**Rehabiliteringen pågår** fra 5. desember 2026. Ingenting nytt bygges til den er ferdig. Se [rehabilitering/PLAN.md](rehabilitering/PLAN.md).

## Helse

| Sjekk | Resultat |
|---|---|
| `npm test` | 277 tester i 24 filer går gjennom. Én av dem sjekker lagene i koden (R-5) |
| `npm run build` | Typesjekk og bygg går gjennom. Hovedfila er 387 kB (116 kB gzip), og sidene lastes når de åpnes (O-10) |
| Ekte tjenester | **Ikke testet.** UiB, Brave, Tavily, YouTube, Kickstarter, Gamefound og Naver er bare testet mot etterligninger, fordi skymiljøet stenger dem ute. Se «Antakelser» i [AVVIK.md](AVVIK.md) |
| BoardGameGeek | Simulert. Navn og id-er er oppdiktet |
| Kjernen med ekte data | Prøvd på Macen 6. desember med en kopi av dataene: plan → maleklar → Painting Mode i iPad-størrelse → ferdig (R-7). Ikke prøvd på en ekte iPad |

## Bygget

Bitene kommer fra byggeplanen den første økta laget 9. november (README i «Prototype v0»). Kildedokumentene har ingen slik plan. Slik virker funksjonene: [BRUKERVEILEDNING.md](BRUKERVEILEDNING.md). Hva kildedokumentene ønsket, men som ikke er bygget, står i del C av [kilder/VURDERING.md](arkiv/kilder/VURDERING.md).

| Bit | Innhold | Mangler |
|---|---|---|
| 0 Grunnmur | Domenetyper fra skjema §6, kommandolag, eksempeldata og stil fra Figma | – |
| 1 Prosjekter og spill | Nytt prosjekt med en gang («Nytt spill N»), endring av navn, år, utgiver, nettside og illustrasjon, «Finn bilde og fakta med AI», utvidelser med kobling og løsning, simulert BGG-kobling, sletting og gjenoppretting | Ekte BGG-oppslag |
| 2 Miniatyrer (delvis) | Galleri med brikker for hvor hver figur står (R-7), filtre (blant annet grunnspill og «Under maling»), legge til, redigere og slette | Byggeplanen fra 9. november sier ikke hva som gjenstår |
| 3 Palett (delvis) | Palett-fanen i verkstedet: malingene per miniatyr, gruppert per del, med rolle | Siden «Palett og prosess» for prosjektet er en plassholder |
| 4 Redigering av maleplanen | «Rediger planen» og «Skriv planen selv» i Maleplan-fanen lagrer en ny versjon, under arbeid eller maleklar. «Merk som maleklar» og «Ikke maleklar likevel» på den gjeldende planen (R-7). Et steg kan vise ett av miniatyrens bilder, også i Painting Mode (R-7). Planer som var godkjent, er maleklare uten at dataene er endret. Den forrige blir `superseded` og endres ikke. Før en ny versjon lagres, fra deg eller fra agenten, velger du hvilke åpne avvik som bakes inn. Resten følger med som avvik. Avkrysninger og gruppetall følger med for delene som finnes i begge versjonene (O-1). Prøvd i nettleseren. Deler og steg dras til ny plass, og malinger fra paletten dras inn i et steg, eller trykkes inn på iPad (O-19) | – |
| 5 Painting Mode | iPad liggende: referanser på 1/3 og plan på 2/3. Felles operasjoner og deler, steg, materialer med eierstatus, blandinger, «Finn fram malingene», notater (R-7: «Notat» i stedet for «Rediger»), bilde per steg, delen ferdig, gruppeteller, «Marker ferdig» og historikk. Avvik fra en del som er fjernet i en ny versjon, står under «Avvik for hele planen». «Planen virker ikke» ber agenten om en ny versjon, som du tar i bruk i verkstedet (O-13). En plan under arbeid kan males etter, men Painting Mode sier fra (R-7). Prøvd i nettleseren mot en simulert modell | – |
| 6 Kilder og bilder (delvis) | «Fordel bilder» i prosjektmenyen, og kildelisten i verkstedet | En egen side for kildene |
| 7.0–7.7 Bibliotek | Teknikker og oppskrifter, søk og merkelapper, teknikken som artikkel, verkstedguide for iPad, erfaring, erfaring knyttet til en miniatyr (O-7), research med agenten og forbedring av teknikker og oppskrifter. Et plansteg kan bruke en teknikk og en oppskrift, og Painting Mode lenker til verkstedguiden (7.7, O-2). Se [BIT7-KUNNSKAP.md](arkiv/BIT7-KUNNSKAP.md) | «Bruk i prosjekt» fra biblioteket (7.7 er bygget fra maleplanen) |
| 8 Simulert agent | Trolig overtatt. Den var planlagt 9. november, før det fantes AI i appen. Nå finnes en ekte agent (raden «Agent og verksted») | – |
| Agent og verksted | Bak bryteren «Vis agenten» (av som standard, R-7): agentkolonnen (Jobber nå, Venter på deg, Samtale) i prosjektet og i verkstedet, miniatyrverkstedet, bildejakt i tre faser, kartlegging av spillet og maleplan med AI. Bildefunn kan dras fra kolonnen til en miniatyr (O-17) | – |
| Malingssamlingen | Søk og filtre (eierskap, produsent og type, med typene ink, dry og air), legg til en og en (med «Fyll ut med AI»), rediger, skjul og slett for godt, fjern eksempelmalingene, import av en liste eller fil med AI, produktbilder (agenten finner, du velger), og malekjeder som oppskrifter, med oppskriftene malingen er med i | – |
| Handleliste | Malinger du ikke har fra godkjente planer, og dem du legger til selv. Prioritet, filter per prosjekt og «Kjøpt». Under «Malinger → Handleliste», og fra «Finn fram malingene» i Painting Mode | – |
| Lagring | Paintrest-serveren og datamappen `data` ved siden av prosjektet, med revisjon og sikkerhetskopier. Uten server: IndexedDB i nettleseren. Se [ARKITEKTUR.md](ARKITEKTUR.md) | Ekte database |

## Kjente risikoer

- **AI-delene er ikke testet mot de ekte tjenestene.** Svarformater, nettsøk via UiB, bilder til modellen og søketjenestene er bygget etter dokumentasjon og testet mot etterligninger.
- **Ingen innlogging.** Kjøres appen med `--host`, kan alle på samme nett bruke AI-nøkkelen gjennom serveren, men ikke lese den (avvik 10).
- **Nettvernet er laget for en lokal maskin.** Det beskytter ikke mot DNS-rebinding, og passer ikke for en delt server.
- **Hele tilstanden lagres i én fil.** Samtidige lagringer fra flere faner avvises i stedet for å slås sammen (avvik 29).
- **AVVIK.md er ikke sjekket ett for ett mot kildedokumentene**, og avvikles ([beslutningen](beslutninger/2026-12-09-kildedokumentene-arkiveres-og-avvik-avvikles.md)). Kildedokumentene ligger i [arkivet](arkiv/README.md) som referanse, og koden måles ikke mot dem.
- **En del kjennes igjen mellom to versjoner på navnet når agenten lager versjonen.** Gir agenten en del nytt navn, følger ikke avkrysningen og avvikene med til den delen. Avvikene havner da under «Avvik for hele planen». Agenten er bedt om å beholde navnene, men det er ikke prøvd mot UiB (avvik 42).
- **Agenten oppdager ikke om en godkjent versjon er blitt nyere** mens den jobber. Hva den brukte, lagres (`context_ref`), men leses aldri.
