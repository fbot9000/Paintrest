# Produktspesifikasjon (utkast)

**Utkast, startet 5. desember 2026.** Godkjent av brukeren som utgangspunkt for videre konsolidering, men ikke ferdig. Her står de konkrete produktvalgene. [Prinsippene](PRINSIPPER.md) sier *hvorfor* Paintrest er som det er; spesifikasjonen sier *hva* Paintrest gjør. Rehabiliteringen samler produktvalg hit fra de andre dokumentene ([planen](rehabilitering/PLAN.md), R-2 og R-3).

Hvert punkt er merket. Skillet beholdes:

- **Bestemt:** brukeren har bestemt det, med dato og lenke til beslutningen. «Ditt ønske» betyr at du ba om funksjonen, og at den ble bygget slik.
- **Forslag:** foreslått av en agent, ikke bestemt. Brukeren avgjør forslagene i R-2 eller senere.

Alle produktvalgene i [beslutninger/](beslutninger/) står her fra 10. desember 2026 (R-3 steg 6). Beslutningene er grunnen, og spesifikasjonen sier hva som gjelder. Beslutningene om arbeidsmåten står i [CLAUDE.md](../CLAUDE.md) og [PROSESS.md](PROSESS.md). Valgene agentene har tatt selv, står i [testversjoner/neste.md](testversjoner/neste.md) til du har gått gjennom dem. Ordene står i ordlisten nederst.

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
| Bestemt | Enkle prosesser som gir deg nok kontroll, uten at du må godkjenne hver minste del. Gjerne med dra og slipp. Skissene i Figma er forslag, ikke krav ([beslutningen](beslutninger/2026-11-24-enkle-prosesser-nok-kontroll.md)) | 24. nov |
| Bestemt | Målestokken er prinsippene, denne spesifikasjonen og beslutningene. Kildedokumentene fra november er arkivert som referanse ([beslutningen](beslutninger/2026-12-09-kildedokumentene-arkiveres-og-avvik-avvikles.md)) | 9. des |
| Bestemt | Siden skal føles som en forlengelse av brettspillet, være gøy å pusle med når du planlegger, og gi en helhetsfølelse for spillet og malingen. Bildene av spillet og figurene bærer siden: ingen rekvisitter, og ingen bildedashbord ([beslutningen](beslutninger/2026-12-13-spillsiden-og-figursiden.md)) | 13. des |
| Forslag | Datamodellen, planversjonene, lagringen og serveren beholdes som grunnmur | – |

## Prosjektene og spillet

| | Valg | Når |
|---|---|---|
| Bestemt | Kartlegging av hele spillet: én kjøring finner kildene for spillet og hvem som er hvem. Resultatet lagres, så senere kjøringer bygger på det. Ditt ønske ([AVVIK 36](arkiv/AVVIK.md)) | 11. nov |
| Bestemt | Bilde og fakta for spillet med AI: agenten finner, du velger hva som brukes. Ditt ønske ([AVVIK 39](arkiv/AVVIK.md)) | 11. nov |
| Bestemt | Spillsiden har spillet øverst: boksen, tittelen og et stort bilde av spillet ([beslutningen](beslutninger/2026-12-13-spillsiden-og-figursiden.md)) | 13. des |
| Bestemt | Kategoriene er inngangene til figurene. Er det mange kategorier, brytes de over flere rader | 13. des |
| Bestemt | Figurene står på hyller med bilde, navn og en håndfull farger. Mange figurer gir flere hyller, ikke rulling til siden. En figur uten bilde vises som en silhuett som ber om et bilde | 13. des |
| Bestemt | Du legger til én miniatyr fra en tom plass på hylla, eller mange på én gang som en liste med én per linje («× 6» for en gruppe). Du kan lage nye kategorier og flytte en figur til en annen | 13. des |
| Forslag | Kategoriene er dine egne. Paintrest foreslår dem fra spillet: fraksjonene der spillet har fraksjoner, ellers typene. Utvidelsen står på figuren, men deler ikke opp siden (D15) | – |
| Forslag | Det store bildet øverst er et bilde av alt i boksen, fra spillets nettside, BGG, Kickstarter eller Gamefound, eller ditt eget (D16) | – |

