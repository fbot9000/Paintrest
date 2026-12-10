# Til neste testversjon: valg agentene tok selv

Agentene tar små valg selv, ut fra beslutningene og [enkle prosesser med nok kontroll](../beslutninger/2026-11-24-enkle-prosesser-nok-kontroll.md). Hvert valg føres her, med én linje og en lenke til der det står mer ([beslutningen](../beslutninger/2026-12-09-kildedokumentene-arkiveres-og-avvik-avvikles.md)).

Når neste testversjon lages, blir lista delen «Valg agentene tok selv». Du godtar eller endrer valgene samlet, og så tømmes lista.

## Valgene

### Fra AVVIK.md

De 16 avsnittene merket «Antatt av agenten» som du ikke har godtatt før, flyttet hit 9. desember 2026 (R-3). Valgene i avvik 40, 42 og 44 som du godtok 24. november ([handlelisten](../beslutninger/2026-11-24-valg-i-handlelisten-godtatt.md), [maleplanen](../beslutninger/2026-11-24-valg-i-maleplanen-godtatt.md)), er ikke med. Teksten er litt forkortet, men valgene er de samme. Beskrivelsen rundt står i [ARKITEKTUR](../ARKITEKTUR.md) og [BRUKERVEILEDNING](../BRUKERVEILEDNING.md), og AVVIK.md er [arkivert](../arkiv/README.md).

**Handlelisten** (O-18, [beslutningen](../beslutninger/2026-11-24-handleliste-fra-planene-og-manuelt.md))

- **Finn fram malingene:** én knapp legger alle malingene i listen som du mangler og som ikke står på handlelisten, som «nødvendig» for miniatyrens prosjekt (`origin = manual`). Det gjelder for eksempel byttet maling fra åpne avvik. Malinger planen allerede setter på listen, merkes «På handlelisten».

**En ny planversjon** (O-1, [beslutningen](../beslutninger/2026-11-24-ny-planversjon-avvik-og-fremdrift.md))

- **Å bake inn** skjer i utkastet før lagring, så brukeren ser og kan rette resultatet: byttet maling byttes i steget (eller i hele delen, for et avvik på delen), endret instruks erstatter teksten, et ekstra steg legges etter steget (eller sist i delen), og en merknad legges til som «Merknad: …» på slutten av steget.

**Malekjeder** (O-16, [beslutningen](../beslutninger/2026-11-24-malekjeder-er-oppskrifter.md))

- Det holder å be om kjeden i meldingen. Agenten får ingen egen instruks for malekjeder, og ingenting sjekker at malingen faktisk er med i utkastet. Du ser det i utkastet før du lagrer.

**Agentkolonnen** (O-17, [beslutningen](../beslutninger/2026-11-24-agentkolonne-i-verkstedet.md))

- **Én kolonne** (`AgentPanel` med `AgentWork.tsx`) i prosjektet og i verkstedet, med «Jobber nå», «Venter på deg» og «Samtale». Verkstedet har ikke lenger sin egen kolonne for agent og kilder. Åpen eller lukket gjelder begge steder.
- **Jobber nå** viser kartleggingen og bildejakter og maleplaner for miniatyrene i prosjektet. Agentpanelets egen tur vises i samtalen, ikke her. En ferdig kjøring står til du lukker den.
- **Venter på deg** regnes ut for hele prosjektet: bildefunn som ikke er lagt på en miniatyr, miniatyrer med noe å gå gjennom, manglende miniatyrer fra kartleggingen, og planforslag fra verkstedet. Planforslag fra samtalen vises i samtalen, ikke to steder. Bildeforslagene står ikke lenger som rader i samtalen. Tavlen og gjennomgangen er stedet for dem.
- **Spørsmål 2 fra skissene (B-1):** Nye miniatyrer fra samtalen legges inn med en gang, med «Angre». Manglende miniatyrer fra kartleggingen venter fortsatt på «Legg til», fordi de kan være mange og usikre, men alle tas med ett trykk («Legg til alle»), og enkeltting tas ut med ×.
- **Dra og slipp:** Bildefunn i «Venter på deg» (de åtte første, de sikreste først) kan dras til et miniatyrkort eller inn i verkstedet, og kan angres. Med berøring på iPad virker ikke dra og slipp mellom kolonnen og kortene. Der er «Fordel bilder» og gjennomgangen alternativet.
- **Kildelisten** ligger nederst i Bilder-fanen. Maleplan-fanen viser ikke lenger hvilke kilder planen bygger på. De står i forslaget og i agentens melding.
- **Miniatyrlisten** har ikke lenger fremdriftsboksen, «Mangler i listen», «Fordel bilder (N)» eller «Gå gjennom én og én» øverst. Alt det står i kolonnen. Skissenes stiplede kort for manglende miniatyrer i rutenettet er ikke bygget.

