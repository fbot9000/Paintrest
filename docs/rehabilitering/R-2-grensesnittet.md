# R-2 Vurdering av grensesnittet

**Del 1: kjerneflyten** (besvart 6. desember). **Del 2: resten av appen** (besvart 6. desember). Vurderingen er godkjent. Første gjennomgang, 6. desember 2026. Den er gjort av en agent og er et forslag. Brukeren avgjør.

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

---

# Del 2: resten av appen

Gjennomgått 6. desember 2026, på samme måte som del 1 (eksempeldata, ingen AI-nøkkel, stor skjerm). Agentflytene kunne ikke kjøres uten nøkkel. De er vurdert ut fra det som vises i appen og i koden.

## Det viktigste først

1. **Bildene du har valgt, er ikke det største på skjermen.**
   - I verkstedet, på Bilder-fanen, ligger referansene du har valgt, som små miniatyrbilder i venstre kolonne. Den store flaten er satt av til kandidater og søk.
   - Prinsipp 2 sier at bildene er målet planen sikter mot. Da bør de du har valgt, være det du ser mest av: en tavle, slik Pinterest er.
2. **Bilder kommer bare inn én vei: én figur om gangen.**
   - «Fordel bilder» tar bare imot det agenten finner. Uten AI er siden tom og sier «Her havner bildene agenten finner».
   - Har du funnet ti gode bilder fra et spill, må du åpne hver figur og lime dem inn der. En felles innboks for bilder du har funnet selv, ville passe prinsipp 2 og 9.
3. **Malingene er praktiske og nesten ferdige.**
   - Samlingen, importen og handlelisten virker uten AI.
   - Det som må endres, følger av beslutningen 6. desember: handlelisten og paletten bygger på «godkjente» planer og må bygge på «maleklar».
4. **Biblioteket er godt tenkt, men ligger utenfor kjernen nå.**
   - Teknikkartikkelen skiller allerede mellom kilder, uavklart, prøvd og erfaringer (prinsipp 8). Verkstedguiden er en ren side for malepulten (prinsipp 5).
   - Det er tomt i eksempeldataene, og mye av det er bygget for at agenten skal fylle det. Det kan stå som det er til kjernen virker.
5. **AI-knapper står overalt, også når det ikke finnes noen nøkkel.**
   - Eksempler: «✦ Finn bilde og fakta med AI», «✦ Kartlegg spillet med AI», «Let etter bilder med AI», «Research ny oppskrift».
   - Uten nøkkel fører de til en melding om å legge inn nøkkelen. Det er det samme mønsteret som agentkolonnen, og samme svar kan gjelde: skjul det bak innstillingen.

## Flate for flate

