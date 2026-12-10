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
| `src/app/api/tilbud/sjekk-kode+api.ts` | Sjekker koden kunden skriver inn (brukes av kundens side i epic 7) |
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
| `SMS_TESTNUMMER` | Mobilnummeret ekte SMS skal til, for eksempel `4791234567` | Ja, hvis `SMS_MODUS=ekte` |
| `SMS_AVSENDER` | Avsendernavn, maks 11 tegn. Standard: `Nordbygg AS` | Nei |

Hemmelighetene gjelder bare for den som har lagt dem inn. Andre i gruppen får lokal modus til de legger inn sine egne.

## Tre moduser

| Modus | Når | Hva skjer |
|---|---|---|
| **lokal** | Ingen `LINK_API_TOKEN` | Ingenting sendes. SMS-ene, med koden, skrives ut i terminalen der Expo kjører. |
| **test** | Token, men ikke `SMS_MODUS=ekte` | LINK tar imot og sjekker SMS-ene (`"test": true`), men sender dem ikke. Bruker ingen SMS fra prøveperioden. |
| **ekte** | Token og `SMS_MODUS=ekte` | SMS-ene sendes, men **alltid til `SMS_TESTNUMMER`, aldri til kunden**. |

Hvorfor aldri til kunden ennå? Appen har ingen innlogging før sprint 3. Uten innlogging kunne hvem som helst som kjenner adressen til serveren sendt SMS fra kontoen vår.

Prøveperioden hos LINK har 50 SMS og varer til 24. desember 2026. Ett sendt tilbud bruker 2–3 SMS. Bruk testmodus til vanlig utvikling.

## Regler for koden

- 4 sifre, tilfeldig (Web Crypto)
- Gjelder i **7 dager**
- Kunden har **5 forsøk**. Etter 5 feil sperres tilbudet, og håndverkeren må sende det på nytt.
- Koden lagres bare som SHA-256-hash med eget salt, aldri i klartekst
- Koden sendes aldri tilbake til appen, og vises skjult (••••) i forhåndsvisningen

## Teste koden før kundens side finnes (epic 7)

I lokal modus eller testmodus står koden i terminalen («Din kode: 1234»), og tilbudets id står i lenken (`/svar/o3-…`). Sjekk koden i en ny terminal:

```bash
curl -X POST http://localhost:8081/api/tilbud/sjekk-kode \
  -H 'Content-Type: application/json' \
  -d '{"tilbudId":"o3-…","kode":"1234"}'
```

Svaret er `riktig`, `feil`, `utlopt`, `sperret`, `ukjent` eller `allerede-bekreftet`, og hvor mange forsøk som er igjen.

## Personvern

- Kundens telefonnummer og tilbudet sendes til LINK Mobility, som er databehandler for SMS-utsendelsen.
- Sendte tilbud lagres i `.data/sendte-tilbud.json` i codespacet. Mappen sjekkes ikke inn i git.
- Koden skrives bare ut i terminalen i lokal modus og testmodus, aldri i ekte modus.
