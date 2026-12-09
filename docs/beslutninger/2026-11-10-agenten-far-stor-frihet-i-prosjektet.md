# Agenten får stor frihet inne i prosjektet

- **Dato:** 10. november 2026
- **Status:** delvis erstattet av [agenten endrer direkte, med angre](2026-11-10-agenten-endrer-direkte-med-angre.md), samme dag. Inne i prosjektet tas endringene i bruk med en gang, med angre, i stedet for å vente som forslag. «Det som står fast» gjelder. Gjeldende regel står i [produktspesifikasjonen](../PRODUKTSPESIFIKASJON.md#hva-agenten-kan-gjøre-uten-å-spørre)

## Beslutning

Mens et prosjekt settes opp, kan agenten foreslå å lage, endre, dele, slå sammen og slette miniatyrer (`catalog_change`). Den kan også foreslå nye versjoner av godkjente maleplaner (`plan_revision`) uten at brukeren først åpner planen som revisjonsmål.

## Det som står fast

- Hvert forslag godkjennes i én transaksjon.
- En ny planversjon stopper hvis planen er endret siden forslaget ble laget.
- Sletting skjuler bare. Deling og sammenslåing lager nye miniatyrer og skjuler originalene.
- Agenten kan ikke røre noe utenfor arbeidsprosjektet.

## Detaljer

Avvik 27 i [AVVIK.md](../arkiv/AVVIK.md). Avviker fra skjema §3 og §7, og fra datamodell v3 §12. Kildedokumentene endres ikke ([beslutningen](2026-11-24-kildedokumentene-er-historisk-grunnlag.md)).
