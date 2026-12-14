# OneDev feltapp – gruppe Silisium

En mobilapp for håndverkere i felt, laget i emnet PRO203 Smidig prosjekt ved Høyskolen Kristiania høsten 2026. Casen er «Dagen i felt» fra OneDev Solutions.

**Problemet:** Jobber, henvendelser og avtaler ligger spredt i innbokser, notater og SMS. Mye registreres i etterkant eller aldri, og salg er ferskvare. Får ikke håndverkeren avtalen på plass mens hen er hos kunden, kan jobben gå tapt.

**Løsningen:** Håndverkeren ser dagens oppdrag i en liste og på kart, registrerer befaringen og sender et tilbud på SMS mens hen står hos kunden. Kunden godtar eller avslår med en kode fra SMS-en, og avtalen havner rett i håndverkerens kalender.

## Gruppen

Aleksander Blixrud, Eirik Halden, Fredrik Berg Halvorsen, Kevin Christy, Mathias Hogstad Fossum og Oliver Fehn.

## Hva appen gjør

Appen følger Figma-prototypen fra sprint 1 og backloggen i Scrumwise.

| Del | Hva håndverkeren eller kunden kan gjøre | Mer info |
|---|---|---|
| **I dag** (epic 2 og 3) | Se dagens oppdrag sortert etter klokkeslett, med type og status, og se dem på kart | |
| **Befaring** (epic 4) | Skrive notat, ta bilder og legge inn kundens mobilnummer. Alt lagres automatisk. | |
| **Tilbud** (epic 5) | Lage tilbud med jobb, fast pris, oppstart og angreskjema | |
| **SMS** (epic 6) | Sende tilbudet og en firesifret kode til kunden på SMS gjennom LINK Mobility | [docs/sms-oppsett.md](docs/sms-oppsett.md) |
| **Kundens side** (epic 7) | Kunden åpner lenken i SMS-en og godtar eller avslår med koden | [docs/sms-oppsett.md](docs/sms-oppsett.md) |
| **Avtale** (epic 8) | Håndverkeren får varsel når kunden har svart, og den avtalte jobben kommer i kalenderen | [docs/avtaler.md](docs/avtaler.md) |
| **Kalender** | Se ukeplan for mandag–fredag, oppdragene for hver dag, ledig kapasitet og senere oppdrag | [docs/faner.md](docs/faner.md) |
| **Meldinger** | Chatte med kontoret, og ha e-post med kundene samlet per kunde (svar, ny samtale, tilbud og kundens svar i samme tråd). Booke befaring fra en ny henvendelse eller sende den til en kollega | [docs/faner.md](docs/faner.md) |
| **Meg** | Se tallene for uka (befaringer, sendte og godtatte tilbud), og velge påminnelse, bransje og språk | [docs/faner.md](docs/faner.md) |

## Kjøre appen

Du trenger Node.js og appen **Expo Go** på telefonen. Gruppen kjører prosjektet i GitHub Codespaces.

```bash
npm install
npx expo start --tunnel
```

- **Telefon:** skann QR-koden i terminalen med kameraet (iPhone) eller med Expo Go (Android).
- **Nettleser:** trykk `w` i terminalen. Kartet vises bare i appen på telefonen. I nettleseren vises adressene som en liste.
- **Kundens side:** lenken i SMS-en (`/svar/<id>`) går til den samme serveren, så Expo må kjøre når kunden svarer.

Uten innstillinger kjører SMS i *lokal* modus. Da sendes ingenting, og SMS-ene med koden skrives ut i terminalen. Slik slår du på testmodus og ekte SMS: se [docs/sms-oppsett.md](docs/sms-oppsett.md).

## Teste appen

- **Testdata:** kunder, oppdrag og meldinger er oppdiktet og ligger i `src/data/`. Datoene regnes ut fra dagens dato, så «I dag» har alltid oppdrag.
- **Mobilnummer:** kundene i testdataene har ikke telefonnummer. Legg inn ditt eget nummer på befaringen med «Legg til» før du sender tilbudet.
- **Teste på nytt:** nederst på **Meg** ligger «Nullstill testdata». Knappen sletter alt appen har lagret på telefonen, så for eksempel Hansen er tilbake på «I dag». Den vises bare under utvikling.
- **Kontroll før en pull request:** `npx tsc --noEmit` og `npx expo lint`.

## Slik er koden bygd opp

| Mappe | Innhold |
|---|---|
| `src/app/(tabs)/` | Skjermene bak fanene. `(idag)` og `meldinger` har egne stacker med undersider. |
| `src/app/svar/` | Kundens side fra lenken i SMS-en |
| `src/app/api/` | Serveren (Expo Router API-ruter): sende tilbud, kundens svar og ny kode |
| `src/server/` | Kode som bare kjører på serveren: koder, lagring og LINK Mobility |
| `src/data/` | Testdata og lagring på telefonen (AsyncStorage) |
| `src/components/`, `src/hooks/`, `src/utils/` | Felles komponenter, hooks og hjelpefunksjoner |
| `docs/` | Dokumentasjon per del av appen |

Teknologi: Expo SDK 58, React Native, TypeScript og Expo Router. Kartet bruker react-native-maps, og SMS går gjennom LINK Mobility sitt REST-API.

## Arbeidsmåte

- Hver funksjon lages på en egen gren og legges inn som en pull request.
- `main` er beskyttet: en pull request må godkjennes av et annet gruppemedlem før den merges.
- Arbeidet planlegges og følges opp i Scrumwise, med sprinter på én uke.

## Hva som ikke er laget ennå

- **Innlogging og roller.** Appen viser alltid håndverkeren Ola Nordli i Nordbygg AS.
- **Database.** Serveren lagrer sendte tilbud og koder i mappen `.data/`, og alt annet lagres på telefonen.
- **Ekte e-post og chat.** E-postene til kundene og svarene til kontoret lagres bare på telefonen.
- **Påminnelser.** Valget lagres, men selve varselet på telefonen er ikke laget.
- **Språk.** Bare norsk er oversatt.

## Personvern

- Alle kunder og numre i repoet er oppdiktet. Repoet er offentlig, så ikke legg inn ekte kundedata.
- Koden fra SMS-en lagres bare som hash med salt, og den sendes aldri tilbake til appen.
- Nøkkelen til LINK Mobility ligger bare på serveren, som en hemmelighet i Codespaces.

## Bruk av KI

Mye av koden, testene og dokumentasjonen er laget med hjelp av Claude (KI fra Anthropic), ut fra gruppens backlog og Figma-prototype. Endringene er testet og godkjent i pull requests før de ble merget. Bruken av KI skal oppgis i gruppens rapporter.

## Lisens

Prosjektet er laget fra Expo-malen, som har MIT-lisens (se `LICENSE`).