**Dra og slipp i maleplanen** (O-19)

- **Hvor:** i utkastet når du redigerer planen eller et forslag. Den godkjente planen leses bare. Palett-fanen har ikke fått dra og slipp, fordi rekkefølgen der ikke betyr noe.
- **Malingene å dra** er miniatyrens palett, én per maling. Er paletten tom, brukes malingene planen allerede har. En maling som står i steget fra før, legges ikke inn to ganger.
- **Rollen** tas fra palettens rolletekst når den sier det (høylys, skygge, wash, glasur, lag, base, blanding). Ellers blir den «Annet», og du endrer den i steget.
- **Berøring:** På iPad er alternativet å trykke på malingen og så «+ Navn» på steget. Deler flyttes med «⋯» → «Flytt opp/ned», og steg med pilene eller «Flytt opp/ned». Steg som flyttes forbi kanten av en del, havner i delen før eller etter.
- **En del som blir tom** når stegene dras ut, tas ikke med når du lagrer.
- **Kjennes igjen:** Et steg som flyttes til en annen del, beholder `from_step_id`, men kobles bare til steg i delen den ble redigert fra. Avvik på steget følger da med på delen, ikke på steget.

**Malingene** (R-5)

- **Én regel for å kjenne igjen en maling.** Agentens utkast, planene og importen bruker samme regel (`findProduct`): produsentens andre navn og skrivemåter teller som samme produsent, og en serie som motsier samlingen, er en annen maling. Nå må du velge selv når agenten skriver «Vallejo Game Color Black» og samlingen bare har Model Color «Black». Skjulte malinger tilbys ikke.
- **En maling du oppretter fra et agentutkast** lages på samme måte som i samlingen. Fargen merkes som anslått, og typen leses fra serien («Shade» blir shade, «Xpress» blir contrast). Før ble typen alltid «Annet».

**Kjerneflyten** (R-7, [bildene og agentlaget](../beslutninger/2026-12-06-bildene-agentlaget-og-biblioteket.md), [maleklar og malepulten](../beslutninger/2026-12-06-kjerneflyten-maleklar-og-malepulten.md))

- **Bryteren for agenten** lagres i nettleseren på hver enhet (`localStorage`), ikke i dataene, og er av til du slår den på. Agentens påbegynte kjøringer og forslag ligger der fortsatt, men vises ikke mens den er av. Toppen sier «Lagret», «Lagret i nettleseren» eller «Lagres ikke», og stien står i verktøytipset og i innstillingene.
- **Brikkene** er runde: tom, prikk, halv og full for ikke startet, maleklar, under maling og ferdig.
- **Maleklar** lagres på miniatyren, i feltet som før het «godkjent» (`plan_state`). Dataene endres derfor ikke: en plan som var godkjent, er maleklar.
    - En plan du lagrer, er under arbeid, med mindre du velger «Lagre som maleklar».
    - Et forslag fra agenten tas i bruk med «Ta i bruk» og blir liggende under arbeid. Agentens andre forslag (bilder, malinger, biblioteket) heter fortsatt «Godkjenn».
    - Du kan male etter en plan som er under arbeid. Painting Mode sier fra, men stopper deg ikke.
    - Handlelisten tar bare med maleklare planer. En miniatyr med en plan under arbeid står som «ikke startet» til den er maleklar eller under maling.
