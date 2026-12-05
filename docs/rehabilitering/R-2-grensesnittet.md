# R-2 Vurdering av grensesnittet

**Del 1: kjerneflyten.** Første gjennomgang, 6. desember 2026. Den er gjort av en agent og er et forslag. Brukeren avgjør.

**Slik er det gjort:** appen kjørte med eksempeldata i en midlertidig mappe, uten AI-nøkkel. Flyten ble prøvd på stor skjerm (1366 × 900) og i iPad-størrelse (1180 × 820), med mus. Den er ikke prøvd med berøring på en ekte iPad eller med dine data.

Hver flate er vurdert mot [prinsippene](../PRINSIPPER.md) og lakmustesten:

- **Bevar:** virker og passer prinsippene.
- **Juster:** bra grunnlag, men noe bryter med prinsippene.
- **Erstatt:** må tenkes på nytt.

Ingenting erstattes før du har avgjort det.

---

## Det viktigste først

1. **Kjernen finnes, men den er ikke maleklar.**
   - Planen har deler og steg, og Painting Mode viser referansen på 1/3 og planen på 2/3. Et steg kan ha maling, teknikk og oppskrift, og teknikken lenker til verkstedguiden. Grunnlaget for prinsipp 5 er altså der.
   - Eksempeldataene har ingen malinger. Ingen steg i eksempelplanene sier hvilken maling som skal brukes, så flyten kan ikke vises fra start til slutt uten å legge inn malinger først.
2. **Det finnes ingen plass for «slik ser det ut når det er riktig» per steg.**
   - Tabellen `plan_step_asset` finnes i datamodellen, men brukes ingen steder i koden.
   - Bildene ligger bare som referanser til hele figuren. Det svekker prinsipp 2 og 5 der de betyr mest.
3. **Det er ingen forskjell på «jobber med planen» og «planen er maleklar».**
   - Lagrer du en plan, er den godkjent (`VersionState` er `approved` eller `superseded`).
   - Prinsipp 4 sier at uferdige idéer har plass, og prinsipp 5 sier at du avgjør når planen er maleklar. Ingen av delene har et sted i appen i dag.
4. **Dashbord-følelsen kommer fra oppsettet, ikke fra fargene.**
   - Den kommer av fremdriftsstolper, tellere og statusmerker, den faste agentkolonnen og rutenett med like kort.
   - Det visuelle uttrykket (mørkegrønt og krem, serif-titler, store bilder) er et godt utgangspunkt.

---

## Flate for flate

| Flate | Forslag | Hvorfor |
|---|---|---|
| **Forsiden** «Mine spillprosjekter» | Juster | Bevar kortene med prosjektets illustrasjon (bildet først). Fjern fremdriftsstolpen og tellerne som det første du ser (prinsipp 10, «ikke et KPI-dashbord») |
| **Prosjektmenyen** til venstre | Juster | «Spill og illustrasjon» og «Miniatyrer» er greie. «Fordel bilder» vurderes i del 2. «Palett og prosess (snart)» er en plassholder som lover noe som ikke finnes, og bør bort til den bygges (D7) |
| **Agentkolonnen** (fast til høyre) | Ta ut av kjernen | Den tar omtrent en firedel av skjermen og viser forslag før du har gjort noe. Det strider mot beslutningen om grensesnittet først og prinsipp 9. Den kan skjules til agentstøtten legges til igjen. Koden bevares |
| **Miniatyrgalleriet** | Juster | Bevar bildet per figur, og at «har maleplan» og «0/1 ferdig» vises hver for seg (prinsipp 6). Fjern «IKKE STARTET»-merket og AI-knappene fra kortene. Rutenettet av like kort kan bli mer «brikker på et brett», men det er et designvalg som kan vente |
| **Verkstedet** (en figur, fanene Bilder, Maleplan og Palett, bildekolonnen til venstre) | Bevar, juster | Dette er planleggingsplassen, og oppbyggingen (bildene → planen → malingene) passer prinsipp 1–3. Bildekolonnen med illustrasjon og referanser er god. Juster: hovedknappen på Bilder-fanen er «Let etter bilder med AI». Lim inn og dra bør komme først (prinsipp 2) |
| **Maleplanen, visning** | Juster | Ren og lesbar. Mangler: en måte å si «maleklar» på (punkt 3 over), og bilder per steg (punkt 2) |
| **Maleplanen, redigering** | Bevar, juster | Steg med tekst, teknikk, oppskrift og maling, flytting av steg og deler, og ny versjon med avvik som følger med. Det er kjernen i planleggingen, og det er bygget. Juster: legg til bilde per steg. Sjekk at det er lett å legge inn maling som ikke er i paletten |
| **Painting Mode, oversikt** | Bevar | Referansen til venstre og delene som felter, iPad liggende. Nærmest prinsipp 5 av alt i appen. Små justeringer: tellere som «3 steg · 0/3» kan tones ned |
| **Painting Mode, en del** | Juster | Stegene med maling og fargeprøve, og lenken til verkstedguiden, er riktige. Juster: hvert steg har knappen «Rediger», som inviterer til nye vurderinger ved malepulten. Knappen registrerer et avvik. Å notere hva du gjorde annerledes, er verdifullt (prinsipp 7), men bør hete og se ut som et notat, ikke som redigering |
| **«Planen virker ikke»** | Bevar | Den eneste veien tilbake til planleggingen fra malepulten. Passer prinsipp 5 |
| **«Finn fram malingene»** | Bevar | Samler malingene for planen og sender det du mangler til handlelisten (prinsipp 3) |

---

## Det du må avgjøre (del 1)

**Besvart 6. desember 2026:** brukeren valgte forslaget på alle fem punktene, med «erstatt med brikker» på punkt 5 ([beslutningen](../beslutninger/2026-12-06-kjerneflyten-maleklar-og-malepulten.md)).

1. **Maleklar.** Skal en plan kunne være «under arbeid», og bli maleklar først når du sier det? I dag er en lagret plan alltid godkjent.
   - *Forslag:* ja. «Maleklar» erstatter «godkjent» som det du ser og trykker på.
2. **Agentkolonnen.** Skal den skjules i hele appen mens kjernen gjøres ferdig (R-7)?
   - *Forslag:* ja, bak en innstilling, så ingenting slettes.
3. **Bilde per steg.** Skal det med i kjernen (R-7)?
   - *Forslag:* ja. Datamodellen har allerede plass til det.
4. **Notater ved malepulten.** Skal «avvik» ved malepulten bli et notat om hva du gjorde annerledes, til senere læring? Eller skal det bort fra malepulten?
5. **Tellere og statusmerker.** Skal de bort fra forsiden og galleriet, eller bare tones ned?

## Del 2 (neste gjennomgang)

Disse flatene er ikke vurdert ennå:

- Spill og illustrasjon
- Fordel bilder
- Palett-fanen
- Malingssamlingen, importen og handlelisten
- Biblioteket: teknikker, oppskrifter, verkstedguiden og research
- Innstillingene
- Agentens egne flyter: bildejakt, kartlegging og maleplan med AI

Bibliotek og agent er utenfor kjernen nå, så del 2 kan være kortere for dem.
