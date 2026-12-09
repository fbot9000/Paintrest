# Dataene ligger i ~/Paintrest-data, utenfor prosjektet

- **Dato:** 5. desember 2026
- **Status:** gjelder, men mappen `~/Paintrest-data` er erstattet av [samlemappen](2026-12-05-samlemappe-for-kode-og-data.md) samme dag

## Beslutning

Brukeren flyttet prosjektet til `~/Paintrest`, som var datamappen. Dataene og de krypterte nøklene lå da i git-mappen. Brukeren ba om en egen mappe for de lokale filene. Den er `~/Paintrest-data`. Alt annet i [beslutningen om en fast datamappe](2026-11-10-fast-datamappe.md) gjelder fortsatt.

## Følger

- Standardmappen i `server/main.ts` er `~/Paintrest-data`. `PAINTREST_DATA_DIR` virker som før.
- Serveren nekter å starte hvis datamappen ligger i prosjektmappen.
- `.gitignore` har datafilene, i tilfelle de havner i prosjektmappen likevel.
- `data.json`, `files/`, `backups/`, `master.key` og `ai_credential.json` ble flyttet fra `~/Paintrest` til `~/Paintrest-data` 5. desember 2026. Ingenting ble slettet.
- Mappen `.paintrest-data/` i prosjektet er urørt. Den er ignorert av git.
- Testversjon 1 startes med `PAINTREST_DATA_DIR=~/Paintrest-data`.
- Avvik 29 i [AVVIK.md](../arkiv/AVVIK.md), og «Lagring» i [ARKITEKTUR.md](../ARKITEKTUR.md).
