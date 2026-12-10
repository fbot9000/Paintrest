# Paintrest er en lokal app

- **Dato:** 10. desember 2026
- **Status:** gjelder
- **Avklaring:** D4 i [planen for rehabiliteringen](../rehabilitering/PLAN.md)

## Beslutning

- **Paintrest er en lokal app for én bruker.** Serveren og dataene er på Macen, og iPad-en åpner appen i nettleseren over samme nett.
- **PostgreSQL, flere brukere og bruk utenfor hjemmenettet er ikke mål.** Vi slutter å bygge for en database ingen har bestemt å lage.
- **Datamappen er løsningen, ikke et mellomsteg** ([fast datamappe](2026-11-10-fast-datamappe.md), [samlemappen](2026-12-05-samlemappe-for-kode-og-data.md)).

## Følger

- Det som bare finnes for en database, ryddes der det er billig, i R-6:
  - `technique_version_id` og `recipe_version_id` peker på rader uten versjoner. De får navn etter det de peker på, med en migrering.
  - Resultattypene fra skjemaet som aldri er tatt i bruk, fjernes.
- Tabellnavnene og radformatet (snake_case) beholdes. Å endre dem gir ingenting og koster en migrering av alt.
- Serveren nekter å lagre en skjemaversjon den ikke kjenner.
- Sjekken av omfanget og godkjenningen blir i nettleseren. Det var bare planlagt å flytte dem til serveren når databasen kom.
- Ombestemmer du deg senere, er det en ny beslutning og en egen oppgave.
