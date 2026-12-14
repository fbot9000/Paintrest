# Brukerveiledning

Slik virker Paintrest i dag, ordnet etter de seks områdene: prosjekter, maleplan og Painting Mode, malinger, biblioteket, agenten og plattformen. Hva som er bygget og ikke, står i [STATUS.md](STATUS.md). Hvordan du starter appen, står i [README](../README.md).

Det du sletter, skjules, og kan gjenopprettes. Bare malinger kan slettes for godt, og først etter at de er skjult.

Agenten og alt som bruker AI, er skjult til du slår på «Vis agenten» under «⋯ → Innstillinger». Appen virker fullt ut uten.

## Prosjekter

### Prosjektlisten

«Prosjekter» er første fane i toppfeltet, ved siden av «Malinger» og «Bibliotek». Logoen tar deg alltid tilbake hit. «Mine spillprosjekter» viser ett kort per spill, med illustrasjon, navn, utvidelser og brikker for figurene.

- «Nytt prosjekt» lager et spill og et prosjekt med en gang, uten skjema. Spillet heter «Nytt spill» (med nummer hvis navnet er tatt). Du kommer rett til spillsiden.
- Kortet sier «Lokalt prosjekt» eller «Koblet til BGG».
- Har prosjektet ingen figurer, står det «Ingen miniatyrer ennå».
- Slettede prosjekter ligger bak «Vis slettede prosjekter (N)». «Gjenopprett» henter dem tilbake.

Et prosjekt åpner på spillsiden. Den bruker hele bredden, uten menyen til venstre. Lenkene nederst på siden går til «Om spillet» og «Alle miniatyrene som liste». På de andre sidene i prosjektet har menyen til venstre «Spillet», «Om spillet», «Miniatyrene som liste» og «Palett og prosess». «Fordel bilder» vises når agenten er på. «Palett og prosess» er ikke bygget ennå og er merket «snart».

### Spillsiden

Siden er en forlengelse av brettspillet: spillet øverst, kategoriene som innganger, og figurene på hyller ([beslutningen](beslutninger/2026-12-13-spillsiden-og-figursiden.md)).

- **Øverst** står boksen, navnet, utgiveren, hvor mange miniatyrer og kategorier spillet har, og brikkene for alle figurene. Bakgrunnen er bildet av spillet, uskarpt. Har spillet ikke noe bilde, trykker du på «+ Bilde av spillet».
- **Kategoriene** er knapper med et bilde, navnet, antallet og fargene i kategorien. Bildet er det første figurbildet i kategorien. Fargene er de første malingene i figurenes planer, høyst seks. Kategoriene står i alfabetisk rekkefølge. Figurer uten kategori står sist, under «Uten kategori».
- **«+ Ny kategori»:** skriv navnet og trykk «Lag». Hylla er tom, og skjemaet for å legge inn mange står åpent. Kategorien lagres når den første figuren er lagt på hylla. Navnet kan ikke være det samme som en kategori som finnes.
- **Når du åpner spillet,** er den første kategorien med bilder valgt, og den første figuren i den som har et bilde.
- **Den valgte figuren** står stort: bildet, navnet, «Enkeltfigur» eller «Gruppe · N figurer», hvor figuren står, brikkene og malingene i planen som store klatter. Uten plan står malingene i paletten. Uten noen av delene står det «Ingen farger ennå».
  - **Kategori:** velg en annen i lista for å flytte figuren. Siden følger figuren dit.
  - **Uten bilde** står en silhuett med «Hvordan skal … se ut?». Trykk for å velge et bilde, eller slipp et bilde der. «Bytt bilde» bytter et bilde som finnes.
  - Knappen følger planen: «Til malepulten» når planen er maleklar, «Fortsett planen» når den er under arbeid, og «Lag maleplan» uten plan. «Åpne figuren» og et trykk på bildet åpner verkstedet. «Rediger» åpner det samme skjemaet som i lista.
- **Hylla** viser figurene i kategorien med bilde, en håndfull farger, navnet og «× N» for en gruppe. Er det mange, går hylla over flere rader. Trykk på en figur for å velge den.
- **«Ny miniatyr»** på den tomme sokkelen åpner et skjema med navn og antall figurer. Flere enn én figur blir en malegruppe.
  - **«Legg inn mange på én gang»:** én per linje, og «× 6» (eller «x 6») bak en gruppe. «Legg N på hylla» legger dem i kategorien du står i.
- Gå tilbake fra verkstedet eller malepulten, så står du på samme figur.

### Om spillet

Prosjektet kan brukes med en gang. Alt på siden kan fylles ut senere.

- Trykk på ✎ ved et felt for å endre det. Endringen lagres når du går ut av feltet.
- **Navn:** kan ikke være tomt.
- **Utgitt:** skriv årstallet. Skriv noe som ikke er et tall, for å tømme feltet.
- **Utgiver:** flere utgivere skilles med komma. Skriv «—» for å fjerne.
- **Nettside:** «cmon.com/zombicide» får https://. Skriv «—» for å fjerne. ↗ åpner siden.
- **Illustrasjon:** «Last opp illustrasjon» (eller «Bytt illustrasjon» når det finnes en). «Fjern» tar den bort.
- **BoardGameGeek:** «Søk etter spillet» åpner «Knytt spillet til BoardGameGeek». Oppslaget er simulert og bruker eksempeldata, ikke ekte BGG.
  - Velg en oppføring og hvilke utvidelser som skal være med.
  - Uten «Erstatt navn, år og utgiver …» fylles bare tomme felt.
  - Er oppføringen allerede koblet til et annet spill, sier appen fra, og ingenting endres.
  - «Fortsett uten kobling» lukker uten å knytte noe.
  - Når spillet er koblet, kan du bruke «Bytt oppføring» eller «Fjern kobling». Lokale endringer beholdes.
- **Utvidelser:** «Ny utvidelse» legger til en og tar den med i prosjektet. Kryss av for hvilke som skal være med. Du kan gi en utvidelse nytt navn, eller «Slett» den. Slettede utvidelser hentes tilbake med «gjenopprett …» under listen.
- **«Til spillet»** går tilbake til spillsiden. **«Slett prosjekt»** skjuler prosjektet fra listen. Du henter det tilbake fra «Vis slettede prosjekter».

### Miniatyrene som liste

Siden viser ett kort per miniatyr i prosjektet. Her står også filtrene, kartleggingen med AI og gjennomgangen av bildeforslag.

