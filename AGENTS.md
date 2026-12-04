# AGENTS.md — Progetto Chat Unificata

## Obiettivo

App desktop per Windows 11 (Electron + TypeScript) che mostra in una finestra sovrapposta trasparente le chat live di Twitch, YouTube e TikTok.

## Stato attuale

- **Fase 1: completata** (analisi documentazione, piano, rischi, decisioni).
- **Fase 2: completata e approvata** (base Electron, overlay demo, tray, impostazioni, installer NSIS).
- **Fase 3: completata e approvata** (overlay interattivo, click-through, ridimensionamento, scorciatoie globali, esclusione cattura, aspetto).
- **Fase 4: implementata, in attesa di prova reale e approvazione** (Twitch: chat anonima con il solo nome del canale, cancellazioni, badge, emote, Live/Offline, riconnessione).
- Versione attuale: **0.3.0** (Fase 4). L'app compila e lo smoke test è `ok: true`. La chat Twitch è stata provata con un canale reale; manca la prova nell'app installata dall'utente.
- Repository Git inizializzato; commit delle Fasi 1–3 e della revisione grafica 0.2.1 presenti.
- Git 2.56.1 e Node.js 26.14.0 LTS installati con winget.
- `npm` funziona come `npm.cmd` (le Execution Policy di PowerShell bloccano `npm.ps1`).
- Git non è sempre nel PATH delle shell non interattive: usare `C:\Program Files\Git\cmd\git.exe` se serve.

## Decisioni

- **Stack:** Electron + TypeScript + React, con Vite/electron-vite; installer con electron-builder (NSIS).
- **Installer:** `.exe` per-utente, senza privilegi di amministratore, non firmato (budget zero).
- **Twitch:** chat pubblica via IRC su WebSocket (`wss://irc-ws.chat.twitch.tv:443`) con utente anonimo `justinfan`; nessun login, token, Client ID o Client Secret.
- **Twitch:** solo il nome del canale in `config.json`; lettura in sola lettura; nessun dato personale salvato.
- **Twitch:** `CAP REQ :twitch.tv/tags twitch.tv/commands` per badge, colore, emote e cancellazioni; `PRIVMSG`, `CLEARCHAT`, `CLEARMSG`, `NOTICE`, `PING`, `RECONNECT`.
- **Twitch:** stato Live/Offline tramite endpoint pubblico `https://gql.twitch.tv/gql` con il Client ID pubblico del sito Twitch, interrogato circa ogni minuto; se non risponde la chat continua.
- **Twitch:** riconnessione con attesa crescente (1–60 s) e watchdog di 10 minuti.
- **YouTube:** OAuth desktop con PKCE e redirect loopback; scope `youtube.readonly`; `liveBroadcasts.list(mine=true)`; `liveChatMessages.streamList`; mai `search.list`.
- **YouTube:** progetto Google Cloud in **Personal mode** (solo account creatore, niente verifica, niente scadenza a 7 giorni).
- **TikTok:** `tiktok-live-connector` con solo username; firma tramite Euler Stream (piano gratuito); modulo isolato e disattivabile; licenza AGPL-3.0.
- **Sicurezza:** nessun token salvato; `contextIsolation: true`; `sandbox: true`; `nodeIntegration: false`; nessuna telemetria e nessun server proprio.
- **Overlay:** trasparente, sempre sopra, click-through, modalità modifica, scorciatoie globali, esclusione cattura schermo.
- **Dati:** configurazione JSON in `userData`; messaggi solo in memoria; nessuno storico.
- **Uso:** personale sul PC dell'utente; nessuna distribuzione pubblica in v1.
- **Nome:** "StreamChat Overlay" per file/installer; "Chat Unificata" nell'interfaccia.

## Implementazione Fase 2

- **Versioni:** Electron 45.6.1, electron-vite 6.0.0, Vite 8.4.1, React 19.3.1, TypeScript 7.0.2, electron-builder 26.18.0.
- **Finestre:** overlay e impostazioni create da `src/main/windows.ts`; chiusura = nascondi, l'app resta nella tray.
- **Overlay:** trasparente, `alwaysOnTop` livello `screen-saver`, nascosto dalla taskbar, posizione salvata in `config.json`; trascinamento tramite `-webkit-app-region: drag` sull'intestazione.
- **Impostazioni:** modalità demo, mostra/nascondi, reimposta posizione, avvio con Windows (solo app installata), cartella dati, informazioni.
- **Tray:** clic = mostra/nascondi; menu con modalità demo, impostazioni, esci.
- **Dati:** `%APPDATA%\Chat Unificata\config.json`; messaggi demo solo in memoria (max 100).
- **Sicurezza:** preload con API tipizzate, IPC con controllo del mittente, CSP nella build installata, permessi negati, navigazione esterna bloccata.
- **Test automatico:** `SMOKE_TEST=1` avvia l'app, verifica overlay e impostazioni, prova nascondi/mostra e (se installata) l'avvio con Windows; risultato in `%TEMP%\streamchat-smoke.json`.
- **Installer:** NSIS per-utente, non firmato; output in `release/`.

