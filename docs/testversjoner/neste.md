# Til neste testversjon: valg agentene tok selv

Agentene tar små valg selv, ut fra beslutningene og [enkle prosesser med nok kontroll](../beslutninger/2026-11-24-enkle-prosesser-nok-kontroll.md). Hvert valg føres her, med én linje og en lenke til der det står mer ([beslutningen](../beslutninger/2026-12-09-kildedokumentene-arkiveres-og-avvik-avvikles.md)).

Når neste testversjon lages, blir lista delen «Valg agentene tok selv». Du godtar eller endrer valgene samlet, og så tømmes lista.

## Valgene

Valgene til og med 10. desember 2026 står i [testversjon 2](2-2026-12-10.md#valg-agentene-tok-selv).

R-9 steg 1, spillsiden ([beslutningen](../beslutninger/2026-12-13-spillsiden-og-figursiden.md)):

- Et prosjekt åpner på spillsiden, i hele bredden og uten menyen til venstre. Den gamle spillsiden heter nå «Om spillet». Galleriet heter «Miniatyrene som liste» og beholder filtrene, kartleggingen med AI og gjennomgangen til de har fått plass på spillsiden.
- Kategoriene står i alfabetisk rekkefølge, og figurer uten kategori står sist under «Uten kategori». Et prosjekt uten figurer har én tom hylle, «Miniatyrene».
- En ny kategori lagres når den første figuren legges på hylla. Da trengs ingen ny tabell og ingen ny skjemaversjon. Går du fra en tom ny kategori, er den borte.
- Fargene til en figur er malingene i den gjeldende planen, i den rekkefølgen planen bruker dem. Uten plan er det miniatyrens egen palett. Kategorien viser høyst seks: den første malingen fra hver figur før den andre.
- Bildet av kategorien er det første figurbildet i kategorien, i alfabetisk rekkefølge.
- Bildene av figurene blandes inn i siden med myk kant, som i skissen. Bilder med mørk bakgrunn blir mørkere enn i lista.
- Siden bruker appens egne skrifter (DM Serif Display og DM Sans), ikke skrifttypene i skissen. Bakgrunnen er den lyse gråtonen fra skissen.
- Tilbake fra verkstedet og malepulten kommer du til spillsiden med den samme figuren valgt.

R-9 steg 2, figursiden:

- Fanene Bilder, Maleplan og Palett er blitt deler av én side: bildene og malingene øverst, så planen, paletten og til sist «Finn flere bilder». De gamle adressene (…/bilder, …/maleplan, …/palett) virker fortsatt og ruller til riktig del.
- Bryteren «Maleklar» står ved figuren, ikke i planen. Den kan ikke slås på før figuren har en plan.
- Å gjøre et bilde til forsidebildet heter «Bruk på spillsiden», under ⋯ på bildet.
- Bildet av en del er bildet i det første steget som har et bilde. Uten et slikt bilde viser kortet forbokstaven i delen.
- Klikker du en del, viser det store bildet delens bilde, og malingene som ikke brukes i delen, blir svakere.
- Malingene ved figuren er malingene i planen, i den rekkefølgen planen bruker dem, og så resten av paletten.
- I gjennomgangen av bildene står bildene øverst på figursiden.
- «+ Bilde» legger bildet til figuren uten å bytte forsidebildet, med mindre figuren ikke har et. Lim inn virker hvor som helst på siden, utenom i tekstfelt.

R-9 steg 3, fargene fra bildene:

- Appen leser høyst åtte bilder per figur, skalert ned til 64 punkter. Bakgrunnen er fargen som dekker minst en firedel av kanten. Farger som dekker under 4 % av figuren, tas ikke med. Resultatet lagres ikke.
- En farge regnes som dekket når en maling i planen ligger nær den (fargeforskjell CIEDE2000 under 12). Uten plan sammenlignes det med paletten.
- Den foreslåtte malingen er den nærmeste du har, ut fra fargeprøven. Har ingen av malingene dine en fargeprøve, foreslås den nærmeste av alle, merket «(har du ikke)». Knappen viser både fargen i bildet og malingen, så du ser hvor nær de er.
- «+ del» kaller delen opp etter malingen og gir den ett steg uten tekst. Du gir den et bedre navn i planen.
- Uten plan legger knappen malingen i paletten («+ palett») i stedet for å lage en plan.
- Var planen maleklar, blir den nye versjonen under arbeid, og figursiden viser setningen fra skissen om hvorfor.

R-9 steg 4, prøven med dine data:

- Spillsiden åpner på den første kategorien som har bilder, og på den første figuren der som har et bilde. Før åpnet den på den første kategorien i alfabetet, som i Avalon er «Bosetninger» uten bilder.
- Malingene i en plan står med på figursiden og spillsiden også når du har skjult dem i samlingen. Druid Champions bruker eksempelmalingene Chaos Black og Wraithbone, som ble skjult 11. november.

Opprydding etter R-9:

- Reglene i `workspace.css` for det gamle verkstedet (toppen, bildekolonnen, agentkolonnen, Pinterest-tavla og visningen av planen) er slettet, fordi ingen kode brukte dem etter steg 2. Reglene for bildesøket, paletten, kildene, merkene på bildene og gjennomgangen står igjen. Figursiden ble sammenlignet før og etter, med og uten plan, i redigering og på iPad-bredde, uten forskjell.
- Regelen for `.plan-editor` i `plan.css` er også slettet. Ingen del av appen har brukt den klassen.
