# SMS til kunden (epic 6)

Når håndverkeren trykker **«Send til Hansen på SMS»**, sender serveren to SMS til kunden gjennom **LINK Mobility**:

1. Tilbudet: jobb, pris, oppstart og en lenke der kunden godtar eller avslår.
2. En **bekreftelseskode** på fire sifre, i en egen SMS (slik som i storyboardet fra design-sprinten).

```
Appen  ──POST /api/tilbud/send──▶  Serveren (Expo, i codespacet)  ──▶  LINK Mobility  ──▶  Kundens telefon
                                     • lager koden
                                     • lagrer den som hash
```

Appen sender aldri SMS selv, og den får aldri se koden. Nøkkelen til LINK ligger bare på serveren.

## Filer

| Fil | Hva den gjør |
|---|---|
| `src/app/api/tilbud/send+api.ts` | Tar imot tilbudet, lager kode og sender SMS-ene |
| `src/app/api/tilbud/[id]/…` | Kundens svar og nye koder (epic 7, se under) |
| `src/server/kode.ts` | Lager tilfeldige koder og hasher dem |
| `src/server/kodelager.ts` | Lagrer sendte tilbud og koder i `.data/` (database i sprint 3) |
| `src/server/link-sms.ts` | Snakker med LINK Mobility sitt SMS-API |
| `src/data/sms-tekst.ts` | Teksten i SMS-ene (brukes også i forhåndsvisningen i appen) |
| `src/data/sms.ts` | Kallet fra appen til serveren |

## Innstillinger (Codespaces-hemmeligheter)

Legg dem inn på **github.com → Settings → Codespaces → Secrets**, med tilgang til `kevinchristyy/Silisium`. Last codespacet på nytt etterpå.

| Navn | Verdi | Må ha? |
|---|---|---|
| `LINK_API_TOKEN` | Token fra LINK-portalen: API administration → API access data → API tokens | Nei. Uten den kjører SMS i *lokal* modus. |
| `SMS_MODUS` | `ekte` for å sende SMS på ordentlig. Alt annet gir testmodus. | Nei |
| `SMS_AVSENDER` | Avsendernavn, maks 11 tegn. Standard: `Nordbygg AS` | Nei |

Hemmelighetene gjelder bare for den som har lagt dem inn. Andre i gruppen får lokal modus til de legger inn sine egne.

## Tre moduser

| Modus | Når | Hva skjer |
|---|---|---|
| **lokal** | Ingen `LINK_API_TOKEN` | Ingenting sendes. SMS-ene, med koden, skrives ut i terminalen der Expo kjører. |
| **test** | Token, men ikke `SMS_MODUS=ekte` | LINK tar imot og sjekker SMS-ene (`"test": true`), men sender dem ikke. Bruker ingen SMS fra prøveperioden. |
| **ekte** | Token og `SMS_MODUS=ekte` | SMS-ene sendes **til kundens mobilnummer**, det som står på befaringen. |

**Viktig om ekte modus:** Appen har ingen innlogging før sprint 3. Den som kjenner tunnel-adressen til serveren, kan derfor sende SMS fra LINK-kontoen. Slå på ekte modus bare når dere tester eller viser appen, og fjern `SMS_MODUS` igjen etterpå. `SMS_TESTNUMMER` brukes ikke lenger.

Prøveperioden hos LINK har 50 SMS og varer til 24. desember 2026. Ett sendt tilbud bruker 2–3 SMS. Bruk testmodus til vanlig utvikling.

## Regler for koden

- 4 sifre, tilfeldig (Web Crypto)
- Gjelder i **7 dager**
- Kunden har **5 forsøk**. Etter 5 feil sperres tilbudet, og håndverkeren må sende det på nytt.
- Koden lagres bare som SHA-256-hash med eget salt, aldri i klartekst
- Koden sendes aldri tilbake til appen, og vises skjult (••••) i forhåndsvisningen

## Kundens side og svaret (epic 7)

Lenken i SMS-en går til `/svar/<tilbudId>`, som er kundens side (`src/app/svar/[id].tsx`). Siden ligger i det samme Expo-prosjektet og åpnes i nettleseren på kundens telefon. Den ligger utenfor `(tabs)`, så kunden ser ikke håndverkerens fanelinje.

| API | Brukes av | Hva den gjør |
|---|---|---|
| `GET /api/tilbud/[id]` | kundens side og appen | Tilbudet og statusen (`venter`, `godtatt`, `avslatt`, `utlopt`, `sperret`). Uten telefonnummer og kode. |
| `POST /api/tilbud/[id]/svar` | kundens side | `{ "kode": "1234", "svar": "godta" \| "avsla", "grunn": "valgfri" }` |
| `POST /api/tilbud/[id]/ny-kode` | kundens side | Sender en ny kode til samme nummer. Maks 3 ganger, minst 60 sekunder mellom hver. |

Håndverkerens app spør `GET /api/tilbud/[id]` hvert 10. sekund mens tilbudet er åpent, og når befaringen åpnes. Når kunden har svart, lagres svaret på telefonen, og appen viser «✓ Hansen godtok avtalen» eller «Hansen takket nei».

For å teste: send et tilbud fra appen, åpne lenken (står i forhåndsvisningen av SMS-en og i terminalen) i nettleseren, og bruk koden fra terminalen.

## Hvilket nummer SMS-en går til

Tilbudet sendes til kundens mobilnummer. Det legges inn eller endres på befaringen med **«Legg til»** eller **«Endre»** ved telefonnummeret (`src/components/telefon-felt.tsx`). Bare norske mobilnumre godtas.

**Kundene i testdataene har ikke telefonnummer.** Oppdiktede numre som «400 00 001» er vanlige mobilnumre som kan tilhøre ekte personer, og i ekte modus ville de fått SMS-en. Derfor må nummeret legges inn på befaringen før tilbudet kan sendes. Ikke legg ekte numre i testdataene: repoet er offentlig.

Nummeret tilbudet ble sendt til lagres på tilbudet, og «Send meg en ny kode» bruker det samme nummeret.

For å teste med ekte SMS: legg inn ditt eget nummer (eller et gruppemedlems, med lov) på befaringen, og send tilbudet.

## Personvern

- Kundens telefonnummer og tilbudet sendes til LINK Mobility, som er databehandler for SMS-utsendelsen.
- Sendte tilbud lagres i `.data/sendte-tilbud.json` i codespacet. Mappen sjekkes ikke inn i git.
- Koden skrives bare ut i terminalen i lokal modus og testmodus, aldri i ekte modus.