- Øverst står brikkene for alle figurene, med forklaring (se «Brikkene» under).
- Hvert kort har bilde, navn, «Enkeltfigur» eller «Malegruppe · N figurer», og «Grunnspill» eller navnet på utvidelsen. Under står brikkene og hvor figuren er: «Ikke startet», «Maleklar», «Under maling» eller «Ferdig».
- Trykk på bildet eller navnet for å åpne verkstedet (se «Figursiden»).
- **Filtre:** «Alle», «Grunnspill», en knapp per utvidelse i prosjektet, og «Under maling».
- **«Legg til miniatyr»** åpner et skjema. Lar du navnet stå tomt, heter figuren «Ny miniatyr» (med nummer).
- **«Rediger»** åpner det samme skjemaet:
  - «Navn i prosjektet».
  - «Gruppering»: «Enkeltfigur» er én figur. «Malegruppe» er flere figurer som males etter samme plan. Da velger du «Fysiske figurer», minst 2. Antallet kan ikke settes lavere enn antallet figurer som allerede er ferdige.
  - «Hører til»: «Grunnspill» eller en utvidelse.
  - «Bilde»: «Velg bilde».
  - «Slett» skjuler miniatyren.
- Slettede miniatyrer står nederst som «gjenopprett …».

### Brikkene: hvor figurene står

Hver figur er en brikke, på forsiden, på spillsiden, i miniatyrlisten, på kortene og i Painting Mode. En malegruppe med tre figurer har tre brikker. Brikken viser hvor figuren står:

- **Tom:** ikke startet
- **Prikk:** maleklar
- **Halv:** under maling
- **Full:** ferdig

Det står ingen tall eller fremdriftsstolper. Tallene leses opp for skjermlesere.

Knappen på kortet følger planen: «Mal» åpner Painting Mode når planen er maleklar. «Fortsett planen» åpner planen på figursiden når den er under arbeid, og «Lag maleplan» når miniatyren ikke har noen plan.

### Om spillet: finn bilde og fakta med AI

«✦ Finn bilde og fakta med AI» på siden «Om spillet» slår opp spillet på nettet. Agenten finner:
- det offisielle navnet og hvilken utgave det gjelder
- utgivelsesåret og utgiveren
- den offisielle nettsiden (utgiverens side for spillet, ikke BoardGameGeek eller en butikk)
- bildeforslag til illustrasjonen: forsiden av esken eller hovedillustrasjonen

Fremdriften vises under illustrasjonen, med «Stopp». Kjøringen fortsetter om du går til en annen side.

**Ingenting endres før du trykker «Bruk valgte».** Forslagene vises slik:
- **Bildene** med type («Eske», «Illustrasjon» eller «Annet bilde»), hvor sikker agenten er, og en lenke til siden bildet står på. Velg ett, eller «Behold illustrasjonen».
- **Opplysningene** med det som står der nå, og hvor godt de er sjekket:
  - «Står i kilden»: Paintrest fant verdien i teksten på siden agenten åpnet, eller i søketreffet.
  - «Fra kilde, ikke kontrollert»: agenten leste eller fant siden, men verdien sto ikke i teksten Paintrest har.
  - «Ikke sjekket mot kilde»: ingen side bak, bare modellens egen kunnskap.
  - Nettsiden er «Åpnet av agenten» eller «Funnet i søk, ikke åpnet».
- Tomme felt er krysset av. Et felt som har en verdi, erstattes bare når du krysser av for det. Har spillet ingen illustrasjon, er det første bildet av esken valgt.
- «Paintrest sin kontroll» viser det serveren fjernet: bilder som ikke fantes på en åpnet side eller i et bildesøk, kilder agenten ikke hadde sett, og en nettside den verken åpnet eller fant.

Bildet hentes gjennom serveren (det lille bildet fra bildesøket hvis originalsiden stenger) og lagres som illustrasjon. Siden det kom fra, står under opplysningene («Illustrasjonen er fra …»). Laster du opp et eget bilde eller fjerner illustrasjonen, fjernes også kilden.