| Flate | Forslag | Hvorfor |
|---|---|---|
| **Spill og illustrasjon** | Bevar, juster | Stor illustrasjon, enkel redigering av tittel, år og utgiver, og BoardGameGeek er valgfritt («Prosjektet kan brukes med en gang»). Passer prinsipp 4 og 10. Juster: «✦ Finn bilde og fakta med AI» skjules sammen med agenten. Utvidelsene er nyttige, men kan ligge lenger ned eller foldes inn |
| **Fordel bilder** | Erstatt eller ta bort | Finnes bare for agentens funn. Se spørsmål 1 |
| **Bilder-fanen i verkstedet** | Juster | Lim inn og last opp virker, og godtar både bilde og lenke. Juster: de valgte bildene blir det store, og søk og AI flyttes til en knapp. Se spørsmål 2 |
| **Palett-fanen** | Juster | Viser malingene i planen, og du kan legge til fra samlingen. Teksten «Maleplanen fyller paletten når den godkjennes» endres til maleklar. Tom-tilstanden foreslår AI, men bør foreslå samlingen |
| **Malingssamlingen** | Bevar | Gruppert etter produsent, filtrene Har, Har ikke og Ukjent, og skjemaet husker produsenten til neste maling. Det er lite administrasjon for det den gir (prinsipp 3 og 10) |
| **Import av malinger** | Bevar | «Les uten AI» gjør at importen virker for hånd (prinsipp 9). Med AI leses lista i biter, og utkastet lagres mens du jobber |
| **Handlelisten** | Bevar, juster | Bygger på planene, og det du mangler, kommer fra «Finn fram malingene». Juster: «godkjente maleplaner» blir «maleklare» |
| **Teknikker i biblioteket** | Bevar | Statusmerkene (utkast, ikke prøvd, kilder uavklart) og boksen «Uavklart» er prinsipp 8 i praksis. Merkene her er ikke dashbord: de sier hva kunnskapen bygger på |
| **Verkstedguiden** | Bevar | Det du trenger til venstre, nummererte steg, og to knapper nederst: «Må justeres» og «Dette fungerte». Den ser ut som malepulten bør se ut, og kan være mønsteret for Painting Mode |
| **Oppskrifter** | Vent | Tom i eksempeldataene, så den er ikke prøvd. Oppskrifter er sentrale for prinsipp 7 («den samme oppskriften gir det samme resultatet»). Vurderes når kjernen virker |
| **Research** | Vent | Krever AI. Skjemaet skiller teknikk, oppskrift og «fra bilde», og sier tydelig at ingenting lagres før du godkjenner (prinsipp 9). Hører til agentlaget |
| **Innstillingene** | Juster | AI-delen er lang og teknisk (adresse, modeller, to søketjenester). Data-delen er god: hvor alt ligger, sikkerhetskopier og gjenoppretting. Juster: legg bryteren for agenten (fra beslutningen 6. desember) øverst, og fold AI-detaljene inn |
| **Lagringsstatus i toppen** | Juster | Viser hele stien til datamappen hele tiden («Lagret i /…/data · 00:35»). Det hører hjemme i innstillingene. I toppen holder «Lagret» eller en feilmelding |
| **Agentflytene** (bildejakt, kartlegging, maleplan med AI) | Vent | Utenfor kjernen nå. Koden bevares og skjules bak innstillingen. De vurderes igjen når agentstøtten legges til, mot prinsipp 9 og D10 og D11 |

## Det du må avgjøre (del 2)

**Besvart 6. desember 2026:** brukeren valgte forslaget på alle fem punktene ([beslutningen](../beslutninger/2026-12-06-bildene-agentlaget-og-biblioteket.md)).

1. **En felles bildeinnboks.** Skal «Fordel bilder» bli et sted der du kan lime inn eller dra inn mange bilder på en gang, og så fordele dem på figurene? Agentens funn kan havne samme sted senere.
   - *Forslag:* ja, men etter kjernen (R-7). Til da skjules «Fordel bilder» sammen med agenten.
2. **De valgte bildene som tavle.** Skal Bilder-fanen vise bildene du har valgt, stort, og flytte søk til en knapp?
   - *Forslag:* ja, i R-7. Det er en liten endring som gjør prinsipp 2 synlig.
3. **AI-knappene.** Skal alle AI-knapper skjules sammen med agentkolonnen når agenten er slått av?
   - *Forslag:* ja. Én bryter for hele agentlaget.
4. **Biblioteket.** Skal biblioteket stå som det er mens kjernen gjøres ferdig, og bare få de lenkene kjernen trenger (teknikk og oppskrift fra et steg)?
   - *Forslag:* ja. Verkstedguiden kan være forbildet for hvordan malepulten ser ut.
5. **Lagringsstatus.** Skal toppen bare si «Lagret», og stien flyttes til innstillingene?
   - *Forslag:* ja. Dette er et lite valg, men det endrer det du ser hele tiden.

## Når R-2 er godkjent

Godkjent 6. desember 2026. Det du bestemte i del 1 og del 2, er skrevet inn i [produktspesifikasjonen](../PRODUKTSPESIFIKASJON.md) som «bestemt». Det som gjelder kjernen, er innholdet i R-7. Resten står som retning til det tas opp igjen.