## Planleggingen

| | Valg | Når |
|---|---|---|
| Bestemt | Navnet er bevisst Paint + Pinterest | 5. des |
| Bestemt | Gode bilder du kan bruke, er det viktigste. Hvor de kommer fra, er ikke det viktige | 5. des |
| Bestemt | Bildene du har valgt, er det største for figuren. Søk ligger bak en knapp. Fra 13. des står de øverst på figursiden, ikke på en egen Bilder-fane ([beslutningen](beslutninger/2026-12-13-spillsiden-og-figursiden.md)) | 6. des |
| Bestemt | En felles bildeinnboks der du legger inn mange bilder og fordeler dem på figurene. Bygges etter kjernen (R-7) | 6. des |
| Bestemt | Bildeforslag brukes bilde for bilde («Fordel bilder»). Å lagre ett bilde godkjenner ikke resten av forslaget. Ditt ønske ([AVVIK 38](arkiv/AVVIK.md)) | 11. nov |
| Bestemt | Bildejakten går i tre faser: finn figuren, malt av andre, og maleguider. Figuren huskes, og du kan merke kilder som viser den. Ditt ønske ([AVVIK 35](arkiv/AVVIK.md)) | 11. nov |
| Bestemt | Figursiden samler bildene, malingene og planen på én side, i samme stil som spillsiden. Fanene Bilder, Maleplan og Palett blir borte ([beslutningen](beslutninger/2026-12-13-spillsiden-og-figursiden.md)) | 13. des |
| Bestemt | På figursiden står malingene i planen som store klatter, og hver del er et kort med et bilde for delen, navnet og stegene. Velger du en del, viser det store bildet den, og bare delens malinger lyser | 13. des |
| Bestemt | Figursiden viser det bildene har, men planen mangler («I bildene, men ikke i planen»), og det kan bli nye deler. Legges en del til i en plan som er maleklar, tas merket av, og siden sier hvorfor | 13. des |
| Forslag | Fargene i et bilde foreslås uten AI: Paintrest leser fargene og finner nærmeste maling du har. Du velger malingene selv | – |
| Forslag | Hvert bilde kan få en jobb i planen: illustrasjonen, referansen ved malepulten, grunnlaget for fargene eller bildet til et steg | – |
| Forslag | Bilder kommer inn ved å lime inn, dra fra nettleseren eller laste opp. Kilden lagres i bakgrunnen | – |
| Forslag | Å velge bort et bilde er like lett som å legge det til | – |
| Forslag | Funnene kan sammenlignes: flere malte versjoner av samme figur side om side, fargene i et bilde ved siden av malingene du har, og det malte eksempelet ved siden av steget det viser | – |
| Bestemt | Eksakte malingsprodukter kreves i den maleklare planen, ikke når du utforsker | 5. des |
| Forslag | Mangler planen en maling, havner den på handlelisten før du går ut i verkstedet | – |
| Bestemt | En lagret planversjon endres aldri. En endring blir en ny versjon. Før den lagres, velger du hvilke notater fra malepulten som bakes inn. Resten følger med, og avkrysningene følger delene ([beslutningen](beslutninger/2026-11-24-ny-planversjon-avvik-og-fremdrift.md)) | 24. nov |
| Bestemt | Når en plan får en ny versjon, kjennes en del igjen på navnet og et steg på instruksen, når de ikke er redigert fra en kjent del eller et kjent steg ([valgene](beslutninger/2026-11-24-valg-i-maleplanen-godtatt.md)) | 24. nov |
| Bestemt | Et steg kan peke på en teknikk og en oppskrift. Steget får ikke oppskriftens malinger. «Bruk i prosjekt» fra biblioteket bygges ikke nå ([valgene](beslutninger/2026-11-24-valg-i-maleplanen-godtatt.md)) | 24. nov |

