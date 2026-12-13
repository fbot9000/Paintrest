# Spillsiden og figursiden får et nytt utseende: spillet som helhet, og en inngang per miniatyr

- **Dato:** 13. desember 2026
- **Status:** gjelder
- **Skissene:** [lerretet med alle forsøkene](https://claude.ai/artifact/28rMiYMxFWy7TwuZLV11dR), siden «Forsøk 4», skissene 4b og 4c. Lerretet er bare synlig for brukeren.

## Bakgrunn

Brukeren syntes grensesnittet var «ekstremt uinspirerende» og ba om en visuelt spennende side for et spill, der du får lyst til å legge inn bilder og planlegge malingen. AI kommer senere. Først trengs noe noen faktisk ønsker å bruke.

Fem runder med skisser ble prøvd 13. desember. Brukeren avviste:

- **Rekvisitter:** polaroider, teip, voksegl og spillbrikker. De var «påtatt» og skalerer ikke.
- **Bilderutenett med fargestriper,** lyse og mørke. De var «kjedelige bildedashboard».

Brukeren beskrev selv hva siden skal være:

> Jeg ser for meg et stort oversiktsbilde over spillet. Boksen, og alle miniatyrene. Dette er noe som typisk finnes på spillets hjemmeside, BGG, eller Kickstarter/Gamefound. Under får hver miniatyr et bilde + navn. Det er lett å opprette flere, og se en enkel fargepalett til hver miniatyr. Siden føles som en forlengelse av brettspillet, og gir klare inngangsporter til de enkelte miniatyrene.

Skisse 4b fikk svaret «Nå begynner vi å nærme oss noe», og figursiden (4c) ble godtatt med «Ja, videre».

## Beslutning

**Følelsen.** Siden er en forlengelse av brettspillet. Den gir en helhetsfølelse for spillet og jobben med å male det, og den er gøy å pusle med når du planlegger. Bildene av spillet og figurene bærer siden. Ingen rekvisitter, og ingen dashbord.

**Spillsiden (skisse 4b):**

- **Øverst står spillet:** boksen, tittelen og et stort bilde av spillet.
- **Kategoriene er inngangene.** Hver kategori har et lite bilde, navnet, antallet og fargene i kategorien. Er det mange kategorier, brytes de over flere rader.
- **Figurene står på hyller,** med bilde, navn og en håndfull farger under. Har en kategori mange figurer, brytes hyllene over flere rader, så du ser alle.
- **Den valgte figuren står stort.** Ved siden av står navnet, tilstanden, fargene som store klatter og veien videre til planen.
- **En figur uten bilde** vises som en silhuett med «Hvordan skal … se ut?».
- **Det er lett å legge til:**
  - én miniatyr fra en tom sokkel på hylla
  - mange på én gang som en liste, én per linje, med «× 6» for en gruppe
  - en ny kategori
- **En figur flyttes** til en annen kategori fra en liste.

**Figursiden (skisse 4c), i samme stil:**

- **Bildene:** alle bildene av figuren, med ett stort og resten små. Du bytter ved å klikke, og legger til flere.
- **Figuren:** navnet, antallet, brikkene for hvor mye som er malt, «Maleklar» og «Til malepulten».
- **Malingene i planen** står som store klatter.
- **«I bildene, men ikke i planen»:** farger og deler bildene viser, men som planen mangler. De kan bli nye deler.
- **Planen:** hver del er et kort med et bilde for delen, navnet og stegene. Et steg viser malingene som klatter, hva malingen brukes til og teksten. Klikker du på en del, viser det store bildet den delen, og bare delens malinger lyser.
- **Godkjenning:** legges det til en del i en plan som er maleklar, tas merket av, og siden sier hvorfor (prinsipp 9).

## Følger

- **R-9 bygger dette** i appen ([OPPGAVER](../OPPGAVER.md)). Dataene, planversjonene og logikken beholdes. Det er utseendet og oppbyggingen som byttes.
- **Tidligere vurderinger:**
  - R-2 sa «bevar» om forsiden, miniatyrgalleriet og verkstedet. For spillsiden og figursiden gjelder denne beslutningen fra nå av, også om utseendet.
  - Innholdet R-2 og R-7 bestemte, gjelder fortsatt: maleklar, bilde per steg, brikker i stedet for tellere, og at maleklar og malt holdes atskilt.
- **Kategoriene finnes allerede i dataene** (`category_label` på `miniature_subject`). Avalon har åtte: Druidene, Fomorians, Knights of the Round, Undead, Fey, Mythical Beasts, Bosetninger, og Terreng og objekter.
- **Fanene i verkstedet** (Bilder, Maleplan, Palett) blir én figurside.
- **Fargene fra bildene** skal kunne foreslås uten AI, ved å lese fargene i bildet og finne nærmeste maling du har. Du velger malingene selv (prinsipp 3 og 9).
- **Åpent:** D15–D17 i [planen for rehabiliteringen](../rehabilitering/PLAN.md), om kategoriene, oversiktsbildet og malepulten.
