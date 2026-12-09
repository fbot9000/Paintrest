# Kildedokumentene arkiveres, og AVVIK avvikles

- **Dato:** 9. desember 2026
- **Status:** gjelder. Erstatter [kildedokumentene er historisk grunnlag](2026-11-24-kildedokumentene-er-historisk-grunnlag.md)
- **Avklaring:** D5 i [planen for rehabiliteringen](../rehabilitering/PLAN.md)

## Beslutning

- **Kildedokumentene arkiveres nå.** De tre originaldokumentene fra 8. og 9. november, [VURDERING.md](../arkiv/kilder/VURDERING.md) og [BIT7-KUNNSKAP.md](../arkiv/BIT7-KUNNSKAP.md) flyttes uendret til `docs/arkiv/`. De er referanse. Ingen måler koden mot dem lenger.
- **Målestokken** er [prinsippene](../PRINSIPPER.md), [produktspesifikasjonen](../PRODUKTSPESIFIKASJON.md) og beslutningene.
- **O-11 strykes.** Det er ikke lenger noe å sjekke AVVIK mot.
- **AVVIK.md avvikles.** Innholdet fordeles, og fila legges i arkivet slik den var:

  | Hva | Hvor det går |
  |---|---|
  | Avvik fra skjemaet | Arkivet. Det er ikke avvik lenger når kildedokumentene ikke er målestokken |
  | Brukerbeslutninger | Står allerede i `beslutninger/` |
  | Hvordan funksjonene virker | BRUKERVEILEDNING og ARKITEKTUR |
  | Antakelser om UiB, Brave og andre tjenester | ARKITEKTUR, «Ubekreftet mot de ekte tjenestene» |
  | Agentenes egne valg | Lista for neste testversjon (se under) |

- **Agentenes små valg føres i [testversjoner/neste.md](../testversjoner/neste.md),** ikke i AVVIK.md. Lista blir delen «Valg agentene tok selv» i neste testversjon. Der godtar eller endrer du dem samlet, og så tømmes lista.
- **De 16 avsnittene med «Antatt av agenten» i AVVIK.md** flyttes til den lista, og du går gjennom dem samlet i testversjon 2.

## Følger

- Fra nå skriver ingen agent nye punkter i AVVIK.md.
- Flyttingen til arkivet og fordelingen av AVVIK gjøres i R-3. Til da står filene der de står, og lenkene til dem virker.
- CLAUDE.md, PROSESS.md, planen og OPPGAVER er rettet etter dette i samme push som beslutningen.
