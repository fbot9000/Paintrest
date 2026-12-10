# Forsøksfeltene i datamodellen blir faste

- **Dato:** 10. desember 2026
- **Status:** gjelder
- **Avklaring:** D13 i [planen for rehabiliteringen](../rehabilitering/PLAN.md)

## Beslutning

- **Alle feltene og tabellene merket `PROTOTYPE` i `src/domain/types.ts` blir faste deler av Paintrest.** Det var 35 merker 10. desember, og alle var i bruk.
- Det gjelder også de to som ble nevnt i spørsmålet:
  - **Identiteten til en miniatyr:** hvem figuren er. Agenten foreslår den, og du bekrefter den.
  - **Agentens endringssett:** det som gjør at du kan angre agentens direkte endringer.

## Følger

- Merket `PROTOTYPE` fjernes i R-6. Feltene står i ARKITEKTUR, «Datamodellen», og testes som resten av datamodellen.
- Ingen data endres av denne beslutningen.
- Nye forsøk merkes ikke `PROTOTYPE` i datamodellen. Et nytt felt kommer med en skjemaversjon, en migrering og en test, eller ikke i det hele tatt.
