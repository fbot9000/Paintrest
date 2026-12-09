# Produktspesifikasjon (utkast)

**Utkast, startet 5. desember 2026.** Godkjent av brukeren som utgangspunkt for videre konsolidering, men ikke ferdig. Her står de konkrete produktvalgene. [Prinsippene](PRINSIPPER.md) sier *hvorfor* Paintrest er som det er; spesifikasjonen sier *hva* Paintrest gjør. Rehabiliteringen samler produktvalg hit fra de andre dokumentene ([planen](rehabilitering/PLAN.md), R-2 og R-3).

Hvert punkt er merket. Skillet beholdes:

- **Bestemt:** brukeren har bestemt det, med dato.
- **Forslag:** foreslått av en agent, ikke bestemt. Brukeren avgjør forslagene i R-2 eller senere.

Beslutningene i [beslutninger/](beslutninger/) gjelder fortsatt. Hvordan de passer inn her, gås gjennom når spesifikasjonen skrives ferdig.

---

## Retning for utviklingen

| | Valg | Når |
|---|---|---|
| Bestemt | Funksjonsutviklingen er satt på pause til rehabiliteringen er ferdig | 5. des |
| Bestemt | Grensesnittet bygges først, slik at du får ferdig malte miniatyrer. Agentstøtte legges til etterpå, for å fylle grensesnittet | 5. des |
| Bestemt | Paintrest skal føles som et brettspill, ikke som et KPI-dashbord, med grensesnittet i Cookbook som inspirasjon | 5. des |
| Bestemt | Vi bygger på styrken: å finne gode bilder, bruke dem aktivt og vise funnene godt | 5. des |
| Bestemt | Vi starter med prinsippene, ikke med designstudier. Figma har fungert middels | 5. des |
| Bestemt | Ingenting i dagens grensesnitt erstattes før det er vurdert hva som er verdt å bevare (R-2) | 5. des |
| Forslag | Datamodellen, planversjonene, lagringen og serveren beholdes som grunnmur | – |

## Planleggingen

| | Valg | Når |
|---|---|---|
| Bestemt | Navnet er bevisst Paint + Pinterest | 5. des |
| Bestemt | Gode bilder du kan bruke, er det viktigste. Hvor de kommer fra, er ikke det viktige | 5. des |
| Bestemt | Bildene du har valgt, er det største på Bilder-fanen, som en tavle. Søk ligger bak en knapp | 6. des |
| Bestemt | En felles bildeinnboks der du legger inn mange bilder og fordeler dem på figurene. Bygges etter kjernen (R-7) | 6. des |
| Forslag | Hvert bilde kan få en jobb i planen: illustrasjonen, referansen ved malepulten, grunnlaget for fargene eller bildet til et steg | – |
| Forslag | Bilder kommer inn ved å lime inn, dra fra nettleseren eller laste opp. Kilden lagres i bakgrunnen | – |
| Forslag | Å velge bort et bilde er like lett som å legge det til | – |
| Forslag | Funnene kan sammenlignes: flere malte versjoner av samme figur side om side, fargene i et bilde ved siden av malingene du har, og det malte eksempelet ved siden av steget det viser | – |
| Bestemt | Eksakte malingsprodukter kreves i den maleklare planen, ikke når du utforsker | 5. des |
| Forslag | Mangler planen en maling, havner den på handlelisten før du går ut i verkstedet | – |

## Malepulten (Painting Mode)

| | Valg | Når |
|---|---|---|
| Bestemt | iPad ved malepulten | 5. des |
| Bestemt | En plan kan ligge under arbeid. Du merker den som *maleklar* når du er trygg, og «maleklar» erstatter «godkjent» | 6. des |
| Bestemt | Et steg kan ha et bilde av hvordan det skal se ut når det er riktig | 6. des |
| Bestemt | «Rediger» ved malepulten blir et notat om hva du gjorde annerledes, til læring for neste plan | 6. des |
| Bestemt | Du avgjør selv når en plan er maleklar. Det kreves ikke at alle felt er fylt ut, og kjente teknikker trenger ikke forklares på nytt | 5. des |
| Forslag | Painting Mode viser ingen nye forslag, alternativer eller research. Unntaket er «Planen virker ikke», som sender deg tilbake til planleggingen. Dette finnes i appen i dag | – |
| Bestemt | Tellere, fremdriftsstolper og statusmerker erstattes av brikker: hvor figuren står (ikke startet, maleklar, under maling, ferdig). Maleklar og malt holdes atskilt | 6. des |

