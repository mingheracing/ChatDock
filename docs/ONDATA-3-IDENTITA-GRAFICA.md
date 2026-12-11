# Ondata 3 — Identità, grafica, distribuzione (versione 0.10.0)

L’Ondata 3 è divisa in quattro parti: **3.1** nome e logo, **3.2** grafica e sezioni delle
impostazioni, **3.3** guida al primo avvio, **3.4** aggiornamenti da Internet e firma del codice.
Questo documento raccoglie le scelte fatte e i test eseguiti per ogni parte.

## 3.1 Nome e logo

### Cosa è stato chiesto

- Proporre **3 nomi** e **3 direzioni** per il logo, con una breve descrizione, e lasciare la scelta.
- Controllare online che il nome non sia già un marchio o un’app molto nota e che non somigli a
  Twitch, YouTube o TikTok.
- Creare logo e icone in tutte le dimensioni necessarie (barra delle icone, finestra, installer) e
  aggiornare il nome ovunque: app, installer, titoli, README.

### Nomi proposti e verifica online

| Nome | Esito della ricerca | Scelta |
| --- | --- | --- |
| **Spiraglio** | Nessun software con questo nome; parola comune italiana. | Proposto, scartato dall’utente |
| **ControLuce** | Nessun software con questo nome; parola comune italiana. | Proposto, scartato dall’utente |
| **Feritoia** | Nessun software con questo nome; parola comune italiana. | Proposto, scartato dall’utente |
| **ChatDock** | Nome già usato: **chatdock.app** è un multichat per streamer quasi identico al nostro; esistono anche chatdock.io, chatdock.online e chatdock.0n3sec.com (chatbot per creator). | **Scelto dall’utente** |

**Rischio accettato consapevolmente.** L’utente è stato informato che *ChatDock* è già il nome di
un servizio molto simile e che quindi possono nascere confusione nelle ricerche e problemi di
marchio. Ha comunque scelto questo nome. Per ridurre l’ambiguità il nome esteso mostrato
nell’interfaccia è **ChatDock - MultiChat Overlay** e il nome dell’installer è
`ChatDock-<versione>-Setup.exe`. Se in futuro servisse un nome libero, la sostituzione è
centralizzata in `src/shared/constants.ts`.

### Direzioni di logo proposte

1. **Fessura di luce** — quadrato scuro con una sottile lama diagonale di luce calda. Scelta.
2. **Due chat che si incontrano** — due fumetti che si toccano, uno per piattaforma. Scartata.
3. **Dock** — una barra orizzontale con tre tacche colorate. Scartata.

### Logo scelto: Fessura di luce

- **Forma:** quadrato nero `#0B0B0C` con bordo `#232326` e angoli arrotondati.
- **Segno:** fessura diagonale di luce ambra, da `#BE7A33` a `#F4CD89`, con un filo centrale
  `#FFE9CC`; la luce si dissolve alle due estremità, senza bagliori esterni.
- **Stile:** piatto, nessun gradiente di sfondo, nessuna ombra. Il colore d’accento dell’interfaccia
  (`#E3A857`) è derivato da questa luce.
- **Generazione:** `scripts/generate-icon.ps1` disegna il logo da zero a ogni dimensione (non
  ridimensiona un’immagine grande), così a 16 px la fessura resta leggibile.

File prodotti:

| File | Uso |
| --- | --- |
| `build/icon.ico` | Icona dell’installer e del collegamento (16, 24, 32, 48, 64, 128, 256 px) |
| `build/icon-{16,24,32,48,64,128,256}.png` | Icone singole per controlli e documentazione |
| `build/icon.png` | Icona 512 px usata da `electron-builder` |
| `resources/icon.png` | Icona della finestra delle impostazioni |
| `resources/tray.png` | Icona 32 px della tray |
| `resources/logo.png`, `resources/logo.svg` | Logo per README e documentazione |

### Nome aggiornato ovunque

- `src/shared/constants.ts`: `APP_NAME = 'ChatDock'`, `APP_FULL_NAME = 'ChatDock - MultiChat Overlay'`,
  `APP_VERSION = '0.10.0'` e `LEGACY_APP_NAMES = ['Chat Unificata']`.
- `src/main/index.ts`: `app.setName('ChatDock')`, titolo delle finestre e **migrazione della cartella
  dati** da `%APPDATA%\Chat Unificata` a `%APPDATA%\ChatDock` (copia di `config.json` al primo avvio,
  una sola volta; disattivata durante il test automatico).
- `src/main/windows.ts`, `src/main/tray.ts`: titoli, tooltip e icona 32 px.
- `src/main/twitch/emotes.ts`: User-Agent `ChatDock/0.10.0` verso 7TV, BetterTTV e FrankerFaceZ.
- `src/renderer/index.html`, `OverlayApp.tsx`, `ActivityApp.tsx`, `SettingsApp.tsx`: titoli e testi.
- `package.json` (`name: chatdock`, `version: 0.10.0`), `electron-builder.yml`
  (`productName: ChatDock`, `artifactName: ChatDock-${version}-Setup.${ext}`, `shortcutName: ChatDock`).
- `appId` resta **`com.streamchat.overlay`**: cambiarlo avrebbe fatto convivere due installazioni e
  avrebbe rotto gli aggiornamenti automatici.

### Test eseguiti

- `npm.cmd run typecheck` e `npm.cmd run build`: superati.
- `npm.cmd run smoke`: **`ok: true`** con il nuovo controllo `identityOk`:
  - nome dell’app **ChatDock**;
  - icona della finestra **512×512**, icona della tray **32×32**;
  - titolo dell’overlay che contiene **ChatDock**;
  - nome esteso **ChatDock - MultiChat Overlay** visibile nelle impostazioni.
- Controllo visivo dello screenshot `%TEMP%\streamchat-smoke-settings.png`: intestazione
  `CHATDOCK - MULTICHAT OVERLAY` e versione `v0.10.0`.
- Controllo visivo delle icone 512, 32 e 16 px: la fessura resta riconoscibile a tutte le dimensioni.

### Installer

- `npm.cmd run dist` produce `release/ChatDock-0.10.0-Setup.exe`.
- Poiché cambia il nome del prodotto, la nuova versione si installa in una cartella diversa dalla
  0.9.0: la vecchia **StreamChat Overlay** va disinstallata a mano dalle impostazioni di Windows.
  I dati non si perdono: al primo avvio la configurazione viene copiata nella nuova cartella.