## Malepulten (Painting Mode)

| | Valg | Når |
|---|---|---|
| Bestemt | iPad ved malepulten | 5. des |
| Bestemt | En plan kan ligge under arbeid. Du merker den som *maleklar* når du er trygg, og «maleklar» erstatter «godkjent» | 6. des |
| Bestemt | Et steg kan ha et bilde av hvordan det skal se ut når det er riktig | 6. des |
| Bestemt | «Rediger» ved malepulten blir et notat om hva du gjorde annerledes, til læring for neste plan | 6. des |
| Bestemt | Du avgjør selv når en plan er maleklar. Det kreves ikke at alle felt er fylt ut, og kjente teknikker trenger ikke forklares på nytt | 5. des |
| Forslag | Painting Mode viser ingen nye forslag, alternativer eller research. Unntaket er «Planen virker ikke», som sender deg tilbake til planleggingen. Dette finnes i appen i dag | – |
| Bestemt | Et forslag fra «Planen virker ikke» tas i bruk i verkstedet, ikke i Painting Mode ([valgene](beslutninger/2026-11-24-valg-i-maleplanen-godtatt.md)) | 24. nov |
| Bestemt | Tellere, fremdriftsstolper og statusmerker erstattes av brikker: hvor figuren står (ikke startet, maleklar, under maling, ferdig). Maleklar og malt holdes atskilt | 6. des |

## Malingene og handlelisten

| | Valg | Når |
|---|---|---|
| Bestemt | Malingssamlingen er din egen. Eksempeldataene har ingen malinger, og «Tilbakestill eksempeldata» beholder samlingen. Eksempelmalinger fra før fjernes bare når du trykker «Fjern eksempelmalingene» ([beslutningen](beslutninger/2026-11-11-malingssamlingen-er-brukerens-egen.md)) | 11. nov |
| Bestemt | En skjult maling kan slettes for godt, etter at appen har vist hva som mister den ([beslutningen](beslutninger/2026-11-11-malingssamlingen-er-brukerens-egen.md)) | 11. nov |
| Bestemt | Malingstypene har også ink, dry og air. Wash står under shade ([beslutningen](beslutninger/2026-11-24-malingstyper-ink-dry-air.md)) | 24. nov |
| Bestemt | En malekjede er en oppskrift: en fargerekke med roller i biblioteket. Malingen viser hvilke oppskrifter den er med i ([beslutningen](beslutninger/2026-11-24-malekjeder-er-oppskrifter.md)) | 24. nov |
| Bestemt | Malinger du ikke har, og som står i en plan, kommer på handlelisten som «nødvendig». Du kan også legge til selv, med prioriteten nødvendig, anbefalt eller ønskeliste. Én rad per maling, filter per prosjekt, og «Kjøpt» gjør malingen til din ([beslutningen](beslutninger/2026-11-24-handleliste-fra-planene-og-manuelt.md)). Fra 6. desember gjelder det de maleklare planene | 24. nov |
| Bestemt | Malinger der du ikke vet om du har dem, kommer også på listen. Ferdigmalte miniatyrer teller ikke. En maling fra planene kan ikke fjernes fra listen, bare få lavere prioritet, kjøpes eller settes som «Har» ([valgene](beslutninger/2026-11-24-valg-i-handlelisten-godtatt.md)) | 24. nov |

## Kunnskapen