## Kunnskapen

| | Valg | Når |
|---|---|---|
| Forslag | En plan kan vise til en teknikk eller oppskrift i stedet for å forklare den på nytt. Dette finnes delvis i dag (O-2) | – |
| Bestemt | Biblioteket står som det er mens kjernen gjøres ferdig, og får bare lenkene kjernen trenger | 6. des |
| Bestemt | Verkstedguiden er forbildet for hvordan malepulten ser ut | 6. des |

## Agenten

### Hva agenten kan gjøre uten å spørre

Dette er godkjenningsmodellen. Den står bare her. Brukerveiledningen sier hvordan det ser ut, og ARKITEKTUR hvordan det er bygget. D3 i [planen](rehabilitering/PLAN.md) avgjør resten, område for område.

| | Valg | Når |
|---|---|---|
| Bestemt | Agenten endrer bare i prosjektet den jobber i. Andre prosjekter, malingskatalogen og biblioteket kan den bare foreslå endringer i, og du godkjenner hvert forslag ([grunnreglene](beslutninger/2026-11-10-grunnregler-for-agentens-frihet.md)) | 10. nov |
| Bestemt | Ingenting skjer uten at du ser det. Agenten kjører bare når du starter den, og alt den endrer, foreslår eller lagrer, vises i agentkolonnen ([grunnreglene](beslutninger/2026-11-10-grunnregler-for-agentens-frihet.md)) | 10. nov |
| Bestemt | Inne i prosjektet endrer agenten direkte når du skriver til den i agentkolonnen: den kan lage, endre, dele, slå sammen og slette miniatyrer, og lage maleplaner med malinger som finnes i katalogen. Hver runde kan angres samlet med «Angre» ([stor frihet](beslutninger/2026-11-10-agenten-far-stor-frihet-i-prosjektet.md), [direkte med angre](beslutninger/2026-11-10-agenten-endrer-direkte-med-angre.md)) | 10. nov |
| Bestemt | Bildeutvalg, maleplaner med malinger som ikke finnes i katalogen, og det du starter fra en egen visning (bildejakt, maleplan, «Planen virker ikke»), venter på deg som forslag ([direkte med angre](beslutninger/2026-11-10-agenten-endrer-direkte-med-angre.md)) | 10. nov |
| Bestemt | Spillfakta og produktbilder: agenten finner, og du velger hva som brukes ([produktbilder](beslutninger/2026-11-24-produktbilder-agenten-finner-du-velger.md)) | 24. nov |
| Bestemt | En ny versjon av en plan som har notater fra malepulten, venter på deg, så du velger hvilke notater som bakes inn ([ny planversjon](beslutninger/2026-11-24-ny-planversjon-avvik-og-fremdrift.md)) | 24. nov |
| Bestemt | Om agenten skal holde seg til malinger du har, velger du selv ([du velger malingene](beslutninger/2026-11-11-du-velger-malingene-selv.md)) | 11. nov |
| Bestemt | En plan blir maleklar bare når du merker den. Et forslag fra agenten tas i bruk som «under arbeid» ([kjerneflyten](beslutninger/2026-12-06-kjerneflyten-maleklar-og-malepulten.md)) | 6. des |

### Agenten i grensesnittet

| | Valg | Når |
|---|---|---|
| Bestemt | Agentkolonnen skjules bak en innstilling mens kjernen gjøres ferdig. Koden beholdes | 6. des |
| Bestemt | Den samme innstillingen skjuler alle AI-knappene og «Fordel bilder». Én bryter for hele agentlaget | 6. des |
| Forslag | Agenten fyller de samme tingene som du fyller for hånd. Den har ingen egen kolonne og ingen egne skjermer | – |
| Forslag | Agenten hjelper i planleggingen, ikke ved malepulten | – |

## Ellers i appen

| | Valg | Når |
|---|---|---|
| Bestemt | Toppen viser bare «Lagret» eller en feilmelding. Stien til datamappen står i innstillingene | 6. des |

## Prioritert ned

| | Valg | Når |
|---|---|---|
| Bestemt | Bilde av din egen ferdige figur er langt fra prioritet | 5. des |
