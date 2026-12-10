# Koden og dataene ligger i én samlemappe, ~/Skunkworks/Paintrest

- **Dato:** 5. desember 2026
- **Status:** gjelder. Det kommer ingen database ([Paintrest er en lokal app](2026-12-10-paintrest-er-en-lokal-app.md), 10. des)

## Beslutning

Brukeren ba om en samlemappe for prosjektmappene, i `~/Skunkworks`, der prosjektet lå før:

```
~/Skunkworks/Paintrest/
  app/    koden (git)
  data/   dataene og de krypterte nøklene
```

Dette erstatter `~/Paintrest-data` fra [beslutningen tidligere samme dag](2026-12-05-datamappen-utenfor-prosjektet.md). Resten av den, og av [beslutningen om en fast datamappe](2026-11-10-fast-datamappe.md), gjelder fortsatt.

## Følger

- Serveren bruker mappen `data` ved siden av prosjektmappen, ikke en fast sti i hjemmemappen. Flyttes samlemappen, følger dataene med. `PAINTREST_DATA_DIR` virker som før. **Antatt av agenten** (avvik 29).
- Serveren nekter fortsatt å starte hvis datamappen ligger i prosjektmappen.
- Koden ble flyttet fra `~/Paintrest` til `~/Skunkworks/Paintrest/app`, og dataene fra `~/Paintrest-data` til `~/Skunkworks/Paintrest/data`. Ingenting ble slettet.
- Mappen `~/Skunkworks/Painterest` med de tre originaldokumentene er ikke flyttet. Dokumentene ligger også i [kilder/](../arkiv/kilder/README.md).