| | Valg | Når |
|---|---|---|
| Forslag | En plan kan vise til en teknikk eller oppskrift i stedet for å forklare den på nytt. Dette finnes delvis i dag (O-2) | – |
| Bestemt | Biblioteket er ikke låst. Teknikker og oppskrifter har ingen versjoner, og du endrer dem direkte. «Godkjent» er et merke, ikke en lås ([beslutningen](beslutninger/2026-11-11-biblioteket-er-ikke-last.md)) | 11. nov |
| Bestemt | En oppskrift kan være bare en fargerekke, eller ha en fremgangsmåte for en bestemt effekt. Kategorier er merkelapper i fritekst ([beslutningen](beslutninger/2026-11-11-biblioteket-er-ikke-last.md)) | 11. nov |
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
| Bestemt | Verkstedet har samme agentkolonne som miniatyrsiden, og kildelisten ligger i Bilder-fanen ([beslutningen](beslutninger/2026-11-24-agentkolonne-i-verkstedet.md)) | 24. nov |
| Bestemt | Bildejakten og maleplanen har hver sin samtale per miniatyr, atskilt fra samtalen i agentkolonnen ([beslutningen](beslutninger/2026-11-11-egne-oppgaver-for-verkstedet.md)) | 11. nov |
| Bestemt | Agentkolonnen skjules bak en innstilling mens kjernen gjøres ferdig. Koden beholdes | 6. des |
| Bestemt | Den samme innstillingen skjuler alle AI-knappene og «Fordel bilder». Én bryter for hele agentlaget | 6. des |
| Forslag | Agenten fyller de samme tingene som du fyller for hånd. Den har ingen egen kolonne og ingen egne skjermer | – |
| Forslag | Agenten hjelper i planleggingen, ikke ved malepulten | – |

## Ellers i appen

| | Valg | Når |
|---|---|---|
| Bestemt | Toppen viser bare «Lagret» eller en feilmelding. Stien til datamappen står i innstillingene | 6. des |
| Bestemt | Paintrest er en webapp i nettleseren ([beslutningen](beslutninger/2026-11-09-klient-react-og-typescript.md)) | 9. nov |
| Bestemt | Paintrest er en lokal app for én bruker: serveren og dataene er på Macen, og iPad-en bruker appen over samme nett. PostgreSQL, flere brukere og bruk utenfor hjemmenettet er ikke mål ([beslutningen](beslutninger/2026-12-10-paintrest-er-en-lokal-app.md)) | 10. des |
| Bestemt | Dataene ligger i én fast mappe på maskinen, `data` ved siden av koden og utenfor git, så du ser de samme dataene uansett nettleser ([fast mappe](beslutninger/2026-11-10-fast-datamappe.md), [samlemappen](beslutninger/2026-12-05-samlemappe-for-kode-og-data.md)). Det kommer ingen database etter ([D4](beslutninger/2026-12-10-paintrest-er-en-lokal-app.md)) | 10. nov og 5. des |

## Prioritert ned

| | Valg | Når |
|---|---|---|
| Bestemt | Bilde av din egen ferdige figur er langt fra prioritet | 5. des |

## Ordlisten

Ordene i appen, navnene i koden, og hva de betyr. «Bestemt» er avgjort av deg (D9 i [planen](rehabilitering/PLAN.md)). Resten er forslag: slik ordene brukes i dag, til D9 er avgjort.

