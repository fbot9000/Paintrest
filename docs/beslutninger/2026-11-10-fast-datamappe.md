# Dataene ligger i en fast datamappe

- **Dato:** 10. november 2026
- **Status:** gjelder. Det kommer ingen database ([Paintrest er en lokal app](2026-12-10-paintrest-er-en-lokal-app.md), 10. des). Mappen `~/Paintrest` er erstattet av `data` i samlemappen `~/Skunkworks/Paintrest` ([utenfor prosjektet](2026-12-05-datamappen-utenfor-prosjektet.md), [samlemappen](2026-12-05-samlemappe-for-kode-og-data.md))

## Beslutning

Paintrest-serveren eier dataene, i `~/Paintrest`: `data.json` (hele tilstanden, med revisjonsnummer), `files/` (bildene) og `backups/` (de 30 siste kopiene). Da ser du de samme dataene uansett port, nettleser eller fane.

## Følger

- Dette er et filbasert mellomsteg før en ekte database. Valget av database og tilgang fra iPad utenfor maskinen er ikke tatt. (Avgjort 10. desember: det kommer ingen database, og iPad-en bruker appen over samme nett.)
- En lagring som bygger på en gammel revisjon, avvises, og appen ber brukeren laste inn på nytt.
- Bilder slettes aldri. Fjernede bilder flyttes til `files/trash/`.

## Detaljer

Avvik 29 i [AVVIK.md](../arkiv/AVVIK.md), og «Lagring» i [ARKITEKTUR.md](../ARKITEKTUR.md).
