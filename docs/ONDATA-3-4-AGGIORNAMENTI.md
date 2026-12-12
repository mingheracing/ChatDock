# Ondata 3.4 - Aggiornamenti da Internet e firma del codice (versione 0.11.7)

L’Ondata 3.4 aggiunge gli **aggiornamenti automatici** e spiega il tema della **firma del codice**.
L’onboarding (3.3) resta rimandato a dopo.

## Cosa è stato chiesto

- L’app controlla gli aggiornamenti **all’avvio** e **ogni tanto**, scarica in modo sicuro e
  **propone di installare al riavvio**; l’utente può rifiutare.
- Usare una soluzione **gratuita** (per esempio GitHub Releases con `electron-updater`) e spiegare
  passo passo cosa configurare.
- Spiegare chiaramente la **firma del codice**: senza firma Windows mostra “app non riconosciuta”;
  descrivere le opzioni gratuite e a pagamento e le conseguenze, **senza scegliere per l’utente**.
- **Nessun dato personale inviato**: solo il controllo della versione.

## Come funziona

| Momento | Cosa succede |
| --- | --- |
| Avvio dell’app installata | Dopo 15 secondi parte il primo controllo, in sottofondo |
| App aperta a lungo | Controllo ogni **4 ore** |
| Nuova versione trovata | Il download parte da solo e la finestra **Informazioni** mostra l’avanzamento |
| Download finito | Compare una **piccola finestra “Aggiornamento pronto”** con **Riavvia e installa** e **Più tardi**; in più, se le notifiche di Windows sono attive, arriva anche l’avviso “ChatDock: aggiornamento pronto” |
| Clic sull’avviso di Windows | Si aprono le impostazioni direttamente su **Informazioni**, con il pulsante **Riavvia e installa** |
| Menu della tray | Finché l’aggiornamento è pronto c’è la voce **Aggiornamento X pronto · Installa…** (apre le impostazioni) |
| **Riavvia e installa** | L’app si chiude, l’installer lavora **senza finestre** e ChatDock riparte aggiornata |
| **Più tardi** | Non installa nulla: chiudere l’app non installa niente; il pulsante **Installa ora** resta disponibile |
| Controllo manuale | **Impostazioni → Informazioni → Aggiornamenti → Cerca aggiornamenti** |
| Sviluppo (`npm run dev`) | Aggiornamenti spenti: nessuna richiesta di rete |
| Repository non ancora configurato | Aggiornamenti spenti, con il messaggio “mancano il repository GitHub pubblico” |

Gli stati mostrati nel riquadro **Aggiornamenti** sono: **Pronto**, **Controllo…**, **Download…**,
**percentuale**, **Da installare**, **Aggiornato**, **Non riuscito**, **Non attivi**. In caso di
errore l’app continua a funzionare normalmente e riprova al controllo successivo.

### L’avviso “aggiornamento pronto”

Quando il download finisce l’app apre **una piccola finestra dell’app** in basso a destra
(460 × 272 px, sempre sopra le altre) con il titolo **Aggiornamento pronto**, la versione scaricata
e due pulsanti:

- **Riavvia e installa**: l’app si chiude, l’installer lavora senza finestre e ChatDock riparte
  aggiornata;
- **Più tardi**: la finestra si chiude e non installa nulla (`Esc` fa la stessa cosa).

La finestra compare **una sola volta per versione** a ogni avvio dell’app e non interrompe le chat:
gli overlay continuano a funzionare. Le impostazioni e i canali collegati restano.

Perché una finestra dell’app e non solo una notifica di Windows: le notifiche possono essere
**disattivate** a livello di sistema o per singola app, e in quel caso l’avviso non si vedrebbe mai.
Sul PC di prova le notifiche di Windows risultano infatti disattivate
(`HKCU\Software\Microsoft\Windows\CurrentVersion\PushNotifications` → `ToastEnabled = 0`): la
finestra dell’app funziona comunque.

In più, quando le notifiche di Windows sono attive, arriva anche l’avviso **“ChatDock: aggiornamento
pronto”** (una sola volta per versione); cliccandolo si aprono le impostazioni su **Informazioni**.
Lo stesso promemoria resta nel **menu della tray** (“Aggiornamento X pronto · Installa…”) e nel
suggerimento dell’icona, finché non si installa o si sceglie **Più tardi**. In sviluppo e durante i
test automatici né la finestra né la notifica vengono mostrate.

Il download è **completo**, non differenziale: questa scelta evita l’identificativo casuale di
staging usato da `electron-updater` per i download parziali, quindi al server arrivano solo due
richieste: il file della versione (`latest.yml`) e l’installer. Il prezzo è scaricare ogni volta
circa 119 MB invece di pochi megabyte.

### Pulizia della cache