## Implementazione Fase 3

- **Overlay interattivo:** `WindowManager` gestisce due modalità. Normale = click-through (`setIgnoreMouseEvents(true, { forward: true })`, cioè `WS_EX_TRANSPARENT` su Windows); modifica = finestra interattiva con bordo viola, toolbar e otto maniglie.
- **Modalità modifica:** attivabile con `Ctrl+Alt+E`, tray o impostazioni. Non viene salvata: l'app riparte sempre in modalità normale. All'uscita l'overlay torna click-through.
- **Spostamento e ridimensionamento:** trascinamento dell'intestazione (`-webkit-app-region: drag`); ridimensionamento via maniglie nel renderer che calcolano i nuovi limiti e li inviano al main con `setOverlayBounds`. Limiti 280×220 – 1000×1400 px, salvati in `config.json`.
- **Scorciatoie globali** (`src/main/shortcuts.ts`, `globalShortcut`): `Ctrl+Alt+E` modifica, `Ctrl+Alt+H` mostra/nascondi, `Ctrl+Alt+S` impostazioni. Stato di registrazione esposto nelle impostazioni.
- **Aspetto:** `appearance` in configurazione con `backgroundOpacity` 0–100 (default 45), `fontSize` 12–24 (default 16), `messageDurationSeconds` 10–300 (default 60). Applicato al renderer tramite variabili CSS; i messaggi più vecchi vengono rimossi da un timer nel renderer.
- **Esclusione cattura:** `excludeFromCapture` chiama `win.setContentProtection()`; su Windows 10 2004+ corrisponde a `WDA_EXCLUDEFROMCAPTURE`.
- **Payload IPC:** `SettingsChangedPayload` = `{ settings, overlayVisible, editMode, shortcuts }`; ogni modifica notifica overlay e impostazioni.
- **Test automatico esteso:** verifica click-through reale (`GetWindowLongPtr`/`WS_EX_TRANSPARENT`), otto maniglie, trascinamento simulato della maniglia, ridimensionamento via IPC, scorciatoie globali con invio tasti reale (`keybd_event`), `isContentProtected`, aspetto calcolato, scadenza messaggi, avvio con Windows. Screenshot in `%TEMP%\streamchat-smoke.png`, `-edit.png`, `-settings.png`.
- **Installer:** `release/StreamChat-Overlay-0.2.1-Setup.exe`.

## Implementazione Fase 4

- **Moduli Twitch:** `src/main/twitch/irc.ts` (WebSocket IRC, parser, keepalive), `live.ts` (canale e Live/Offline), `mapper.ts` (messaggi → badge/emote), `service.ts` (orchestrazione, stato, riconnessione); `src/shared/twitch-channel.ts` normalizza il nome del canale.
- **Connessione anonima:** `wss://irc-ws.chat.twitch.tv:443`; `PASS SCHMOOPIIE`, `NICK justinfan<numero>`, `USER`, `CAP REQ :twitch.tv/tags twitch.tv/commands`, `JOIN #canale`. Nessun account e nessun token.
- **Chat:** messaggi con badge (AUTORE, MOD, VIP, SUB, FONDATORE, PARTNER, STAFF, ADMIN, PRIME, TURBO), colore autore, orario e parti testo/emote; emote da `https://static-cdn.jtvnw.net/emoticons/v2/<id>/default/dark/2.0`. Gli indici delle emote sono trattati come caratteri Unicode.
- **Cancellazioni:** `CLEARCHAT` senza utente svuota Twitch, `CLEARCHAT` con `target-user-id` rimuove un autore, `CLEARMSG` con `target-msg-id` rimuove un messaggio; il renderer riceve `chat:message-removed`.
- **Live/Offline:** query pubblica `user(login){id displayName stream{id}}` su `https://gql.twitch.tv/gql` con il Client ID pubblico del sito Twitch, ogni 60 secondi; un errore non blocca la chat.
- **Canale inesistente:** riconosciuto con la stessa query; l'app mostra un errore e non resta in attesa.
- **Demo:** attivando la demo la connessione Twitch viene sospesa senza cancellare il canale; disattivandola, se c'è un canale salvato, la connessione riparte.
- **Interfaccia:** scheda Twitch con campo **Canale Twitch**, Connetti/Riprova, Scollega e guida; stato Live/Twitch/Connessione…/Demo/Offline nell'overlay.
- **Sicurezza:** nessun token o segreto; CSP estesa a `https://static-cdn.jtvnw.net` per le emote; WebSocket e richieste di rete solo nel processo principale.
- **Smoke test:** usa una cartella dati separata (`%TEMP%\streamchat-smoke-userdata`) per non toccare la configurazione reale e partire dai valori predefiniti.
- **Test reali eseguiti:** connessione IRC al canale `pgl` con 25 messaggi in 20 secondi; mapper con riga IRC di esempio (badge, colore, due emote); canale inesistente; Live/Offline; URL emote `200 image/png`.
- **Da verificare:** prova nell'app installata con il canale scelto dall'utente.
- **Installer 0.3.0:** creato per la prova dell'utente.

