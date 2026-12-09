# DVLive smoke tests

Richiedono Bash, curl, jq e un token DV Live valido. Le operazioni SDK richiedono
una Edge Function DVLive attiva; lo smoke `add-vote` chiama direttamente DV Live.
Seguono la struttura degli smoke test di `atom`: uno script per mode, helper comune,
variabili locali in ogni script, URL e stato HTTP stampati, risposta JSON verificata.

La configurazione condivisa degli smoke è in `script/config.json`, escluso da Git.
Non serve `export` e gli smoke non leggono `frontend/.env`. Per un nuovo checkout:

```sh
cp script/config.example.json script/config.json
```

Compilare i campi stringa del JSON: App ID, secret e ambiente SmartUser,
username/email e password del test, bearer DV Live e `SHOW_VOTE_UUID`.
`SUPABASE_URL` e `SUPABASE_ANON_KEY` sono opzionali; lasciare la chiave vuota
per il rilevamento locale automatico. `DVLIVE_ENV` opzionale seleziona DEV/STAG/PROD
per lo smoke add-vote diretto (default STAG).

`smoke-config.sh` legge solo le chiavi riconosciute con jq, senza eseguire il
contenuto del JSON. Conserva i caratteri speciali dei secret.
I valori condivisi del JSON prevalgono sui default degli script.
Per add-vote usare `DVLIVE_API_TOKEN_DEV`, `DVLIVE_API_TOKEN_STAG` e
`DVLIVE_API_TOKEN_PROD`: viene letto solo il token dell’ambiente selezionato,
senza fallback alle vecchie chiavi `DVLIVE_BEARER_TOKEN` o `DVLIVE_API_TOKEN`.
Ogni test mantiene i parametri specifici nel blocco locale: `CHOICE_UUID`,
`EMAIL`, `PHONE` e i campi del body. Gli smoke voter ottengono automaticamente
il JWT tramite login SmartUser e `bolt-auth-proxy.syncUser`.
Poi eseguire dalla root del repository:

```sh
./script/smoke-get-show-vote.sh
./script/smoke-get-show-vote-choice.sh
./script/smoke-get-voter.sh
./script/smoke-get-voter-point-history.sh
./script/smoke-catalog.sh
```

## Chiamare la Edge Function con un votante di test

Imposta `USER_REF` in `script/config.json` sulla reference del votante. Lo smoke
legge `APP_JWT_SECRET` da `supabase/.env` se la variabile d'ambiente è assente
o vuota. Il caricamento automatico richiede Node.js 20.12 o successivo.
Usa il valore configurato per la Edge Function nell'ambiente di test. Lo smoke
firma un JWT HS256 valido per cinque minuti, inserisce `USER_REF` nel claim
`absolute_reference` e salta il login SmartUser.

```sh
bash script/smoke-get-voter.sh
```

La stessa modalità vale per `getShowVote`, `getShowVoteChoice`, `createVoter`
e `castVote`. Un `APP_JWT` già disponibile ha la precedenza. Se passi solo
`USER_REF` e manca il secret, lo smoke termina prima della chiamata.

## Recuperare un token SmartUser

Il file locale `test-support/.npmrc`, escluso da Git, configura il registry e il token npm
come in Bravigo. Configurarlo prima di installare le dipendenze dell'helper (Node.js >=18):

```sh
npm install --prefix test-support
```

Configurare in `script/config.json` `EXPO_PUBLIC_SMARTUSER_APP_ID`,
`EXPO_PUBLIC_SMARTUSER_SECRET`, `EXPO_PUBLIC_SMARTUSER_ENV`, `SMART_USER_USERNAME`
e `SMART_USER_PASSWORD`. Poi eseguire:

```sh
bash script/smoke-smartuser-token.sh
```

Questo smoke esegue il setup SmartUser, poi sempre il login username/password
con `loginWithEmail()`, e stampa il token `N_…` restituito da
`getUserToken()`. Non chiama DV Live e non recupera email o telefono.
Se setup o login falliscono, oppure il token dopo il login non è `N_…`, termina con errore.
Gli smoke dei cinque comandi inviano l'app JWT in `Authorization`. Nel flusso
SmartUser eseguono il login e poi `syncUser` con il token N e `service_slug`
(default `dvlive`). La Edge Function ricava l’identità da `absolute_reference`
nel JWT verificato, anche in
`app_metadata`. Il token API DVLive è nel secret server `DVLIVE_API_TOKEN_DEV`, `DVLIVE_API_TOKEN_STAG` o `DVLIVE_API_TOKEN_PROD`, selezionato da `DVLIVE_ENV`;
gli smoke dei comandi non inviano `bearer-token`. Le risposte usano l’envelope
`{ ok, data }`; le verifiche dei campi operano su `data`.

Per verificare solo autenticazione e JWT, senza modificare voter:

```sh
bash script/smoke-bolt-auth-proxy.sh
```