Ogni download lascia l’installer in `%LOCALAPPDATA%\chatdock-updater`. All’avvio l’app cancella gli
installer delle versioni **già installate** (confronto dei numeri di versione nel nome del file):
in questo modo non restano circa 119 MB per ogni aggiornamento. Se un file è ancora in uso, viene
rimosso al riavvio successivo.

## Privacy

- Le uniche richieste sono **HTTPS verso GitHub**: `latest.yml` (l’elenco della versione) e, se c’è
  una versione nuova, il file `ChatDock-<versione>-Setup.exe`.
- **Nessun dato personale** viene inviato e **nessuna telemetria** è presente: niente nome, niente
  canali, niente cronologia, niente identificativi. Come per qualunque sito, GitHub vede
  l’indirizzo IP della connessione e la data della richiesta.
- La configurazione (`%APPDATA%\ChatDock\config.json`) **non viene toccata** dall’aggiornamento:
  canali collegati, posizioni, dimensioni, aspetti e scorciatoie restano come sono.
- Il controllo della versione **non** richiede un account GitHub né una chiave: il repository è
  pubblico e in sola lettura.
- Non viene salvato alcun token nel repository o nei file dell’app.

## Attivazione passo passo (solo browser)

Serve un account GitHub gratuito e un repository **pubblico**. Non si installa nulla sul PC.

> **Stato attuale: già fatto.** Il repository `https://github.com/mingheracing/ChatDock` esiste ed è
> pubblico, e la release **0.11.7** è pubblicata con installer e `latest.yml`. I passaggi seguenti
> restano scritti per memoria, nel caso si debba rifare tutto da zero o cambiare account.

### 1. Creare l’account e il repository

1. Aprire `https://github.com` e scegliere **Sign up**. Servono un’email, una password e un nome
   utente; GitHub chiede di verificare l’email.
2. Dopo l’accesso, in alto a destra premere **+** → **New repository**.
3. **Repository name:** `ChatDock`.
4. Selezionare **Public** (con un repository privato l’app non può leggere le release).
5. Non serve aggiungere README, licenza o `.gitignore`: premere **Create repository**.
6. Comunicare allo sviluppatore **solo il nome utente GitHub**. La password non serve mai.

### 2. Inserire il nome utente nel progetto

Il nome del repository è già `ChatDock`; va cambiato solo il proprietario in **due punti**:

- `src/shared/constants.ts` → `UPDATE_REPO.owner` (e `UPDATE_REPO_PLACEHOLDER_OWNER` sparisce o
  resta come promemoria, ma il confronto deve risultare falso);
- `electron-builder.yml` → `publish.owner`.

Nel progetto attuale i due valori sono già impostati su **`mingheracing`** / **`ChatDock`**
(`https://github.com/mingheracing/ChatDock`). Poi si ricompila con `npm.cmd run dist`. Il file
`release/latest.yml` e `release/win-unpacked/resources/app-update.yml` devono riportare il nome
utente corretto.

> Finché `owner` vale `YOUR-GITHUB-NAME` l’app **non contatta Internet** e nella sezione
> Informazioni scrive che gli aggiornamenti non sono ancora attivi. È una protezione voluta: così
> non si generano errori inutili prima che il repository esista. Se in futuro cambia il nome utente
> o il repository, si aggiornano gli stessi due punti e si ricompila.

### 3. Pubblicare la prima release

1. Aprire il repository **https://github.com/mingheracing/ChatDock**.
2. A destra scegliere **Releases** → **Draft a new release**.
3. **Choose a tag:** scrivere `v0.11.0` e confermare **Create new tag on publish**.
4. **Release title:** `ChatDock 0.11.0`.
5. **Describe this release:** due righe in italiano su cosa cambia (facoltativo).
6. In **Attach binaries** caricare i due file presi dalla cartella `release`:
   - `ChatDock-0.11.0-Setup.exe` (l’installer, circa 119 MB);
   - `latest.yml` (l’elenco con versione, dimensione e impronta SHA-512 del file).
7. Premere **Publish release**.

Il file `ChatDock-0.11.0-Setup.exe.blockmap` **non serve**: il download differenziale è disattivato.
`latest.yml` e installer devono venire dalla **stessa compilazione**, altrimenti l’impronta non
corrisponde e l’aggiornamento viene rifiutato per sicurezza.

### 4. Le versioni successive

Per ogni nuova versione:

1. aumentare `version` in `package.json` (per esempio `0.11.1`) e `APP_VERSION` in
   `src/shared/constants.ts`;
2. `npm.cmd run dist`;
3. creare una nuova release con tag `v0.11.1` e caricare il nuovo `Setup.exe` e il nuovo
   `latest.yml`.

L’app installata trova la release, scarica e propone il riavvio. Le versioni precedenti alla prima
release configurata vanno installate a mano una volta: da lì in poi l’aggiornamento è automatico.

