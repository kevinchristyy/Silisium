# Fanene Kalender, Meldinger og Meg

Fanene følger Figma-prototypen fra sprint 1 («Silisium – Prototype OneDev feltapp»). Alle data er testdata. Det som håndverkeren gjør i appen, lagres på telefonen.

## Kalender

Fila er `src/app/(tabs)/kalender.tsx`, og ukevelgeren ligger i `src/components/ukevelger.tsx`.

- **Avtalte jobber** øverst: tilbud kunden har godtatt (epic 8).
- **Ukeplan:** dagene mandag–fredag. Dagen i dag er valgt og har en ring rundt seg når en annen dag er valgt. Prikkene under datoen viser hvor mange oppdrag dagen har, og over tre oppdrag vises tallet. Pilene bytter uke, og «Til i dag» går tilbake til denne uka. På lørdag og søndag åpner kalenderen på neste uke.
- **Dagen som er valgt:** alle oppdrag den dagen, også de kunden har svart på. Statusen står i raden, for eksempel «✓ Tilbud godtatt». Har dagen ingen oppdrag, står det «Ingen oppdrag ennå» og «Ledig kapasitet denne dagen».
- **Senere:** oppdragene etter uka som vises, gruppert per dato.

Trykker du på et oppdrag, åpnes befaringen. Er det en avtalt jobb, åpnes avtalen i stedet. Funksjonen `åpneOppdrag` i `src/utils/navigasjon.ts` gjør dette, og den brukes også av «I dag».

## Meldinger

Innboksen er `src/app/(tabs)/meldinger/index.tsx`, og meldingen som åpnes er `src/app/(tabs)/meldinger/[id].tsx`. Meldingene er testdata i `src/data/meldinger.ts`. Det håndverkeren gjør med dem, lagres på telefonen i `src/data/innboks.ts`.

- **Innboksen:** varsler om kundesvar øverst (epic 8), og under dem de fire meldingene fra prototypen. Uleste meldinger har en rød prikk, og merket på fanen viser hvor mange som er uleste. En melding er lest når den åpnes.
- **Ny henvendelse (Line Berg):** «Book befaring» foreslår første hverdag uten oppdrag, altså en dag med ledig kapasitet i Kalender, kl. 10:00. Den bookede befaringen vises i Kalender og på «I dag» den dagen, og trykk på den åpner henvendelsen. «Send til kollega» sender henvendelsen til Per Hagen. Begge gir en kvittering og kan angres.
- **Chat med kontoret (Mona) og med kunden (Fenn):** hurtigsvar med ett trykk, for eksempel «Ja, 12:00 passer», eller et eget svar i feltet nederst. Svaret vises som en sendt boble og som siste melding i innboksen.
- **Påminnelse:** teksten og knappen «Åpne oppdraget», som åpner befaringen hos Fenn.

Svarene i chatten sendes ikke videre i denne versjonen, og det står under feltet. Det krever en server for meldinger, som ikke er laget.

Åpnes en melding rett fra Kalender eller en lenke, ligger innboksen likevel under den (`anchor: 'index'` i `_layout.tsx`), så «← Meldinger» går til innboksen.

## Meg

Fila er `src/app/(tabs)/meg.tsx`.

- **Profil:** navn, yrke og firma. Yrket følger bransjen som er valgt under innstillingene.
- **Denne uka:** antall befaringer i kalenderen denne uka (også de som er booket fra en henvendelse), antall tilbud sendt denne uka og antall tilbud kunden har godtatt denne uka. Tallene regnes ut i `src/data/statistikk.ts` fra oppdragene og tilbudene på telefonen, så de går opp når kunden svarer.
- **Innstillinger** (`src/data/innstillinger.ts`), som lagres på telefonen:
  - **Påminnelse før neste oppdrag**, 30 minutter før. Valget lagres, men selve varselet på telefonen er ikke laget ennå. Det krever pakken expo-notifications.
  - **Bransje:** tømrer, elektriker, rørlegger, maler eller renhold. Casen sier at appen skal kunne tilpasses andre bransjer enn bygg, for eksempel renhold.
  - **Språk:** norsk, engelsk eller polsk. Bare norsk er oversatt. Velger du et annet språk, står det at det kommer i en senere versjon.
- **Om appen:** versjonen fra `app.json`, og at kunder, oppdrag og meldinger er testdata.

Innlogging finnes ikke i appen ennå, så Meg har ingen «Logg ut»-knapp.

## Teste på nytt

Når kunden har svart, er oppdraget borte fra «I dag». For å teste det samme oppdraget igjen har **Meg** knappen **Nullstill testdata (bare under testing)** nederst. Den sletter det som er lagret på telefonen: befaringer (notat, bilder og telefonnummer), tilbud, varsler, innboksen (lest, svar og bookede befaringer) og innstillingene. Appen spør først. Etterpå er alt som i starten.

Knappen vises bare under utvikling (`__DEV__`), ikke i en ferdig app. Koden ligger i `src/data/testdata.ts`. Svarene som ligger på serveren slettes ikke, men et nytt tilbud får alltid en ny id, så gamle svar blandes ikke inn.