Configurare `EXPO_PUBLIC_SERVICE_SLUG=dvlive` in `script/config.json` e avviare
entrambe le edge con `supabase functions serve --env-file supabase/.env`.
Le credenziali privilegiate SmartUser restano in `supabase/.env`, con prefisso
`DVLIVE_SMART_USER_`; il frontend/smoke usa le proprie credenziali pubbliche.
Gli smoke token/signup separati restano disponibili per diagnosticare SmartUser.

## Creare un utente SmartUser

Configurare App ID, secret, ambiente, `SMART_USER_USERNAME` (email del nuovo utente)
e `SMART_USER_PASSWORD` in `script/config.json`.
Non occorre eseguire `export`. Dopo aver installato le dipendenze come sopra:

```sh
bash script/smoke-smartuser-signup.sh
```

Il test esegue `setup → signupWithEmail → getUserToken` e
stampa il token `N_…` per la diagnosi separata di SmartUser.
Crea un utente reale nell'ambiente selezionato: usare un'email nuova.
Se il signup fallisce (per esempio utente già esistente), termina senza tentare il login.
Per un utente già creato, usare `smoke-smartuser-token.sh`.

Per verificare l'helper senza credenziali né chiamate reali:

```sh
node --test test-support/smartuser.test.mjs
```

| Script | Mode | Controllo |
| --- | --- | --- |
| `smoke-get-show-vote.sh` | `getShowVote` | Nome, fuso orario IANA, date, round opzionale, riepiloghi `rounds.currentRound` e `rounds.nextRound`, array `candidates` |
| `smoke-get-show-vote-choice.sh` | `getShowVoteChoice` | UUID, show, nome, stato, ordine, saldo, punti rimanenti e date del round (oppure `round: null`) |
| `smoke-get-voter.sh` | `getVoter` | Riferimento, punti, stato antifrode e saldo |
| `smoke-get-voter-point-history.sh` | `getVoterPointHistory` | Storico punti accreditati (`additional` / `purchased`) |
| `smoke-create-voter.sh` | `createVoter` | HTTP 201 ed esito registrazione |
| `smoke-add-vote.sh` | DV Live diretto, senza Supabase | HTTP 201 ed esito accredito |
| `smoke-cast-vote.sh` | `castVote` | HTTP 201 ed esito voto |
| `smoke-smartuser-signup.sh` | Setup, signup e login SmartUser | Crea utente con email/password e stampa il token `N_…` |
| `smoke-smartuser-token.sh` | Setup e login SmartUser | Stampa il token `N_…` da copiare manualmente |
| `smoke-catalog.sh` | Assente o non valida | Catalogo completo, descrizioni in inglese e parametri richiesti |

Le mode rimangono nei parametri URL. Le operazioni GET non inviano un body;
le operazioni POST inviano JSON. Le risposte dell'API DV Live rimangono inalterate,
senza introdurre l'envelope `ok` di Atom. HTTP inatteso, errore di trasporto o risposta
non valida terminano con exit code 1. Con `OUT_FILE` il JSON viene salvato nel file
indicato, sostituendolo se esiste; altrimenti viene stampato.

## Configurazione locale

| Variabile | Default / utilizzo |
| --- | --- |
| `SUPABASE_URL` | `http://127.0.0.1:54321` |
| `SUPABASE_ANON_KEY` | Ambiente, poi `supabase status -o json`, poi chiave demo locale |
| `REPO_ROOT` | Root del repository, usata per `supabase status` e per individuare `supabase/.env` |
| `DVLIVE_API_TOKEN_<ambiente>` | DEV, STAG o PROD, selezionato da `DVLIVE_ENV`; solo per add-vote diretto, senza prefisso Bearer |
| `SHOW_VOTE_UUID` | `00000000-0000-4000-8000-000000000001` (esempio del runner) |
| `CHOICE_UUID` | `22222222-2222-4222-8222-222222222201` (esempio del runner) |
| `USER_REF` | In `script/config.json`, reference da inserire nel JWT di test o da passare direttamente ad add-vote |
| `APP_JWT_SECRET` | Secret di firma dell'ambiente di test, letto dalla variabile d'ambiente o da `supabase/.env` |
| `APP_JWT` | App JWT già emesso da usare con la Edge Function |
| `OUT_FILE` | Opzionale: esporta la risposta JSON |
| `EXPECTED_STATUS` | Opzionale per POST: 201 per tutte le operazioni POST |

Sostituire gli identificativi di esempio con risorse esistenti nell'ambiente scelto.
Il catalogo viene restituito con HTTP 200 se `mode` manca o il parser dell'SDK non
la riconosce. Include descrizioni in inglese e parametri richiesti; lo smoke test
verifica il caso senza mode e i valori non validi `unknown` e `__proto__`.
Il catalogo non richiede il token DV Live. L'autenticazione del gateway dipende
da `verify_jwt` nel progetto Supabase; gli script inviano comunque gli header Supabase.
Per progetti remoti inserire URL e chiave Supabase in `script/config.json`.