## Revisione grafica 0.2.1

- Richiesta dell'utente: eliminare glow ed effetti visivi inutili; mostrare solo testo (autore, badge, orario, messaggio) e usare i **loghi reali** delle piattaforme.
- Rimossi: bagliori, ombre, gradienti, `backdrop-filter`, animazioni, avatar, barra colorata del messaggio, striscia piattaforme, piè di pagina, pallini decorativi.
- Aggiunto `src/renderer/src/components/PlatformIcon.tsx` con i loghi SVG di Twitch, YouTube e TikTok, colorati con `--platform-color`.
- Sfondo overlay nero puro con opacità regolabile; impostazioni appiattite (niente gradienti/ombre).
- Il test automatico verifica anche la presenza dei tre loghi (`data-platform`).

## Assunzioni (da confermare)

- Si legge la chat pubblica del canale scelto, anche se non è dell'utente.
- Un canale per piattaforma alla volta.
- L'utente creerà il progetto Google Cloud in Personal mode.
- L'utente creerà un account gratuito Euler Stream per TikTok.
- Interfaccia in italiano.

## Fasi

1. **Analisi e piano** — completata.
2. **Base e overlay demo** — completata e approvata: scaffold, finestra trasparente, tray, messaggi demo, impostazioni, installer.
3. **Overlay interattivo** — completata e approvata: modalità modifica, click-through, ridimensionamento, scorciatoie globali, persistenza, esclusione cattura, aspetto.
4. **Twitch** — implementata, in attesa di prova reale e approvazione: nome canale, chat anonima, cancellazioni, badge, emote native, live on/off, riconnessione.
5. **YouTube** — prossima: wizard Google Cloud Personal, OAuth PKCE, rinnovo token, scoperta live, `streamList`, controllo quota, riconnessione.
6. **TikTok** — chiave Euler, connessione con username, chat, live on/off, riconnessione, isolamento errori.
7. **Chat unificata ed emote** — timeline unica, deduplica, scomparsa messaggi, emote Twitch/7TV/BTTV/FFZ, emoji YouTube, prestazioni.
8. **Collaudo finale** — diagnostica, log senza segreti, demo mode, sicurezza, checklist finale, installer, README, tag v1.0.0.

## Regole di lavoro

- Una fase alla volta; fermarsi e chiedere approvazione dopo ogni fase.
- Non dichiarare funzionante nulla che non sia stato provato.
- Commit a fine fase; mai token, segreti, `.env` o chiavi API nel repository.
- Aggiornare `AGENTS.md` e `README.md` a ogni fase.
- Istruzioni manuali passo-passo, in italiano semplice.
- Budget zero.

## Comandi

```powershell
npm.cmd install
npm.cmd run dev
npm.cmd run typecheck
npm.cmd run build
npm.cmd run smoke
npm.cmd run dist
```

- `dev`: avvio con ricarica automatica.
- `smoke`: test automatico di avvio; risultato in `%TEMP%\streamchat-smoke.json`.
- `dist`: crea `release/StreamChat-Overlay-0.3.0-Setup.exe`.
- Nota: su questo PC usare `npm.cmd`, non `npm`, perché PowerShell blocca `npm.ps1`.
- Se `git` non è nel PATH: `& 'C:\Program Files\Git\cmd\git.exe' ...`.

## Limiti noti

- **YouTube:** quota 10.000 unità/giorno; `streamList` costa 5 unità e si chiude dopo circa 10 secondi. A 10 secondi di intervallo sono circa 5,5 ore/giorno; serve un controllo quota adattivo.
- **YouTube:** le emote personalizzate del canale non sono esposte dall'API; si possono mostrare solo le emoji Unicode.
- **TikTok:** API non ufficiale, dipendenza da Euler Stream, possibile rottura o cambio di limiti.
- **Giochi:** overlay non garantito su fullscreen esclusivo o giochi con anti-cheat.
- **Installer:** non firmato, quindi Windows SmartScreen mostrerà un avviso.

## Prossimo passo

**Prova reale di Twitch:** installare la 0.3.0, aprire **Impostazioni → Twitch**, scrivere il nome del canale (per esempio `iltuocanale`) e premere **Connetti**. Verificare che i messaggi compaiano nell'overlay. Dopo l'approvazione si passa alla Fase 5 (YouTube).
