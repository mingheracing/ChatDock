# Ondata 3.3 — Guida al primo avvio (onboarding)

Versione **0.12.0**. Questa ondata aggiunge la guida che accompagna il primo avvio di ChatDock,
senza obbligare a leggere il README e senza chiedere permessi o account.

## Obiettivo

Al primo avvio ChatDock apre una finestra propria con una guida in **sette passaggi**:

| Passo | Cosa mostra | Cosa può fare subito |
| --- | --- | --- |
| **Benvenuto** | Cos'è ChatDock, cosa non fa, quali permessi usa | — |
| **Twitch** | Campo **Canale Twitch** | Scrivere il nome e premere **Collega** |
| **YouTube** | Campo **Canale o link YouTube** e riquadro sul progetto Google Cloud | Collegare il canale o incollare il link |
| **TikTok** | Campo **Username TikTok** | Collegare lo username |
| **Prova** | Interruttore della **modalità demo** | Accendere la demo e vedere i messaggi finti nell'overlay |
| **Posizione** | Tabella delle scorciatoie globali | Spostare, ridimensionare e comandare l'overlay |
| **Fatto** | Riepilogo delle funzioni principali | Chiudere la guida |

Ogni passaggio:

- si può **saltare** con **Salta il passaggio**;
- si può **riaprire** cliccando la voce corrispondente nella colonna di sinistra;
- non blocca mai l'app: la guida è una finestra separata, l'overlay continua a funzionare.

La guida intera si chiude con la **X** in alto a destra, con **Esc** oppure con **Inizia a usare
ChatDock** nell'ultimo passo.

## Primo avvio e riapertura

- Al primo avvio (app installata o sviluppo, **tranne** lo smoke test) la guida compare da sola
  circa **1,2 secondi** dopo l'apertura dell'overlay, così l'utente la vede subito.
- La scelta viene salvata in `config.json` con `onboardingDone: true`: ai riavvii successivi la
  guida **non** si riapre da sola.
- Per rivederla: **Impostazioni › Generali › Guida al primo avvio › Rivedi la guida** oppure
  **tray › Guida al primo avvio…**.
- Anche gli utenti che avevano già una configurazione senza il campo vedono la guida **una volta**
  dopo l'aggiornamento (il campo mancante equivale a "non ancora vista").

## Permessi e privacy (spiegati nella guida)

Il passo **Benvenuto** dice chiaramente:

- ChatDock legge **solo chat pubbliche**, in **sola lettura**: non invia messaggi.
- Non servono **account, password o token** per Twitch, YouTube e TikTok.
- I messaggi restano **in memoria** e spariscono dopo il tempo scelto: nessuno storico su disco.
- **Nessuna telemetria**: l'app parla solo con i servizi delle chat e con GitHub per gli
  aggiornamenti.
- L'unico permesso di Windows è l'**avvio automatico**, se lo si accende in *Generali*.

## YouTube e il progetto Google Cloud

Il passo **YouTube** contiene il riquadro apribile **Serve un progetto Google Cloud?** con la
risposta: **no**. ChatDock non usa la Data API di YouTube e non richiede chiavi API: apre la pagina
pubblica del canale e legge la chat dal lettore della diretta. Il riquadro spiega anche il limite:
la via non è documentata da Google, quindi può cambiare o rompersi senza preavviso.

## Implementazione

- **Configurazione:** `AppSettings.onboardingDone: boolean` (default `false`) in
  `src/shared/types.ts`; `sanitizeSettings` e `ConfigStore.setOnboardingDone` in
  `src/main/config.ts`; il caricamento tratta un valore assente come `false`.
- **Finestra:** `WindowManager.showOnboarding()` / `closeOnboarding()` /
  `hasOnboarding()` / `getOnboardingWindow()` in `src/main/windows.ts`. Finestra senza bordo di
  **820×620 px**, centrata sullo schermo principale, non ridimensionabile, sempre sopra le altre,
  con preload e `contextIsolation`, `sandbox`, `nodeIntegration: false`.
- **Avvio automatico:** in `src/main/index.ts`, dopo l'avvio dei servizi, se
  `onboardingDone` è falso e non è lo smoke test, `showOnboarding()` viene chiamato dopo 1,2 s.
- **IPC:** `IPC.openOnboarding` e `IPC.completeOnboarding`; metodi `openOnboarding()` e
  `completeOnboarding()` nell'API tipizzata (preload + `ChatApi`). Il mittente è controllato come
  per tutte le altre finestre.
- **Completamento:** `completeOnboarding` salva `onboardingDone: true`, notifica le impostazioni e
  chiude la finestra. Riaprire la guida dalle impostazioni **non** azzera il flag.
- **Renderer:** `src/renderer/src/OnboardingApp.tsx`, caricato da `?window=onboarding` in
  `main.tsx`. Usa la stessa API delle impostazioni per collegare i canali e attivare la demo,
  quindi non esiste una seconda strada per la connessione.
- **Stile:** classi `.onboarding-*` in `styles.css`, tema scuro fisso come l'overlay e il
  messaggio di aggiornamento; accento ambra `#E3A857`, loghi reali di Twitch, YouTube e TikTok.

## Test

Smoke test (`npm.cmd run smoke`) con dati in una cartella separata:

- `onboardingOk`: la finestra si apre, ha **7 passaggi**, i titoli sono esattamente
  `Benvenuto in ChatDock`, `Collega Twitch`, `Collega YouTube`, `Collega TikTok`,
  `Prova con la demo`, `Posizione e scorciatoie`, `Tutto pronto`; dopo **Avanti** il passo
  successivo è attivo.
- `onboardingSaved`: dopo **Inizia a usare ChatDock** (chiamato via API nel test) il valore
  `onboardingDone` è `true` e la finestra è chiusa.
- `guideSectionOk`: in **Impostazioni › Generali** compaiono **Guida al primo avvio** e
  **Rivedi la guida**.
- Screenshot: `%TEMP%\streamchat-smoke-onboarding.png` (primo passo) e
  `%TEMP%\streamchat-smoke-onboarding-controls.png` (passo posizione e scorciatoie).

## Verifiche reali (0.12.0)

- Installer `ChatDock-0.12.0-Setup.exe` installato sopra la 0.11.9; smoke test sull'app
  installata `ok: true` con `onboardingOk`, `guideSectionOk`, `identityOk` e `updateOk`.
- Primo avvio con una cartella dati nuova (`--user-data-dir`): la finestra
  `index.html?window=onboarding` compare **da sola** con **Benvenuto in ChatDock** e 7 passaggi;
  screenshot `%TEMP%\opencode\onboarding-first-launch.png`.
- La configurazione reale in `%APPDATA%\ChatDock\config.json` **non** è stata toccata durante le
  prove: al primo avvio dell'app installata la guida compare e poi salva `onboardingDone: true`.
- Release `v0.12.0` pubblicata su GitHub con installer e `latest.yml`; il file
  `releases/latest/download/latest.yml` restituisce `version: 0.12.0` con la stessa SHA-512
  dell'installer locale.

## Limiti

- La guida è solo in italiano, come tutta l'interfaccia.
- I campi di Twitch, YouTube e TikTok usano le connessioni vere: senza Internet il collegamento
  mostra l'errore della piattaforma, ma la guida resta utilizzabile e si può saltare.
- La guida non è un tutorial interattivo sull'overlay: spiega le scorciatoie e lascia la finestra
  separata, così l'overlay resta visibile e cliccabile sotto.
- Il riquadro su Google Cloud spiega perché **non** serve un progetto; se in futuro si passerà alla
  Data API ufficiale, andrà aggiornato.
