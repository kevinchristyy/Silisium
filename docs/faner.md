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

Meldinger er delt i tre: **varsler**, **chat med kontoret** og **e-post med kundene**. Kontoret chatter man med, mens kunder får e-post, slik det fungerer i en ekte bedrift.

| Skjerm | Fil |
|---|---|
| Oversikten | `src/app/(tabs)/meldinger/index.tsx` |
| Chat med kontoret | `src/app/(tabs)/meldinger/chat/[id].tsx` |
| Kundesiden | `src/app/(tabs)/meldinger/kunde/[id].tsx` |
| En e-postsamtale | `src/app/(tabs)/meldinger/samtale/[id].tsx` |
| Ny e-post | `src/app/(tabs)/meldinger/ny/[id].tsx` |

Testdataene ligger i `src/data/meldinger.ts` (kontoret og påminnelser) og `src/data/samtaler.ts` (e-post med kundene). Det håndverkeren gjør, lagres på telefonen i `src/data/innboks.ts`.

- **Oversikten:**
  - *Varsler:* kundesvar på tilbud (epic 8) og påminnelser. Trykk på en påminnelse åpner oppdraget.
  - *Kontoret · chat:* Mona (kundekoordinator) og Sindre (prosjektleder).
  - *Kunder · e-post:* én rad per kunde, med nyeste aktivitet først.
  - Uleste har rød prikk og telles i merket på fanen. En chat eller samtale er lest når den åpnes.
- **Chat med kontoret:** hurtigsvar med ett trykk, for eksempel «Ja, 12:00 passer», eller et eget svar. Gjelder chatten et oppdrag, kan det åpnes derfra.
- **Kundesiden:** e-post, adresse og mobil, knappen **Ny samtale**, alle samtalene med kunden og kundens oppdrag. Den åpnes fra oversikten og fra knappen **«E-post med …»** på befaringen.
- **En samtale:** e-postene i rekkefølge med avsender og tid, og **Svar** nederst. Svaret havner i samme tråd.
- **Ny e-post:** *Til* er fylt ut med kundens e-post. Emne og melding må fylles ut. Når den sendes, åpnes den nye samtalen.
- **Tilbud som samtale:** et tilbud som er sendt på SMS, blir tråden «Tilbud: …» hos kunden. Kundens svar fra nettsiden kommer i samme tråd. Merkelappene *SMS* og *Nettside* viser hvor meldingen kom fra.
- **Ny henvendelse (Line Berg):** en e-post med **Book befaring** på første hverdag uten oppdrag (ledig kapasitet) kl. 10:00, og **Send til kollega** (Per Hagen). Begge kan angres. Den bookede befaringen vises i Kalender og på «I dag», og trykk på den åpner e-posten.

E-postene og svarene i chatten sendes ikke videre i denne versjonen, og det står under feltene. Det krever en server for e-post og meldinger, som ikke er laget. E-postadressene i testdataene bruker `example.com`, som er reservert til eksempler.

Tilbakeknappen øverst går dit den sier («← Meldinger» eller «← Kari»), også når siden er åpnet fra en annen fane.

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
