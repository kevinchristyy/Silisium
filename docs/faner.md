# Fanene Kalender, Meldinger og Meg

Fanene følger Figma-prototypen fra sprint 1 («Silisium – Prototype OneDev feltapp»). Alle data er testdata. Det som håndverkeren gjør i appen, lagres på telefonen.

## Kalender

Fila er `src/app/(tabs)/kalender.tsx`, og ukevelgeren ligger i `src/components/ukevelger.tsx`.

- **Avtalte jobber** øverst: tilbud kunden har godtatt (epic 8).
- **Ukeplan:** dagene mandag–fredag. Dagen i dag er valgt og har en ring rundt seg når en annen dag er valgt. Prikkene under datoen viser hvor mange oppdrag dagen har, og over tre oppdrag vises tallet. Pilene bytter uke, og «Til i dag» går tilbake til denne uka. På lørdag og søndag åpner kalenderen på neste uke.
- **Dagen som er valgt:** alle oppdrag den dagen, også de kunden har svart på. Statusen står i raden, for eksempel «✓ Tilbud godtatt». Har dagen ingen oppdrag, står det «Ingen oppdrag ennå» og «Ledig kapasitet denne dagen».
- **Senere:** oppdragene etter uka som vises, gruppert per dato.

Trykker du på et oppdrag, åpnes befaringen. Er det en avtalt jobb, åpnes avtalen i stedet. Funksjonen `åpneOppdrag` i `src/utils/navigasjon.ts` gjør dette, og den brukes også av «I dag».