### In alternativa: aggiornare a mano

Si può sempre aprire **Releases**, scaricare `ChatDock-<versione>-Setup.exe` e installarlo sopra la
versione esistente. Canali e impostazioni restano: vivono in `%APPDATA%\ChatDock`, che l’installer
non cancella.

## Firma del codice

Windows SmartScreen mostra un avviso quando un programma **non ha una firma riconosciuta** o non ha
ancora “reputazione”. Con l’installer attuale l’avviso è normale: si sceglie **Ulteriori
informazioni** e poi **Esegui comunque**.

La firma del codice è un certificato emesso da un’autorità riconosciuta che lega il file a un
nome. Non cambia il funzionamento dell’app né gli aggiornamenti: cambia **come Windows presenta il
programma** e quanto è facile distribuirlo ad altre persone.

### Opzioni gratuite

| Opzione | Costo | Cosa comporta |
| --- | --- | --- |
| **Nessuna firma** (situazione attuale) | 0 € | SmartScreen mostra “Windows ha protetto il PC”; bisogna passare da **Ulteriori informazioni → Esegui comunque**. L’aggiornamento automatico funziona lo stesso: `electron-updater` controlla l’impronta SHA-512, non la firma. |
| **Certificato autofirmato** | 0 € | Windows non si fida di un certificato creato in casa: l’avviso resta identico. Utile solo su PC controllati, dove il certificato viene installato a mano. Non serve per distribuire. |
| **Firma gratuita per progetti open source** (per esempio SignPath.io) | 0 € | Disponibile solo se il codice è pubblico e rispetta le condizioni del servizio; richiede di pubblicare il progetto. ChatDock al momento **non** è open source, quindi questa strada non è percorribile senza cambiare licenza. |
| **Azure Trusted Signing** (Microsoft) | Indicativamente ~10 USD/mese | Servizio di firma gestito da Microsoft, con verifica dell’identità; disponibilità e requisiti dipendono dal Paese e dal tipo di account. Da verificare sul sito Microsoft, i prezzi cambiano. |

### Opzioni a pagamento (certificati tradizionali)

| Opzione | Costo indicativo | Cosa comporta |
| --- | --- | --- |
| **Certificato OV** (Organization Validation) da un’autorità di certificazione | ~200–400 €/anno | Firma riconosciuta; SmartScreen smette di avvisare man mano che il file viene scaricato da più persone (la reputazione si costruisce). Richiede un’identità verificata e, oggi, un token hardware o un servizio cloud per la chiave. Da rinnovare ogni anno. |
| **Certificato EV** (Extended Validation) | ~300–600 €/anno | Firma riconosciuta con reputazione immediata presso SmartScreen; richiede anch’esso token hardware o servizio cloud, verifica più approfondita e rinnovo annuale. |

**Conseguenze pratiche**

- Con la firma, chi scarica l’installer non vede l’avviso “app non riconosciuta” (o lo vede solo
  finché la reputazione non è sufficiente, nel caso OV).
- Ogni build va firmata: se si dimentica, quella versione torna a mostrare l’avviso.
- La firma **non** è richiesta per far funzionare gli aggiornamenti automatici, e non protegge da
  un sito che distribuisce un installer manomesso: per quello conta l’impronta SHA-512 in
  `latest.yml`.
- Con budget zero la scelta naturale è **restare senza firma** e spiegare l’avviso nel README, come
  già avviene. **La decisione resta all’utente**: nessuna opzione è stata attivata.

## Test eseguiti

- Controllo TypeScript e compilazione: superati.
- Test automatico in sviluppo: `ok: true`, con `updateOk` vero; lo stato è **disabled** e
  `checkForUpdates()` non fa partire nessuna richiesta (in sviluppo gli aggiornamenti sono spenti).
- **Prova completa con un finto server locale** (per non dipendere da GitHub): `latest.yml` con
  versione 99.0.0 e un installer di prova, serviti da `http://127.0.0.1:8765`. Risultato:
  `checking-for-update` → `update-available 99.0.0` → `download-progress 100` →
  `update-downloaded 99.0.0`. Il server ha ricevuto solo `latest.yml` e il file dell’installer: con
  il download differenziale disattivato **non** vengono chieste le `.blockmap` e **non** viene
  generato l’identificativo di staging.
- **Avviso e collegamento alla sezione giusta:** lo smoke test riapre le impostazioni con
  `openSettings('about')` e verifica che la voce attiva sia **Informazioni** (`updateSectionOk`).
- **Release reale su GitHub:** repository pubblico `https://github.com/mingheracing/ChatDock`, creato
  con GitHub CLI. È stata pubblicata la versione **0.11.7** con `ChatDock-0.11.7-Setup.exe`
  (124.300.932 byte) e `latest.yml`; l’impronta SHA-512 scaricata da GitHub è **identica** a quella
  locale.