| | Ord i appen | I koden | Betyr |
|---|---|---|---|
| Forslag | Prosjekt | `project` | Ett spill du maler, med utvidelsene du har valgt |
| Forslag | Spill, utvidelse | `game`, `expansion` | Brettspillet og utvidelsene til det. Kan kobles til BoardGameGeek |
| Forslag | Miniatyr | `miniature_subject` (`subject`) | Én rad i galleriet: en enkeltfigur eller en malegruppe |
| Forslag | Figur | `physical_count` | Én fysisk figur. En malegruppe har flere figurer |
| Forslag | Enkeltfigur, malegruppe | `grouping`: `single`, `group` | Én figur, eller flere figurer som males etter samme plan |
| Bestemt (6. des) | Brikke | `Pieces` | Viser hvor en figur står: ikke startet, maleklar, under maling eller ferdig |
| Forslag | Verkstedet (miniatyrverkstedet) | `features/workspace`, `Workspace.tsx` | Siden for én miniatyr, med Bilder, Maleplan og Palett. Ikke det samme som arbeidsrommet |
| Forslag | – | `workspace` | Arbeidsrommet: alle dataene dine. Vises ikke i appen |
| Forslag | Maleplan, versjon | `paint_plan_version` | Planen for én miniatyr. En lagret versjon endres aldri |
| Bestemt (6. des) | Maleklar, under arbeid | `plan_state`: `approved`, `draft` | Om du er trygg på planen. Du merker den maleklar selv |
| Forslag | Del, felles operasjon | `plan_element` (`part`, `operation`) | En del av figuren, eller noe som gjøres for hele figuren (som grunning) |
| Forslag | Steg | `plan_step` | Én ting du gjør, med instruks, malinger og eventuelt bilde, teknikk og oppskrift |
| Forslag | Palett | `palette_entry` | Malingene en miniatyr males med, gruppert per del |
| Bestemt (6. des) | Malepulten (i appen heter skjermen fortsatt Painting Mode) | `features/painting` | Der du maler etter planen, på iPad. Valgene er tatt |
| Bestemt (6. des) | Notat | `local_deviation` | Det du gjorde annerledes ved malepulten. Het «avvik» før, og heter det fortsatt i koden |
| Forslag | Bake inn | `baked_deviation_ids` | Å skrive et notat inn i neste versjon av planen |
| Forslag | Under maling, ferdig | `in_progress`, `paint_completion` | Figuren er påbegynt, eller ferdig malt |
| Forslag | Maling, samlingen | `paint_product`, `inventory_entry` | Et malingsprodukt, og om du har det |
| Forslag | Handlelisten | `shopping_need` | Malinger du skal kjøpe |
| Forslag | Teknikk | `technique` | Hvordan noe gjøres, som en kort artikkel |
| Forslag | Oppskrift, fargerekke, malekjede | `recipe`, `recipe_paint` | Malinger i rekkefølge med roller, eventuelt med fremgangsmåte. En malekjede er en oppskrift |
| Forslag | Erfaring | `technique_experience` | Hvordan teknikken fungerte da du prøvde den |
| Forslag | Verkstedguiden | `WorkshopGuide.tsx` | Teknikken som kort guide for iPad. Ikke det samme som verkstedet |
| Forslag | Agenten | `server/agent`, `src/agent` | AI-hjelperen. Av til du slår den på |
| Forslag | Agentkolonnen | `AgentPanel` | Kolonnen til høyre med «Jobber nå», «Venter på deg» og «Samtale» |
| Forslag | Oppdrag | `focus.kind`, `server/agent/missions` | Det agenten skal gjøre: bildejakt, maleplan, kartlegging, research, spillfakta eller produktbilder |
| Forslag | Kjøring | `runs.ts`, `POST /api/agent/run` | Én gang agenten jobber med et oppdrag. Brukes også om «runde» og «tur» |
| Forslag | – | `research_task` | Agentens oppgave: samtalen og forslagene for én miniatyr, ett spill eller én research. Ikke det samme som oppgavene i OPPGAVER.md |
| Forslag | Forslag, ta i bruk, godkjenn | `research_proposal` | Noe agenten foreslår, som venter på deg. Planer tas i bruk, resten godkjennes |
| Forslag | Angre | `agent_change_set` | Fører tilbake alt agenten endret i én kjøring |
| Forslag | Bildejakt | `images` | Agenten leter etter bilder av én miniatyr |
| Forslag | Kartlegging | `game`, `survey` | Agenten finner kildene for hele spillet og hvem som er hvem |
| Forslag | Figuren | `identity` | Hvem miniatyren er: offisielt navn, andre navn og offisielle bilder |
| Forslag | Kilde | `source` | En nettside eller video et bilde eller en opplysning kom fra |
| Forslag | Fordel bilder | `DistributePage`, `placeImages` | Å legge bildene agenten fant, på miniatyrene |