Quando la verifica JWT del gateway è abilitata, usare un JWT accettato dal progetto,
per esempio una chiave anon JWT legacy. Le nuove chiavi publishable non sono JWT.
La variabile server obbligatoria in `supabase/.env` è `DVLIVE_ENV=DEV`, `DVLIVE_ENV=STAG` oppure
`DVLIVE_ENV=PROD`, caricata passando `--env-file supabase/.env` a
`supabase functions serve`. L'SDK configura il base URL: `DEV` usa
`https://dev-webshow-engine.dv-live.com`, `STAG` usa `https://stag-webshow-engine.dv-live.com`, `PROD` usa `https://webshow-engine.dv-live.com`. Il token DV Live resta
nei secret server per i cinque comandi; solo add-vote legge il token dalla configurazione degli smoke.
Il file `script/config.json` è dedicato agli smoke e indipendente dalla configurazione Expo.

## Operazioni POST

Questi script modificano i dati.
Usare uno show di test attivo e un nuovo `USER_REF`;
per un flusso completo impostare lo stesso riferimento nei blocchi locali dei tre
script ed eseguirli nell'ordine seguente:

```sh
./script/smoke-create-voter.sh
./script/smoke-add-vote.sh
./script/smoke-cast-vote.sh
```

`createVoter` accetta `EMAIL` e `PHONE` opzionali. Se è disponibile solo l’email,
impostare `EMAIL` e lasciare `PHONE` vuota: il campo `phone` viene omesso dal JSON.
Questi campi sono dati del voter e non credenziali per il login SmartUser.
`smoke-add-vote.sh` è indipendente da Supabase e dall’SDK, ma legge lo stesso
`script/config.json` per `DVLIVE_API_TOKEN_<ambiente>`, `SHOW_VOTE_UUID` e l’eventuale
`DVLIVE_ENV`. `USER_REF`, `NB_POINTS` e `ADDITIONAL_VOTE_TYPE` restano nel
blocco locale dello smoke, senza `export`.
Invia con curl `POST /show-vote/{showVoteUuid}/voter/{userRef}/add-vote`, con body
`{ "additionalVoteType": "VIDEO", "nbPoints": 1 }` e header
`Authorization: Bearer <token DV Live>`. Non usa chiavi né header Supabase.
`DEV` usa `https://dev-webshow-engine.dv-live.com`; `STAG` usa `https://stag-webshow-engine.dv-live.com`; `PROD` usa
`https://webshow-engine.dv-live.com`. `USER_REF` è una absolute reference, mai un token N.
Questa operazione è disponibile anche nel runner con `npm run addVote`
(vedi [configurazione](../runner/README.md)); non è esposta nel catalogo SDK/Edge Function.
`castVote` invia un voto per `CHOICE_UUID`; `VOTES` permette di passare un array JSON:

```sh
# Impostare VOTES nel blocco locale di smoke-cast-vote.sh, poi eseguire:
./script/smoke-cast-vote.sh
```

I campi antifrode opzionali sono `SESSION_TOKEN`, `PHONE_FINGER_PRINT`, `IP`,
`USER_AGENT` e `UNIQ_SUBSCRIPTION_ID`.

## Esecuzione dei test

Eseguire gli smoke test singolarmente: le operazioni SDK usano una Edge Function
locale o remota attiva; `smoke-add-vote.sh` chiama direttamente DV Live. Configurare URL, token e identificativi come
indicato sopra. Gli script effettuano chiamate reali; quelli POST modificano i dati.

Gli status POST predefiniti sono `201`, come nell'OpenAPI; `EXPECTED_STATUS` permette
di testarli anche contro ambienti che restituiscono uno status differente.

I test dell'SDK rimangono separati e usano risposte HTTP simulate:

```sh
npm ci --prefix supabase/functions/_shared/dvlive-sdk
npm --prefix supabase/functions/_shared/dvlive-sdk run check
npm --prefix supabase/functions/_shared/dvlive-sdk test
```

Per abilitare il logger dell’SDK nella Edge Function, impostare in `supabase/.env`
`DVLIVE_LOG_ENABLE=TRUE` e `DVLIVE_LOG_LEVEL=WARNING`, `INFO` o `DEBUG`.
Se assenti, i default sono `FALSE` e `WARNING`: nessun log viene emesso.
I log si vedono nel terminale Supabase o nei log della funzione pubblicata,
non nell’output curl degli smoke. Riavviare `supabase functions serve` dopo la modifica.

Verifiche automatiche (HTTP simulato) del proxy originale e dei JWT:

```sh
npm ci --prefix test-support
npm --prefix test-support run check
npm --prefix test-support test
```

`getShowVoteChoice` usa `absolute_reference` del JWT verificato per recuperare saldo e punti del votante. Le date `round.startDay` e `round.endDay` provengono dallo show del partecipante; senza round, `round` è `null`. Il votante deve esistere per quello show; un errore in una delle tre chiamate upstream fa fallire lo smoke test. Non serve passare `userRef` nella query.