**Nettsiden** står også under utgiver, og kan skrives inn for hånd («cmon.com/zombicide» får https://). Skriv «—» for å fjerne den. Agentene får nettsiden i prosjektets kontekst. Sider kartleggingen har merket som offisielle, åpner oppslaget først.

## Maleplan og Painting Mode

### Figursiden

Trykk «Åpne figuren» eller på bildet på spillsiden, eller på bildet eller navnet på et kort i lista. Da åpnes figursiden. Den er én side i samme stil som spillsiden, uten faner ([beslutningen](beslutninger/2026-12-13-spillsiden-og-figursiden.md)). Ordet «verkstedet» brukes fortsatt om den noen steder.

- **Øverst** står spillet og kategorien som lenker tilbake til spillsiden, og «Forrige» og «Neste» mellom miniatyrene i prosjektet. Bakgrunnen er figurens bilde, uskarpt.
- **Bildene** står til venstre: ett stort og resten små under. Trykk på et lite bilde for å vise det stort, og på det store for å zoome. «+ Bilde» legger til ett eller flere bilder. Uten bilder står det «Hvordan skal … se ut?», der du velger et bilde eller slipper det. «⋯» under det store bildet bruker det på spillsiden (★), åpner kilden eller fjerner det. Når agenten er på, krysser du av på de små bildene for hvilke (høyst 4) agenten skal se på når den lager maleplan.
- **Figuren** står til høyre: kategorien og utvidelsen, navnet, «Enkeltfigur» eller «Gruppe · N figurer», brikkene og hvor mange som er malt.
  - **«Maleklar»** er en bryter. Den er av når miniatyren ikke har noen plan (se «Maleklar» under).
  - **«Til malepulten»** åpner Painting Mode. Uten plan står det «Lag maleplan», som går ned til planen.
  - **Malingene i planen** står som store klatter, i den rekkefølgen planen bruker dem. En maling du har skjult i samlingen, står også med når planen bruker den. Uten plan står malingene i paletten.
  - **«I bildene, men ikke i planen»** viser fargene i bildene av figuren som ingen av malingene i planen ligger nær. Appen leser fargene selv, uten AI: den ser bort fra bakgrunnen, finner de vanligste fargene og den nærmeste malingen du har, ut fra fargeprøven. Hver farge står som en knapp med fargen i bildet, malingen ved siden av og navnet på malingen. Har ingen av malingene dine en fargeprøve, foreslås den nærmeste av alle, merket «(har du ikke)».
    - **«+ del»** legger til en ny del i planen, oppkalt etter malingen, med ett steg som bruker den. Det blir en ny versjon av planen. Gi delen et bedre navn og fyll ut steget med «Rediger planen».
    - **Uten plan** heter boksen «Fargene i bildene», og **«+ palett»** legger malingen i paletten.
    - Dekker planen alle fargene, står det «Planen har malinger til fargene i bildene».
- **Planen** står under, med en del per kort. Kortet har bildet til delen (bildet fra det første steget som har et), navnet og stegene. Hvert steg viser malingene som klatter, hva hver maling brukes til, og teksten. En maling du ikke har, er markert. Trykk på en del, så viser det store bildet delens bilde, og bare malingene i delen lyser. Trykk igjen for å vise hele figuren.
- **Paletten** og **«Finn flere bilder»** står nederst på siden.
- De gamle adressene til fanene (…/bilder, …/maleplan og …/palett) går til sin del av siden.

Det du kunne gjøre på fanene, gjør du nå på figursiden:

  - **Finn flere bilder:**
    - Her limer du inn et bilde eller en lenke fra nettet, eller laster opp.
    - «Let etter bilder med AI» (når agenten er på) starter en bildejakt på flere språk.
    - Bilder fra sidene agenten leser, dukker opp underveis, og du kan velge med en gang.
    - Agentens forslag kommer med sikkerhet, norsk begrunnelse og originaltekst.
    - Du kan også velge en kilde i kildelisten nederst og hente bilder fra den uten AI.
    - Kryss av, velg ett bilde for spillsiden og trykk «Lagre». Det forrige blir liggende som et vanlig bilde av miniatyren.
  - **Maleplan:**
    - «Lag maleplan med AI» bruker bildene du har krysset av. Agenten foreslår arbeidsmåte, deler og steg med eksakte malinger, og en palett.
    - Et forslag og en redigering vises som tekst: sammendrag, en rad med fargene i paletten, en oversikt over delene (trykk for å hoppe) og stegene med malingene som små merker. Eierskap vises bare når noe mangler.
    - Et forslag har en statuslinje øverst med «Ta i bruk», «Rediger alt» og «Forkast». For en ny versjon står det hva som er endret, nye og endrede steg er markert, og du kan bytte til den gjeldende versjonen.
    - Du redigerer ett steg om gangen med «Rediger» (vises når du holder over steget), eller alt med «Rediger alt». Navn, flytting og sletting av deler ligger i «⋯»-menyen.
    - Paletten fra forslaget legges i paletten når du tar forslaget i bruk, og redigeres der.
    - Uten forslag vises den gjeldende planen som kort, med «Maleklar» eller «Under arbeid», versjonsnummer, antall deler og antall notater fra malepulten.
    - **«Rediger planen»** gjør den gjeldende planen om til et utkast du redigerer på samme måte som et forslag. «Lagre under arbeid» og «Lagre som maleklar» lagrer en ny versjon. Den forrige versjonen blir liggende uendret. «Avbryt» lagrer ingenting. Har planen fått en ny versjon mens du redigerte, kan du ikke lagre.
    - **«Skriv planen selv»** står ved siden av «Lag maleplan med AI» når miniatyren ikke har noen plan. Malingene velger du fra katalogen.
    - **Notater fra malepulten:** Har du skrevet notater i Painting Mode, ser du dem øverst før en ny versjon lagres, både når du redigerer selv og når du tar i bruk et forslag fra agenten. Kryss av for dem som skal bli en del av planen. Et byttet produkt byttes i steget, en endret instruks erstatter teksten, et ekstra steg legges til etter steget, og en merknad skrives på slutten av steget. Du ser det i utkastet og kan rette det. Fjerner du haken før du har endret noe annet, blir utkastet som før. Finner Paintrest ikke steget, står det, og du skriver det inn selv.
    - Notatene du ikke krysser av for, følger med til den nye versjonen. Avkrysninger («Delen er ferdig») og gruppetall følger med for delene som finnes i begge versjonene. En del du har gitt nytt navn i «Rediger planen», er fortsatt samme del.
    - Hører et notat til en del som ikke finnes i den nye versjonen, står det i Painting Mode under «Notater for hele planen».
    - Ferdigstillinger («Marker ferdig») og notatene som ble lagret med dem, endres aldri.
    - **Dra og slipp:** Når du redigerer planen, eller et forslag, har hver del og hvert steg et håndtak (⠿). Dra en del eller et steg til der den skal stå. Et steg kan også dras til en annen del. Over planen står malingene fra paletten (eller de planen bruker, hvis paletten er tom). Dra en maling til et steg for å legge den inn. Rollen tas fra paletten når den sier det, for eksempel «skygge». På iPad trykker du på malingen og så «+ Navn» på steget. Steg flyttes med pilene i «Rediger alt» eller med «Flytt opp» og «Flytt ned» når du redigerer steget. En del uten steg tas ikke med når du lagrer.
    - **Bilde per steg:** Når du redigerer et steg, står miniatyrens bilder under «Slik ser det ut». Trykk på ett for å vise hvordan steget ser ut når det er riktig, og trykk igjen for å fjerne det. Et steg har høyst ett bilde. Bildene er de du har lagt på miniatyren, så legg til bildet med «+ Bilde» først. Planen viser bildet ved steget, og i Painting Mode forstørres det når du trykker. Bildet følger steget til neste versjon. Fjerner du bildet fra miniatyren, står det fortsatt i steget. Er bildet slettet fra appen, faller det bort.
    - **Teknikk og oppskrift i et steg:** Når du redigerer et steg, kan du velge en teknikk og en oppskrift fra biblioteket. Steget viser dem med lenke til biblioteket. I Painting Mode lenker steget til verkstedguiden for teknikken og til oppskriften. ← i verkstedguiden tar deg tilbake til Painting Mode. Lager agenten en ny versjon, beholder steg den ikke skriver om, teknikken og oppskriften sin.
    - **«Planen virker ikke»** står i toppfeltet i Painting Mode. Skriv hva som er galt, og velg hvilken del det gjelder (den delen du har åpen, er valgt). Velg så «Malinger jeg har» eller «Beste valg». Agenten lager et forslag til en ny versjon av akkurat denne planen og bygger på bildene av miniatyren (illustrasjonen først, høyst fire).
    - Mens agenten jobber, og når forslaget venter, står det øverst i planen i Painting Mode, med en lenke til planen. Du maler videre etter den gjeldende versjonen. Forslaget ser du og tar i bruk i verkstedet, der du også velger hvilke notater som skal bakes inn. Painting Mode viser ikke selve forslaget.
  - **Paletten:** malingene miniatyren males med, gruppert per del. Du kan legge til malinger, endre rolle og del, og fjerne rader.
- **Høyre: agenten.** Den samme kolonnen som i prosjektet (se «Agentkolonnen» under). Bildejakten og maleplanen for miniatyren viser stegene sine der, med «Stopp», og resultatet når de er ferdige. Drar du et bildefunn fra kolonnen inn på figursiden, legges det på miniatyren.
- **Kildene for spillet** ligger nederst under «Finn flere bilder», både lagrede og funnet av agenten, med språk og norsk sammendrag i verktøytipset. Trykk på en kilde for å hente bilder fra den. Med «Viser figuren?» merker du kilder som viser miniatyren. De står da først, og agenten åpner dem først.
- **Forrige og neste** øverst flytter deg mellom miniatyrene i prosjektet. I en gjennomgang følger gjennomgangen med.
- **Agenten fortsetter mens du gjør noe annet.** Du kan gå til en annen figur eller tilbake til spillsiden. Miniatyrkortet viser «Agenten jobber …». Kjøringen lever i nettleserfanen, så laster du siden på nytt, stopper den.
- **På iPad** ligger agenten bak knappen «Agenten» nederst til høyre.

Alle sider agenten leser, lagres automatisk som kilder for spillet («Funnet av agenten»). Da slipper agenten å finne dem på nytt.

### Maleklar

En plan er *maleklar* når du er trygg på at du kan følge den uten nye vurderinger. Det er du som avgjør det, og det kreves ikke at alt er fylt ut ([prinsipp 5](PRINSIPPER.md)).

- En plan du lagrer, ligger **under arbeid** til du sier at den er maleklar. På figursiden står bryteren «Maleklar» ved figuren, og «Under arbeid» eller «Maleklar» ved versjonsnummeret i planen.
- **Bryteren «Maleklar»** gjør den gjeldende planen maleklar, eller setter den tilbake til under arbeid.
- Legger du til en del med «+ del» i en plan som er maleklar, blir den nye versjonen under arbeid, og figursiden sier hvorfor. Slå bryteren på igjen når du har sett over planen.
- Når du redigerer planen, velger du mellom «Lagre under arbeid» og «Lagre som maleklar».
- Et forslag fra agenten tar du i bruk med «Ta i bruk». Da ligger planen under arbeid til du merker den maleklar.
- Du kan male etter en plan som er under arbeid. Painting Mode sier da at valgene ikke er tatt ennå, med en lenke til planen.
- Handlelisten tar bare med malinger fra maleklare planer. Brikken viser prikk (maleklar) først når planen er maleklar.
- Planer som var godkjent før 6. desember 2026, er maleklare.

### Painting Mode

Painting Mode er skjermen ved malepulten. Valgene er tatt. Du følger planen, markerer fremdrift og skriver notater.

- **Åpne den:** «Mal» på miniatyrkortet åpner Painting Mode når planen er maleklar. Har planen ingen steg, står det «Planen er tom» med en lenke til Maleplan. Pila øverst til venstre tar deg tilbake til miniatyrene.
- **På iPad** er skjermen laget for liggende format: referansebildene til venstre (omtrent en tredjedel), planen til høyre. På smalere skjermer og stående iPad ligger referansene over planen. Trykk på et bilde for å forstørre det. Under bildet står navnet og en lenke til kilden.
- **Oversikten:** «Arbeidsmåte» øverst, så «Palett» med malingene i planen, og «Felles operasjoner» og «Deler» som fliser. Hver flis viser fargeprøver, antall steg, antall notater og «sist åpnet». Appen åpner delen du hadde åpen sist. Er planen under arbeid, sier Painting Mode fra (se «Maleklar»).
- **En del:** trykk på en flis. Stegene står i rekkefølge med instruksen, malingene, en eventuell blanding og et eventuelt bilde. «‹» og «›» går til forrige og neste del, og «← Alle deler» tilbake til oversikten.
- **Malingene i et steg** har fargeprøve, rolle (Base, Shade, Lag, Høylys, Wash, Glasur, Blanding, Annet), navn med produsent og serie, og om du har den: «Eier», «Eier ikke» eller «Ukjent». «Ubekreftet» betyr at produktet ikke er bekreftet. En maling du har byttet med «Annen maling», står med den nye først og den gamle overstreket.
- **Blanding:** står under stegets malinger, med antall deler av hver maling.
- **Bildet i steget** står til høyre for teksten. Trykk på det for å forstørre det.
- **Teknikk og oppskrift:** «Teknikk: …» med «Åpne verkstedguiden», og «Oppskrift: …» med lenke. ← i verkstedguiden tar deg tilbake hit. Er teknikken eller oppskriften skjult i biblioteket, står navnet uten lenke.
- **«Marker delen ferdig»** krysser av delen, og et nytt trykk angrer. Krysset setter miniatyren som under maling, men ikke som ferdig.
- **Malegruppe:** i stedet for krysset står en teller, «Figurer som har fått denne delen» av antall figurer.
- **«Merk påbegynt»** øverst setter miniatyren som under maling.
- **«Marker ferdig»** («Marker ferdige» for en malegruppe): velg hvor mange figurer som er ferdige nå. Planversjonen som ble brukt, lagres, og notatene lagres med og låses. Når alle er ferdige, står det «Ferdig ✓». Nederst i oversikten viser «Ferdigstilt» hver gang du markerte ferdig.
- **«Finn fram malingene»** viser alle malingene for hele planen eller delen du har åpen, med delene de brukes i, og hvilke du mangler (se «Handlelisten»). **«Planen virker ikke»** ber agenten om en ny versjon (se «Figursiden»).

### Notater ved malepulten

Ved malepulten (Painting Mode) er valgene tatt. Gjør du noe annerledes enn planen, skriver du et notat i stedet for å endre planen ([prinsipp 5](PRINSIPPER.md)).

- **«Notat»** under hvert steg åpner et notat til steget. Skriv hva du gjorde annerledes, og hva du lærte.
- Har steget malinger, kan du velge **«Annen maling»** i stedet: velg malingen du byttet ut, og den du brukte. Planen viser da den nye malingen ved steget, med den gamle overstreket.
- **«Notat for delen»** nederst skriver et notat til hele delen.
- Notatene står ved steget og på delens flis («2 notater»). «Fjern» sletter et notat.
- Notatene gjelder bare denne planen for denne miniatyren. Når neste versjon lages, velger du hvilke som skal bli en del av planen (se «Notater fra malepulten» under Maleplan). Agenten ser dem også når den lager en ny versjon.
- Når du markerer figuren ferdig, lagres notatene med ferdigstillingen og låses.
- Notater fra før 6. desember 2026 (byttet maling, endret instruks, ekstra steg og merknad) står som før, med sin egen merkelapp.

## Malinger

### Malingssamlingen

«Malinger» i toppfeltet viser alle malingene i katalogen og om du har dem («Har», «Har ikke», «Ukjent»). Agenten bruker listen når den lager maleplaner og oppskrifter.

- **Filtre:** eierskap, produsent og type. Typene er grunning, base, layer, shade / wash, contrast / speedpaint, teknisk / effekt, metallisk, ink, dry, air, medium / lakk og annet. Filteret for produsent og type vises når samlingen har mer enn én. Søket finner også typen («airbrush», «dry»).

- **Eksempelmalingene fra testdataene** (14 Citadel-malinger og «Grønn glasur fra hylla») vises med et eget varsel og knappen «Fjern eksempelmalingene». De skjules, og eierstatusen fjernes. Planer og oppskrifter som bruker dem, beholder dem. Legger du inn den samme malingen selv senere, tas den skjulte raden i bruk igjen, og planene peker da på din.
- **En og en:** «Legg til maling». Produsent, serie, navn, kode, type, finish, farge og om du har den. Produsent, serie og type blir stående til neste maling. «Fyll ut med AI» fyller inn tomme felt (også en omtrentlig farge), og feltene AI-en fylte inn er merket til du endrer dem. Finnes malingen fra før, sier skjemaet det, og du får ingen dobbel.
- **Produktbilde:** trykk på en maling. «Finn med AI» lar agenten lete etter bilder av flasken hos produsenten eller en butikk. Du ser bildene, hvor de kommer fra og hvor sikker agenten er, og velger ett med «Bruk bildet». Ingenting lagres før du velger. Du kan også laste opp et bilde selv, eller fjerne det. Bildet vises i samlingen, på handlelisten og ved malingsnavnet der malingen brukes (Painting Mode, oppskrifter og agentens forslag). Kilden lagres med lenke.
- **Oppskrifter og malekjeder:** trykk på en maling. Du ser hvilke oppskrifter i biblioteket den er med i, og hvilken rolle den har der. «Lag malekjede med AI» ber agenten om en fargerekke med shade, base, layer og høylys rundt malingen. Velg først «Bare det jeg har» eller «Beste valg». Du kommer til researchen i biblioteket, der utkastet vises. Det blir en oppskrift først når du trykker «Lagre i biblioteket».
- **Rediger, skjul og slett:** trykk på en maling. Eierstatus endres rett i listen. Skjulte malinger kan gjenopprettes eller slettes for godt. Før en sletting viser appen hvilke planer, oppskrifter og paletter som mister malingen (stegene blir stående), og serveren tar en sikkerhetskopi av datamappen først.
- **Import av en liste:** «Importer en liste». Lim inn tekst eller last opp en fil (tekst, CSV/TSV, Excel .xlsx, JSON eller HTML). Fra PDF eller e-post: kopier teksten og lim den inn.
  1. AI-en leser listen i deler på opptil 40 linjer, to om gangen, og foreslår hver maling med produsent, serie, navn, kode, type, finish og omtrentlig farge. Du kan stoppe og fortsette.
  2. Felt AI-en har fylt inn selv, og som ikke står i teksten din, er merket. Serveren merker dem også når modellen glemmer det. Hver rad viser linjen den kom fra.
  3. Linjer som verken ble en maling eller ble hoppet over med en grunn, vises som «ikke brukt», og du kan be AI-en lese dem på nytt. Ingenting forsvinner uten at du ser det.
  4. AI-en stiller spørsmål når noe er uklart. Svar med knappene eller med eget svar, eller gi en beskjed («alle Vallejo er Game Color»). AI-en endrer listen, og radene den endret, er markert.
  5. Rett, kryss av og fjern rader selv. Listen viser hva lagringen vil gjøre med hver rad: ny, finnes fra før (tomme felt fylles inn), tas i bruk igjen (skjult) eller dobbel.
  6. «Legg inn i samlingen» lagrer alt i én transaksjon. Rader uten produsent eller med tvil lagres som ubekreftet.
- **Uten AI:** «Les uten AI» tar ett navn per linje, eller et regneark med kolonnenavn (Produsent, Serie, Navn, Kode, Type, Har). Du kan be AI-en om hjelp med resten etterpå.
- Utkastet av importen ligger i nettleseren (localStorage) til du lagrer eller forkaster det. Det tåler at du laster siden på nytt, men følger ikke med til en annen maskin.

### Handlelisten

«Handleliste» øverst i malingssamlingen. Listen har én rad per maling, sortert etter prioritet: nødvendig, anbefalt og ønskeliste.

- **Fra planene:** Malinger du ikke har, eller ikke vet om du har, og som den maleklare planen til en miniatyr bruker, står på listen som «nødvendig». Raden sier hvilke miniatyrer som trenger den. Ferdigmalte miniatyrer teller ikke. Når du har malingen, eller ingen plan bruker den lenger, forsvinner den fra listen.
- **Legg til selv:** «Legg til maling». Velg en maling fra samlingen, prioritet og eventuelt et prosjekt. Finnes den ikke i samlingen, legg den inn der først, gjerne som «Har ikke».
- **Prioritet:** endres på raden, også for malinger fra planene.
- **Filter per prosjekt:** vises når listen har malinger fra et prosjekt.
- **Fra Painting Mode:** «Finn fram malingene» viser hvilke malinger du mangler som står på handlelisten. «Legg … på handlelisten» setter resten på listen som «nødvendig» for prosjektet, for eksempel en annen maling fra et notat eller til en ferdigmalt miniatyr. «Åpne handlelisten» tar deg dit.
- **«Kjøpt»** setter malingen som din, og tar den av listen. **«Fjern»** finnes bare for malinger du har lagt til selv og som ingen plan trenger.

## Biblioteket

### Teknikker og oppskrifter

«Bibliotek» i toppfeltet er felles for alle spillene. Det har to lister: «Teknikker» og «Oppskrifter».

- **Listene:** hvert kort viser navn, merkelapper og en kort tekst. Søket ser på navn, tekst og steg, og i oppskriftene også på malingene. Filtrene er «Alle» og merkelappene, og i tillegg «Prøvd» for teknikker og «Med fremgangsmåte» for oppskrifter. «Ny teknikk» og «Ny oppskrift» lager en ny, som du fyller ut med en gang. Slettede står nederst som «gjenopprett …».
- **Teknikken som artikkel:** ønsket resultat, bruksområde, «Dette trenger du», «Slik gjør du», varianter og forbehold. Under står «Erfaringer» og oppskriftene som bruker teknikken. Er noe uavklart, står det øverst. «Rediger» åpner redigeringen.
- **Redigere:** hvert felt lagres når du går ut av det. Du kan endre alt, og flytte eller fjerne steg. «Ferdig» tar deg tilbake til artikkelen. «Slett teknikken» skjuler den, og du kan hente den tilbake.
- **«Godkjent» er et merke, ikke en lås.** «Godkjenn til utprøving» merker teknikken «Godkjent til test», og «Sett tilbake til utkast» fjerner merket. Oppskrifter har «Godkjenn». Du kan endre begge like fritt etterpå.
- **Merkene på en teknikk:** status, erfaring og belegg («Dokumentert», «AI-syntese» eller «Kilder uavklart»).
- **Verkstedguiden:** «Åpne verkstedguiden» gir en kort guide for iPad med materialer, forbehold og steg. Trykk på et steg for å krysse det av. Avkryssingen lagres ikke. Pila tar deg tilbake til teknikken, eller til Painting Mode hvis du kom derfra.
- **Erfaring:** «Registrer erfaring» i artikkelen, eller «Dette fungerte ✓» og «Må justeres» i verkstedguiden. Velg «Fungerte» eller «Trenger justering». Merknad og miniatyr er valgfritt. «Fjern» sletter en erfaring. Merket regnes ut fra erfaringene: «Ikke prøvd» (ingen), «Prøvd» (ingen som fungerte) eller «Fungerte» (minst én).
- **Oppskrifter** er en fargerekke: malinger i rekkefølge, hver med rolle og merknad, og om du har den. Du legger til malinger ved å søke i samlingen, eller legger til en ny som ubekreftet. Oppskriften kan også ha steg med instruks, hvilke malinger fra rekken som brukes, og en teknikk. Uten steg er den en ren fargerekke. Den har også «Effekt» og et fritt «Notat».

### Research til biblioteket

«Bibliotek → Research» (eller «Research ny teknikk» og «Research ny oppskrift»). Beskriv hva du vil lære, og legg eventuelt ved en lenke. Agenten bruker samme nøkkel og nettsøk som i prosjektene.

- Agenten leser biblioteket og malingskatalogen, ikke prosjektene. Den søker, åpner sider og lager et utkast.
- «Fra bilde»: legg ved 1–4 bilder (for eksempel en malt figur du liker), og få forslag til oppskrifter og teknikker. Velg «Bare det jeg har» for å bruke malinger du har.
- For oppskrifter velger du malinger: «Begge» (to utkast: med malinger du har, og beste valg), «Bare det jeg har» eller «Beste valg». Agenten velger aldri ut fra hva du eier uten at du har bedt om det.
- Utkastet viser hver kilde, om agenten faktisk leste den, og hva den bidro med. En lenke du la ved, men som ikke kunne leses, vises med grunnen.
- Er kildene uenige, vises fremgangsmåtene side om side. Du velger hvilken som er utgangspunktet.
- Hvert steg er merket «Vist i kilde» eller «Forslag fra agenten».
- En erfaring kan knyttes til en miniatyr («Miniatyr (valgfritt)»). Åpner du verkstedguiden fra Painting Mode, er miniatyren du maler, valgt på forhånd. Teknikken viser hvilken miniatyr erfaringen gjelder, med lenke dit.
- «Lagre og foreslå forbedring» (etter en erfaring) og «Forbedre med agenten» (på en teknikk) gir et forslag til endring. Du ser hva som endres, med «Nå» og «Forslag», før du tar det i bruk. Har du endret teknikken i mellomtiden, må agenten lage et nytt forslag.
- «Forbedre med agenten» på en oppskrift gjør det samme for oppskriften. Forslaget viser hele den nye fargerekken og stegene, med en linje om hvordan oppskriften er nå. «Ta i bruk endringene» skriver det inn i oppskriften; status, bilder og kilder blir værende.
- Ingenting lagres i biblioteket før du trykker «Lagre i biblioteket». Da lagres det som utkast, og du kan endre alt etterpå. Malinger som ikke finnes i katalogen, kobler du til et produkt eller legger til som ubekreftet.

## Agenten

Hva agenten kan gjøre uten å spørre deg, står i [produktspesifikasjonen](PRODUKTSPESIFIKASJON.md#hva-agenten-kan-gjøre-uten-å-spørre).

### Agentkolonnen

**Agenten er av som standard** mens kjernen gjøres ferdig. Under «⋯ → Innstillinger» slår «Vis agenten» på agentkolonnen, alle AI-knappene og «Fordel bilder». Når den er av, er alt dette skjult, men ingenting er slettet. Valget gjelder enheten du står på.

Kolonnen til høyre i hvert prosjekt (spillsiden, «Om spillet», miniatyrlisten, «Fordel bilder») og i verkstedet. Den er den samme overalt, og har tre deler, alltid i samme rekkefølge:

- **Jobber nå:** kartleggingen av spillet, og bildejakter og maleplaner for miniatyrene i prosjektet. Det som hører til siden du står på, viser stegene sine. Resten står på én linje med lenke og «Stopp». En ferdig kjøring står med oppsummeringen til du trykker «Lukk».
- **Venter på deg**, for hele prosjektet, med én handling hver:
  - **Bilder funnet:** de første bildene står som små bilder. Dra et bilde til et miniatyrkort eller inn i verkstedet for å legge det på miniatyren, eller trykk «Fordel bilder» for tavlen. Du kan angre rett etterpå.
  - **Miniatyrer å gå gjennom:** «Gå gjennom» åpner verkstedet i gjennomgang. Antallet som venter på «Riktig figur», står på samme linje.
  - **Miniatyrer som mangler i listen** (fra kartleggingen): «Legg til alle», eller «Vis hvilke» for å legge til én og én eller ta ut en med ×.
  - **Maleplaner som venter:** «Se forslaget» åpner planen på figursiden.
- **Samtale:** samtalen med agenten. Den bruker nøkkelen og standardmodellen fra innstillingene.

Med × skjules kolonnen til en smal stripe. Stripen viser om agenten jobber, og hvor mange ting som venter.

- Panelet er kompakt. Modell og nettsøk står på én linje, og arbeidskonteksten er brettet sammen. Paintrest sine egne meldinger (lagrede kilder, avviste forslag) viser første linje, og resten får du med ett trykk. Usikkerhet på et forslag ligger bak «Usikkerhet (N)».

Hva agenten kan gjøre uten å spørre deg, står i [produktspesifikasjonen](PRODUKTSPESIFIKASJON.md#hva-agenten-kan-gjøre-uten-å-spørre). Slik ser det ut i samtalen:

- Agenten leser prosjektet, miniatyrene, maleplanene og malingene dine.
- **Det agenten endrer direkte** (miniatyrer, og maleplaner med malinger fra katalogen), står som «Agenten endret: …» med **Angre**, som fører hele runden tilbake. Har du endret det samme etterpå, sier angre fra i stedet for å overskrive.
- **Det som venter på deg** står som forslag. Hvert forslag godkjennes for seg, og «Godkjenn alle» godkjenner dem som ikke trenger valg. Maling som ikke finnes i katalogen, må du koble til et produkt eller opprette som ubekreftet. Er planen endret siden forslaget ble laget, stopper godkjenningen.
- Forslag om noe utenfor prosjektet avvises før de lagres, og panelet sier hvorfor.

### Research på nettet

Agenten bruker først **nettsøket som er bygget inn i UiB sitt API** (OpenAIs `web_search`-verktøy i Responses API). Det står på som standard under «⋯ → Innstillinger» (med «Vis agenten» på), og «Test nettsøk via UiB» viser om det virker for modellen din. Avviser UiB verktøyet, går agenten automatisk over til **Tavily** eller **Brave Search** hvis du har lagt inn en nøkkel, ellers svarer den uten nettsøk. Sidene og bildene leses uansett av Paintrest-serveren, uten nøkkel. Da kan agenten:

- søke på nettet og lese sider (serveren henter dem og trekker ut tekst og bilder)
- foreslå **miniatyrer med kilder** (`catalog_subject` med `sources`)
- foreslå **referansebilder** (`reference_selection`) som du krysser av for. Bildene lagres som kilder med lenke tilbake til siden, og vises i Painting Mode med «Åpne kilden ↗».

Panelet viser hvert søk og hver side mens agenten jobber, og du kan stoppe den. Under svaret kan du se hvordan agenten fant det. Serveren fjerner bilder og kilder agenten ikke faktisk har åpnet, og sier fra i panelet.

### Bildejakt i tre faser

«Let etter bilder med AI» i verkstedet går i tre faser. Paintrest styrer overgangen, og fasen vises mens agenten jobber. Det agenten finner i fase 1, bruker den i fase 2 og 3.

1. **Identifiser figuren (høyst 10 steg).** Navnet i Paintrest er ditt eget og kan være kort, uoffisielt eller på norsk. Agenten finner derfor først:
   - hvilken utgave, utvidelse eller hvilket Kickstarter-tillegg figuren hører til
   - figurens offisielle navn og andre navn: på kortet, i kampanjen, på skulpturen og i oversettelser
   - en beskrivelse av rolle og utseende: positur, våpen, klær og base
   - opptil tre offisielle bilder: helst konseptkunst, gjerne også et bilde av selve miniaturen
   
   Agenten leter i denne rekkefølgen: sider du har merket, utgiveren, Kickstarter eller Gamefound, BoardGameGeek og wikier. Den noterer også maleren kampanjen oppgir. Serveren sjekker at bildene finnes på en side agenten har åpnet eller i et bildesøk, og at kildene er søkt fram eller åpnet.
2. **Malt av andre.** Agenten søker med det offisielle navnet og de andre navnene, ikke bare med ditt. Den leter på flere språk, i blogger, forum, Reddit og BGG, og hos maleren fra kampanjen. Når den bruker «look», viser Paintrest et offisielt bilde av selve miniaturen først som referanse, ellers konseptkunsten. Kandidatene sammenlignes med form og positur, ikke farger. Har miniatyren en illustrasjon, brukes den som referanse i stedet. Agenten går videre med `next_phase`, eller automatisk når det er 8 steg igjen.
3. **Maleguider (de siste 8 stegene).** Agenten finner skrevne guider og malerapporter, og YouTube-videoer, for figuren, fraksjonen eller spillet. Den åpner de beste og noterer malingene de bruker. Guider må være åpnet eller funnet i et søk. Videoer må bekreftes av YouTube (oEmbed) eller søket. Agenten kan ikke se videoene.

Svarer agenten med et ferdig forslag allerede i fase 2, tar Paintrest vare på det og sender agenten videre til maleguidene. De to svarene slås sammen.

**Figuren lagres og brukes videre.** Identifiseringen lagres på miniatyren som et forslag, og panelet sier fra. Under «Finn flere bilder» står den øverst under «Figuren», med navn, andre navn, beskrivelse, offisielle bilder og kilder.
- **«Riktig figur»** bekrefter den. Neste bildejakt hopper da over fase 1 og bruker figuren direkte. Maleplanen og agentpanelet får også navnet og beskrivelsen.
- **«Feil figur»** fjerner den. Agenten får beskjed om å ikke velge den igjen, verken navnet eller bildene.
- Er figuren ikke bekreftet, får neste jakt den med som et forslag å kontrollere.

**«Viser figuren»: hjelp agenten.** Viser en kilde riktig miniatyr, trykker du «Viser figuren?» på den. Det går i kildelisten nederst under «Finn flere bilder», på sidene agenten leser, og på en side du åpner. Kilden lagres, og agenten åpner merkede sider først. Merker du en side mens agenten jobber, får agenten beskjed før neste steg, og panelet viser «Agenten fikk beskjed …». Fjerner du merket, får agenten også vite det.

«Finn flere bilder» viser figuren øverst. Deretter kommer forslagene, delt i «Offisielle og konsept» og «Malt av andre», så videoene og maleguidene. «Lagre» på en video eller guide lagrer en lenke på miniatyren, uten å laste ned noe. Lagrede guider leser agenten først når den lager maleplan.

**Lim inn fra Google Bilder.** Feltet øverst under «Finn flere bilder» tar imot det du kopierer fra Google Bilder eller andre steder. Du kan også lime inn hvor som helst på figursiden, utenfor skrivefelt.
- **Kopiert bilde** («Kopier bilde» i nettleseren): lagres med en gang. Det virker også for bilder fra Instagram og Facebook, der Paintrest ikke kan hente bildet selv.
- **Lenke fra Google Bilder** (lenken til et treff, `google.com/imgres?…`): Paintrest leser ut bildet og siden det står på. Bildet legges under «Limt inn», allerede valgt. Trykk «Lagre».
- **Bildelenke** («Kopier bildeadresse»): som over, uten side.
- **Lenke til en side:** åpner sidens bilder, slik som en kilde.
- **Agenten bygger på det du har funnet.** Bildene du har lagret eller limt inn, sendes med når du trykker «Let etter flere». Agenten ser på dem for å vite hvordan figuren ser ut, bruker sidene og titlene som spor for å finne flere, og foreslår dem ikke på nytt.

**Bildesøk.** Med en nøkkel for Brave Search (eller Tavily) under «⋯ → Innstillinger» får agenten et bildesøk, slik du bruker Google Bilder. Det virker også når UiB-søket brukes til vanlig nettsøk.
- Agenten søker bredt og kort («dune imperium painted minis»), ser på bildene i bunker og foreslår dem som viser figuren, uten å åpne sidene. Mange av de beste kildene (Reddit, BoardGameGeek, Etsy, Instagram) stenger Paintrest ute, men bildene deres finnes i bildesøket.
- Brave gir et lite bilde fra sin egen server ved siden av originalen. Stenger originalsiden, vises og lagres det lille bildet.
- Søk med anførselstegn som gir null treff, prøves på nytt uten.
- Brave anbefales: det har et eget bildesøk. Tavily gir bare bildene fra sidene det fant med et vanlig søk.

Når agenten leser en side, tas bare bildene i selve innholdet med (artikkel eller hovedinnhold). På videosider som bilibili tas bare videoens eget bilde med, ikke anbefalte videoer.

Sider som bygges med skript (typisk kampanjesider), har ofte bildene i sidedata i stedet for i HTML. Har en side færre enn fire synlige bilder, leser Paintrest også bildeadresser fra kildekoden.

### Kartlegg spillet

«✦ Kartlegg spillet med AI» på miniatyrlisten gjør jobben én gang for hele spillet, i stedet for at hver bildejakt finner de samme kildene på nytt. Kartleggingen har sin egen oppgave og forstyrrer ikke panelet eller verkstedet. Fremdriften vises under «Jobber nå» i agentkolonnen, med «Stopp».

1. **Kilder for spillet (høyst 18 steg).** Agenten finner:
   - de offisielle sidene: utgiveren, kampanjen med oppdateringer og tillegg, BoardGameGeek med regelbok og komponentliste, og wikier
   - gallerier og tråder med mange malte figurer, på flere språk
   - maleguider for spillet
   
   Den kan identifisere miniatyrer allerede her.
2. **Hvem er hvem (resten av de 50 stegene).** Agenten identifiserer hver miniatyr (`identify` med `subject`). Den finner også ut hvilke bilder som viser hvilken miniatyr. Når den bruker «look» med `compare_with`, viser Paintrest de offisielle bildene av opptil fire miniatyrer først, merket R1, R2 …, og agenten svarer hvilken kandidat som er hvilken.

**Dette lagres for spillet:**
- **Hvem hver miniatyr er:** som forslag på miniatyren, akkurat som etter en bildejakt. Kortet på listen viser navnet med «?» til du har bekreftet det.
- **Bildeforslag til hver miniatyr:** under «Finn flere bilder» på figursiden. Kortet viser «N bildeforslag».
- **Kildene for spillet:** med rolle (Offisiell, Malt, Guide) og hvilke miniatyrer hver side viser. Kildelisten i verkstedet viser dette som «Trolig figuren». Ett trykk gjør det til ditt eget merke, og × sier at siden ikke viser figuren. Ingen av delene foreslås på nytt.

**Miniatyrer som mangler.** Kartleggingen sammenligner listen med komponentlisten, regelboka og kampanjen.
- Figurer fra grunnspillet og utvidelsene i prosjektet som mangler, står under «Venter på deg» i agentkolonnen. «Vis hvilke» viser navn, enkeltfigur eller malegruppe med antall og utvidelse. Beskrivelsen og det kartleggingen er usikker på, står i verktøytipset.
- Ingenting legges til før du trykker «Legg til alle» eller «Legg til» på én. × tar ut forslaget.
- En figur du legger til, får med seg identifiseringen (som forslag du bekrefter) og sidene som trolig viser den («Trolig figuren»).
- Figurer fra utvidelser som ikke er i prosjektet, nevnes bare i meldingen.
- Et forslag med samme navn eller offisielle navn som en miniatyr i prosjektet, eller som et forslag som allerede venter, avvises, og panelet sier hvorfor. Det gjelder også forslag fra agentpanelet.

**Gjennomgang.** Mens kartleggingen pågår, viser kortene «Identifisert» etter hvert som agenten finner ut hvem miniatyrene er. Etterpå viser kort uten eget bilde det beste forslaget, merket «Forslag». «Gå gjennom» under «Venter på deg» i agentkolonnen åpner verkstedet i gjennomgang:
- Én miniatyr om gangen, i listens rekkefølge. En linje øverst viser hvor langt du er kommet og hva som venter: bildeforslag, en figur å bekrefte, og sider merket «Trolig figuren».
- Bildene agenten er sikker på (offisielle bilder og forslag med høy sikkerhet), er forhåndsvalgt. Mangler miniatyren illustrasjon, foreslås det første av dem som illustrasjon. Fjern det som ikke stemmer.
- «Lagre og neste» lagrer og går videre. «Hopp over» går videre uten å lagre. «Avslutt» går ut av gjennomgangen.
- Miniatyrer med bildeforslag eller en figur som skal bekreftes, er med. Sider merket «Trolig figuren» vises, men holder ikke en miniatyr i gjennomgangen alene.

**Senere kjøringer bygger på kartleggingen:**
- Bildejakten for en miniatyr åpner sidene merket «Trolig figuren» tidlig.
- Maleplanen får maleguidene for spillet.
- Alle agenter ser i `known_sources` hvilken rolle hver side har, og hvilke miniatyrer den viser.
- Kjører du kartleggingen på nytt, åpner agenten sidene den kjenner, i stedet for å søke dem fram igjen.

### Fordel bildene

«Fordel bilder» i prosjektmenyen (og knappen på miniatyrlisten etter en kartlegging) samler alle bildene agenten har funnet for spillet på ett sted. Det gjelder funn fra kartleggingen, bildejakter og agentpanelet.
- **Til venstre «Funn»:** hvert bilde én gang, med agentens gjetning og hvor sikker den er. Bildene agenten tror på, står først. «Usikre» og «Brukt» er brettet sammen. ⤢ viser bildet stort med begrunnelsen og kilden.
- **Til høyre «Miniatyrene»:** antall bilder per miniatyr, og ✓ og ✗ for en identifisering som venter. Miniatyrene agenten tror bildet hører til, er stiplet.
- **Slik legger du på bilder:**
  - Dra et bilde (eller flere valgte) til en miniatyr.
  - Trykk «→ navn» for å legge bildet der agenten tror det hører hjemme.
  - Trykk på bilder, og velg miniatyr i linjen nederst. Det virker også på iPad.
- **Illustrasjon:** Mangler miniatyren illustrasjon, blir første bilde illustrasjon.
- **Forkast og angre:** × forkaster et bilde. Alt kan angres fra meldingen nederst til venstre.
- **Gruppebilder:** Et bilde som er lagt på én miniatyr, flyttes til «Brukt». Derfra kan det dras til flere, og «→ navn» tilbyr de andre miniaturene agenten gjettet.
- **Forslagene følger med:** Bildeforslagene lukkes ikke når du legger på ett bilde. Et forslag lukkes av seg selv når alle bildene i det er brukt eller forkastet, og det har verken videoer eller maleguider. Det samme gjelder når du lagrer under «Finn flere bilder» på figursiden.

## Plattform

### Toppfeltet og innstillingene

- **Toppfeltet** har «Prosjekter», «Malinger» og «Bibliotek». Når agenten jobber, står det der («Agenten arbeider»), og et trykk tar deg til kjøringen.
- **«Lagret»** står øverst til høyre. Uten serveren står det «Lagret i nettleseren» eller «Lagres ikke». Stien til datamappen og når det sist ble lagret, står i verktøytipset. Feiler en lagring, står det der, og appen prøver igjen. Er dataene endret fra en annen fane, eller kjører fanen en eldre versjon av Paintrest, ber appen deg laste inn på nytt.
- **«Paintrest kjenner ikke disse dataene»** vises i stedet for appen hvis dataene er lagret av en nyere Paintrest. Ingenting endres. Hent den nyeste koden, start serveren på nytt og last inn siden.
- **«⋯ → Innstillinger»** har:
  - «Vis agenten», som slår agentlaget av og på på denne enheten (se «Agentkolonnen»)
  - AI-nøkkelen, modellen og nettsøket, når agenten er på
  - «Data»: hvor dataene ligger, revisjonen, størrelsen og sikkerhetskopiene, med «Ta sikkerhetskopi nå» og hvordan du gjenoppretter
- **«⋯ → Tilbakestill eksempeldata»** erstatter alt med eksempelprosjektet, men beholder malingssamlingen og handlelisten. Du må skrive «tilbakestill» for å bekrefte, og serveren tar en sikkerhetskopi først.

Hvordan lagringen og nøklene virker, står i [ARKITEKTUR](ARKITEKTUR.md#lagring-datamappen-ved-siden-av-prosjektet).
