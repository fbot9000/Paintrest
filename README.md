# Paintrest

Paintrest er et verktøy for å planlegge og male miniatyrer til brettspill: prosjekter per spill, maleplaner og Painting Mode for iPad, en malingssamling, et bibliotek med teknikker og oppskrifter, og en researchagent som finner bilder, kilder og maleguider.

Dette er en klikkbar prototype. Den skal gi en følelse av verktøyet, og koden skal kunne bygges videre på.

**Agenter:** les [CLAUDE.md](CLAUDE.md) før du gjør noe.

## Kom i gang

```bash
npm install
npm run dev
```

`npm run dev` starter både Paintrest-serveren (port 8787, bare localhost) og Vite på fast port: http://localhost:5173. Slik åpner du appen på iPad på samme nett:

```bash
npm run dev -- --host
```

Bruk så LAN-adressen Vite viser.

```bash
npm test          # kommandolaget, agentens forslag og kontroller, malingsimporten, biblioteket og serveren
npm run build     # typesjekk og produksjonsbygg til dist/
```

Ved første start får appen eksempeldata: prosjektet Avalon med fire figurer og maleplaner for Merlin og Druid Champions, et tomt prosjekt («Nytt spill 1») og én eksempelteknikk i biblioteket. Eksempeldataene har ingen malinger: malingssamlingen er din egen (se «Malingssamlingen» i [brukerveiledningen](docs/BRUKERVEILEDNING.md)). «⋯ → Tilbakestill eksempeldata» setter dataene tilbake, men beholder malingssamlingen. Du må skrive «tilbakestill» for å bekrefte, og serveren tar en sikkerhetskopi først.

Koden og dataene ligger i én samlemappe: `~/Skunkworks/Paintrest/app` er dette prosjektet, og `~/Skunkworks/Paintrest/data` er dataene. Serveren bruker mappen `data` ved siden av prosjektmappen, og AI-nøkkelen legges inn under «⋯ → Innstillinger». Se [ARKITEKTUR.md](docs/ARKITEKTUR.md).

## Dokumentene

Hvert tema har ett dokument. Står noe to steder, er det en feil.

| Dokument | Hva det svarer på |
|---|---|
| [CLAUDE.md](CLAUDE.md) | Reglene alle agenter følger |
| [docs/PRINSIPPER.md](docs/PRINSIPPER.md) | Hva Paintrest er, og prinsippene som gjelder |
| [docs/PRODUKTSPESIFIKASJON.md](docs/PRODUKTSPESIFIKASJON.md) | Hva Paintrest skal gjøre, konkret (utkast) |
| [docs/rehabilitering/](docs/rehabilitering/PLAN.md) | Rehabiliteringen: revisjonen og planen |
| [docs/PROSESS.md](docs/PROSESS.md) | Hvordan vi jobber: oppgaver, commits, testing og push |
| [docs/OPPGAVER.md](docs/OPPGAVER.md) | Hva som skal gjøres, og hvem som gjør det |
| [docs/STATUS.md](docs/STATUS.md) | Hva som er bygget, hva som er sjekket, og kjente risikoer |
| [docs/beslutninger/](docs/beslutninger/) | Brukerens beslutninger, én fil per beslutning |
| [docs/kilder/](docs/kilder/README.md) | Det opprinnelige grunnlaget (produktspesifikasjon, datamodell og databaseskjema), og en vurdering av det. Historisk grunnlag, ikke fasit |
| [docs/AVVIK.md](docs/AVVIK.md) | Avvikles ([beslutningen](docs/beslutninger/2026-12-09-kildedokumentene-arkiveres-og-avvik-avvikles.md)). Innholdet fordeles i R-3, og agentenes små valg står i [docs/testversjoner/neste.md](docs/testversjoner/neste.md) |
| [docs/BRUKERVEILEDNING.md](docs/BRUKERVEILEDNING.md) | Slik virker appen |
| [docs/ARKITEKTUR.md](docs/ARKITEKTUR.md) | Kodestruktur, lagring og AI-nøkkel |
| [docs/BIT7-KUNNSKAP.md](docs/BIT7-KUNNSKAP.md) | Datamodellen for biblioteket, og byggeplanen for bit 7 (ferdig til og med 7.6) |