- **Aggiornamento reale provato tre volte** (0.11.2 → 0.11.3, 0.11.4 → 0.11.6, 0.11.6 → 0.11.7):
  stati osservati `idle` → `checking` → `available` → `downloading` (con percentuali reali) →
  `downloaded`. Con la 0.11.7 il clic su **Riavvia e installa** ha chiuso l’app, installato la nuova
  versione **senza finestre** e riaperto ChatDock: la versione installata è passata a 0.11.7 e la
  cache `%LOCALAPPDATA%\chatdock-updater` è rimasta vuota.
- **Finestra “Aggiornamento pronto” verificata** con il debugger di Chromium
  (`--remote-debugging-port`): tra le finestre dell’app compare
  `index.html?window=update`; lo screenshot mostra il riquadro in basso a destra con il testo
  “ChatDock 0.11.7 è pronta.” e i pulsanti **Più tardi** e **Riavvia e installa**.
- **Notifiche di Windows:** sul PC di prova risultano disattivate a livello di sistema, quindi la
  notifica di Windows non è stata vista; per questo l’avviso principale è la finestra dell’app.
- **Configurazione conservata:** dopo gli aggiornamenti `%APPDATA%\ChatDock\config.json` è intatto
  (data di modifica invariata, overlay e assegnazioni delle chat presenti).
- **App installata 0.11.7**: smoke test `ok: true` con `updateOk`, `updateSectionOk` e `identityOk`
  veri.

## Limiti

- Gli aggiornamenti funzionano solo nell’**app installata**: non in `npm run dev` né in una copia
  avviata da cartella.
- Serve un repository **pubblico**; con un repository privato GitHub non restituisce `latest.yml`
  senza autenticazione.
- Il numero di versione deve **aumentare**: `0.11.0` → `0.11.1` → `0.11.2`. La stessa versione non
  viene riproposta.
- Senza Internet il controllo fallisce senza disturbare l’uso; si può riprovare da **Cerca
  aggiornamenti** o installare a mano.
- Il download è completo (~119 MB) per scelta di privacy.
- GitHub ha limiti di richieste per indirizzo IP non autenticato; con l’uso personale non sono un
  problema.
- Se il repository viene rinominato o spostato, vanno aggiornati `UPDATE_REPO` e
  `electron-builder.yml` e serve una nuova build.
- L’installer resta **non firmato**: SmartScreen avvisa. Vedi la sezione sulla firma.
- L’avviso è una **finestra dell’app**: se l’utente la chiude con **Più tardi**, resta comunque la
  voce della tray e il pulsante in **Informazioni**.
- Se le notifiche di Windows sono disattivate, arriva solo la finestra dell’app: è voluto, così
  l’avviso non si perde.

## File toccati

| File | Cosa contiene |
| --- | --- |
| `src/main/updater.ts` | `UpdateManager`: controllo all’avvio e ogni 4 ore, eventi, download, installazione, stati, pulizia della cache |
| `src/main/windows.ts` | apertura delle impostazioni su una sezione precisa (`openSettings('about')`) e **finestra “Aggiornamento pronto”** |
| `src/main/tray.ts` | voce **Aggiornamento X pronto · Installa…** e suggerimento dell’icona |
| `src/main/index.ts` | creazione dell’updater, invio degli stati alle finestre, **avviso di Windows** cliccabile, apertura della finestra di aggiornamento, `stop()` all’uscita |
| `src/main/ipc.ts` | `updates:get-state`, `updates:check`, `updates:install`, `updates:hide-prompt` con controllo del mittente |
| `src/preload/index.ts` | `getUpdateState`, `checkForUpdates`, `installUpdate`, `hideUpdatePrompt`, `onUpdateState` |
| `src/shared/types.ts` | `UpdatePhase`, `UpdateState`, metodi di `ChatApi` |
| `src/shared/constants.ts` | `APP_VERSION` 0.11.7, `UPDATER_CACHE_DIR`, `IPC.getUpdateState`/`checkForUpdates`/`installUpdate`/`hideUpdatePrompt`/`updateState`, `UPDATE_REPO` |
| `src/renderer/src/UpdatePromptApp.tsx` | finestra **Aggiornamento pronto** con i pulsanti **Riavvia e installa** e **Più tardi** |
| `src/renderer/src/SettingsApp.tsx` | riquadro **Aggiornamenti** in **Informazioni**: stato, versione, avanzamento, pulsanti |
| `src/renderer/src/styles.css` | barra di avanzamento del download |
| `electron-builder.yml` | `publish` GitHub, `artifactName`, generazione di `latest.yml` |
| `package.json` | dipendenza `electron-updater` 6.8.11, script `release:github` |
| `src/main/smoke.ts` | controllo `updateOk` e testi della sezione **Aggiornamenti** |
