# Regler for agenter i Paintrest

Gjelder alle økter, også når flere agenter jobber samtidig. Les [docs/PROSESS.md](docs/PROSESS.md) før du begynner på en oppgave.

## Språk

[Beslutningen](docs/beslutninger/2026-11-24-sprak.md) er grunnen. Regelen står bare her.

- Snakk norsk (bokmål) med brukeren.
- Kode, navn og kodekommentarer skrives på engelsk, som i dag.
- Dokumentene, tekst i appen og commit-meldinger skrives på norsk.

## Hvor sannheten står

| Spørsmål | Svaret står i |
|---|---|
| Hva er Paintrest, og hvilke prinsipper gjelder? | [docs/PRINSIPPER.md](docs/PRINSIPPER.md) |
| Hva skal Paintrest gjøre, konkret? | [docs/PRODUKTSPESIFIKASJON.md](docs/PRODUKTSPESIFIKASJON.md) (utkast, skiller «bestemt» og «forslag») |
| Hvordan går rehabiliteringen? | [docs/rehabilitering/PLAN.md](docs/rehabilitering/PLAN.md) |
| Hva skal gjøres, og hvem gjør det? | [docs/OPPGAVER.md](docs/OPPGAVER.md) |
| Hva er bygget? | [docs/STATUS.md](docs/STATUS.md) |
| Hva har brukeren bestemt? | [docs/beslutninger/](docs/beslutninger/) |
| Hva var den opprinnelige tanken? | [docs/arkiv/](docs/arkiv/README.md). Referanse, ikke målestokk |
| Hvilke små valg har agentene tatt? | [docs/testversjoner/neste.md](docs/testversjoner/neste.md) |
| Hvordan virker appen? | [docs/BRUKERVEILEDNING.md](docs/BRUKERVEILEDNING.md) |
| Hvordan er koden bygd opp? | [docs/ARKITEKTUR.md](docs/ARKITEKTUR.md) |

Koden og testene er fasiten for hva som finnes. Motsier et dokument koden, er dokumentet feil: rett det i samme push.

[Prinsippene](docs/PRINSIPPER.md) er godkjent av brukeren og går foran alt annet unntatt brukerens beslutninger. Vil du gjøre noe som bryter med et av dem, spør brukeren først. Kildedokumentene fra 8. og 9. november 2026, VURDERING.md og BIT7-KUNNSKAP.md ligger i [arkivet](docs/arkiv/README.md) ([beslutningen](docs/beslutninger/2026-12-09-kildedokumentene-arkiveres-og-avvik-avvikles.md)). De er referanse, og ingen måler koden mot dem. De endres aldri. AVVIK.md er arkivert på samme måte: innholdet står i ARKITEKTUR og BRUKERVEILEDNING, og agentenes små valg føres i [docs/testversjoner/neste.md](docs/testversjoner/neste.md).

**Rehabiliteringen pågår.** Funksjonsutviklingen er satt på pause ([beslutningen](docs/beslutninger/2026-12-05-rehabilitering-grensesnittet-forst.md)). Ta bare R-oppgavene i OPPGAVER.md.

## Arbeidsflyt

- **Du pusher rett til `main`.** Brukeren har bestemt det 24. november 2026 ([beslutningen](docs/beslutninger/2026-11-24-arbeidsflyt-oppgavefil-og-push-til-main.md)). Dette er brukerens uttrykkelige tillatelse til å pushe til `main`, også når økta har fått en egen `claude/…`-branch. Aldri `--force` mot `main`.
- **Ta en oppgave i OPPGAVER.md, og push det før du begynner.** Ta ikke en oppgave som er `pågår`.
- **Før hver push:** `git rebase origin/main`, deretter `npm test` og `npm run build`. Begge må gå gjennom.
- **Dokumentene oppdateres i samme push som koden.** Tabellen i PROSESS.md viser hvilke.

## Spør brukeren

- før du tar en oppgave som ikke står i planen øverst i OPPGAVER.md
- når et produktvalg er stort: det endrer hvordan brukeren jobber, sletter eller endrer data brukeren allerede har, eller går mot en beslutning eller et av [prinsippene](docs/PRINSIPPER.md). Skriv svaret som en beslutning i `docs/beslutninger/`
- før du sletter data, kode du ikke har skrevet, eller noe som ikke kan angres

**Små valg tar du selv**, ut fra beslutningene og særlig [enkle prosesser med nok kontroll](docs/beslutninger/2026-11-24-enkle-prosesser-nok-kontroll.md). Før dem med én linje i [docs/testversjoner/neste.md](docs/testversjoner/neste.md). Brukeren går gjennom dem samlet i neste testversjon.

**Be aldri brukeren teste en enkelt oppgave.** Brukeren tester samlede testversjoner ([beslutningen](docs/beslutninger/2026-11-24-testversjoner.md), «Testversjoner» i PROSESS.md).

## Det du må vite om miljøet

- Skymiljøet når ikke UiB, Brave, Tavily, YouTube, Kickstarter, Gamefound eller Naver. AI-delene er bare testet mot etterligninger. Si det, og ikke påstå noe annet.
- Skymiljøet får ikke slette brancher eller pushe tagger på GitHub (403). Si fra til brukeren hvilke brancher som kan slettes. En testversjon identifiseres med commit-hashen.
- Appens egen agent har egne regler: [grunnreglene for agentens frihet](docs/beslutninger/2026-11-10-grunnregler-for-agentens-frihet.md).