- **Bilde per steg** bruker `plan_step_asset`.
    - Et steg har høyst ett bilde, og det velges blant miniatyrens bilder. Du kan ikke laste opp et bilde rett i steget.
    - Agenten velger ikke bilder. Et steg den beholder, får bildet fra forrige versjon, som teknikken og oppskriften.
    - Et bilde som er slettet fra appen, faller bort når en ny versjon lagres. Lagringen stopper ikke.
- **Notat ved malepulten** lagres i `local_deviation`, som før. De gamle avvikene vises som notater med sin egen merkelapp («Endret instruks», «Ekstra steg»).
    - Et nytt notat er tekst («Notat») eller «Annen maling». «Endre instruks» og «Ekstra steg» kan ikke velges lenger.
    - «Annen maling» er beholdt fordi planen kan vise den nye malingen ved steget, og fordi den kan bakes rett inn i neste versjon.
    - Et notat som bakes inn, skrives på slutten av steget som «Notat: …» (før «Merknad: …»).
    - I koden heter det fortsatt «deviation».

**Koden** (R-5 steg 3–5). Dette endrer ikke hva du ser, bare hvor koden står.

- **Agenten som én modul:** `src/data/research-commands.ts`, som sjekker omfanget og godkjenner forslag, står fortsatt i `src/data/`, som agentens kommandolag. Malingsimporten er ikke et agentoppdrag, men en egen kjøring i `src/features/paints/importStore.ts`. `ProposalCard` og en felles gjennomgang av forslag er ikke laget.
- **Oppdragene i løkka:** Kriteriet «et nytt oppdrag krever endringer i høyst tre filer» gjelder agenten: oppdragsfila, lista i `missions/index.ts` og fokuset i `shared/agent.ts`. Knappen som starter oppdraget og stedet som bruker resultatet, regnes som funksjonen selv. Et spørsmål i panelet uten oppdrag er også et oppdrag (`missions/panel.ts`), så løkka har én vei.
- **Filene under 600 linjer:** `local-commands.ts` er delt i `paint-commands.ts` og `plan-commands.ts`, og agentens forslag i nettleseren i fire filer. `domain/types.ts` er over 600 linjer, men revisjonen unntar den.
- **Lagene:** `Message` og `LiveSteps` står i `src/agent/ui/`, ikke i `src/ui/`. Innlimte bilder, dra og slipp av bilder og det simulerte BGG-søket står i `src/app/`. Testfilene sjekkes ikke av lagtesten. Stilen for `.chip` står i `ui/components.css`, og søkefeltet heter `.search-box`.

**Skjemaversjonen** (R-6 steg 2)

- Serveren nekter også en eldre skjemaversjon, ikke bare en nyere. Den kommer bare fra en fane som kjører gammel kode, og den skal lastes inn på nytt.
- Svaret er 422. Appen prøver ikke igjen, men viser serverens melding og ber deg laste inn på nytt, som ved en konflikt.
- Skjemaversjon 7 (R-6 steg 3): feltene heter `technique_id` og `recipe_id`. Dataene dine går over til versjon 7 første gang appen lagrer noe etter oppdateringen, ikke når den bare åpnes.
- Data appen ikke kjenner, gir skjermen «Paintrest kjenner ikke disse dataene» med knappen «Last inn på nytt». Det gjelder også data i nettleseren når serveren ikke kjører.

**Tre små valg inne i eldre avsnitt**

- Et forslag om å forbedre en oppskrift vises i sin helhet, med en linje om hvordan oppskriften er nå, ikke felt for felt som for teknikker.
- Åpnes verkstedguiden fra Painting Mode, er den miniatyren valgt på forhånd når du registrerer en erfaring.
- En metallisk maling blir `metallic`, også når den er en air- eller dry-maling.
