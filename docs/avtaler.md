# Avtale til håndverkeren (epic 8)

Når kunden godtar tilbudet, får håndverkeren beskjed, og avtalen vises med adresse og avtalt tidspunkt. Statusen på oppdraget følger tilbudet.

## Varsel om godkjent tilbud

`src/hooks/use-tilbudsvakt.ts` kjører én gang for hele appen. Hvert 15. sekund, og når appen kommer tilbake fra bakgrunnen, spør den serveren om kundene har svart på tilbud som venter på svar. Når et svar kommer:

- Svaret lagres på tilbudet.
- Et varsel vises øverst i appen (`src/components/tilbudsvarsel.tsx`): «✓ Hansen godtok tilbudet · Se avtalen» eller «Hansen takket nei til tilbudet».
- Varselet havner i **Meldinger**, og fanen viser hvor mange nye varsler det er.

Varslene lagres på telefonen (`src/data/varsler.ts`). Et varsel er sett når håndverkeren trykker på det, lukker det, åpner Meldinger eller åpner avtalen eller tilbudet. Står håndverkeren på tilbudet når svaret kommer, vises det der, uten varsel øverst.

Varslene kommer bare mens appen er åpen. Varsler når appen er lukket (push) krever en server som kan sende dem, og hører til sprint 3.

## Avtalen

`src/app/(tabs)/(idag)/avtale/[id].tsx` følger skjermen «5 · Avtale bekreftet» i prototypen:

- at kunden godtok, og når
- jobben, avtalt dato og klokkeslett, adresse, telefon og pris
- kart og «Åpne i Google Maps»

Avtalen åpnes fra varselet, Meldinger, Kalender («Avtalte jobber»), tilbudet («Se avtalen») og befaringen (knappen blir «Se avtalen»).

Avtalen lagres ikke for seg. Den leses ut av tilbudet kunden har godtatt (`src/data/avtaler.ts`), så de to kan ikke bli uenige.

Prototypen sier «Kontoret er varslet · Kvittering sendt». Det er ikke bygget, fordi det krever et system for kontoret. Appen skriver i stedet det som faktisk stemmer: avtalen ligger i Kalender, og kunden fikk bekreftelse på nettsiden.

## Oppdragsstatus

Statusen på et oppdrag følger tilbudet:

| Tilbudet | Status | På «I dag» |
|---|---|---|
| ikke sendt | `planlagt` | vises |
| sendt, venter på svar | `tilbud_sendt` | vises med «Tilbud sendt» |
| godtatt | `tilbud_godtatt` | forsvinner, og jobben vises som «Arbeid» på avtalt dag |
| avslått | `tilbud_avslått` | forsvinner |

Den avtalte jobben får id-en `avtale-<oppdrag>`, for eksempel `avtale-o3`. Trykk på den åpner avtalen.
