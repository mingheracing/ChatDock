# AGENTS.md — Progetto ChatDock

## Obiettivo

App desktop per Windows 11 (Electron + TypeScript) che mostra in una finestra sovrapposta trasparente le chat live di Twitch, YouTube e TikTok.

## Stato attuale

- **Fase 1: completata** (analisi documentazione, piano, rischi, decisioni).
- **Fase 2: completata e approvata** (base Electron, overlay demo, tray, impostazioni, installer NSIS).
- **Fase 3: completata e approvata** (overlay interattivo, click-through, ridimensionamento, scorciatoie globali, esclusione cattura, aspetto).
- **Fase 4: completata e approvata** (Twitch: chat anonima con il solo nome del canale, cancellazioni, badge, emote, Live/Offline, riconnessione). Provata dall'utente nell'app installata.
- **Fase 5: completata e approvata** (YouTube: chat pubblica con il solo nome del canale, emoji, badge, cancellazioni, Live/Offline, riconnessione). Provata dall'utente nell'app installata.
- **Fase 6: completata e approvata** (TikTok: chat pubblica con il solo username, badge, cancellazioni, Live/Offline, riconnessione, isolamento errori). Provata dall'utente nell'app installata.
- **Fase 7: completata** (chat unificata, emote 7TV/BetterTTV/FrankerFaceZ, correzione YouTube con più dirette). Installer 0.6.0 creato e installato.
- **Ondata 1 delle modifiche: completata e approvata** (overlay trasparente o finestra nera ricordata al riavvio, occhio e X separati, testo fino a 56 px, icona del canale nella chat condivisa Twitch). Installer 0.7.1 creato e installato; demo della chat condivisa resa ricorrente dopo la prova dell'utente.
- **Ondata 2.1 delle modifiche: completata e approvata** (chat separate in 2 o 3 overlay indipendenti, ciascuno con posizione, dimensione, modalità e aspetto propri). Smoke test `ok: true`; installer 0.8.0.
- **Ondata 2.2 delle modifiche: completata e approvata** (activity feed Twitch separato con sub, rinnovi, regali, raid e bit; finestra propria trasparente/finestra nera, `Ctrl+Alt+A`, scheda impostazioni, demo e test automatici). Smoke test `ok: true`; installer 0.9.0 creato, installato e verificato.
- **Ondata 3.1 delle modifiche: completata** (nome **ChatDock**, logo "Fessura di luce", icone 16-512 px e tray, installer `ChatDock-0.10.0-Setup.exe`, migrazione della cartella dati). Smoke test `ok: true` con `identityOk`.
- **Ondata 3.2 delle modifiche: completata e approvata** (impostazioni con barra laterale in 7 sezioni a gruppi, tema scuro/chiaro/come Windows, anteprima dal vivo, lingua, un set di icone, niente viola; modalità finestra ripulita dal viola, `Ctrl+Alt+E` esteso al feed attività, sezione **Feed attività**, **Connetti**/**Scollega** rosso, icona della chat condivisa in *Chat*). Smoke test `ok: true` con `settingsUiOk`, `activityEditOnOk` e `activityEditOffOk`. Rifinitura 3.2.1 completata, installata e approvata.
- **Ondata 3.4 delle modifiche: completata** (aggiornamenti automatici da GitHub Releases con `electron-updater` 6.8.11; repository pubblico `mingheracing/ChatDock`; controllo all'avvio e ogni 4 ore, download in sottofondo senza dati personali, **finestra "Aggiornamento pronto"** con **Riavvia e installa**/**Più tardi**, notifica di Windows in più, installazione silenziosa, pulizia della cache, guida passo passo e spiegazione della firma del codice). Smoke test `ok: true` con `updateOk`; **aggiornamento reale provato tre volte** da GitHub fino alla 0.11.7. Flusso finale **su richiesta**: avviso **Aggiornamento disponibile** con **Installa**/**Non ora**, download solo dopo il "sì".
- **Ondata 3.3 delle modifiche: completata** (guida al primo avvio in 7 passaggi: benvenuto, Twitch, YouTube, TikTok, demo, posizione e scorciatoie, riepilogo; ogni passaggio saltabile, riapertura da **Impostazioni › Generali** e dalla tray, flag `onboardingDone`). Smoke test `ok: true` con `onboardingOk` e `guideSectionOk`; screenshot `%TEMP%\streamchat-smoke-onboarding*.png`.
- **Ondata 3.5 delle modifiche: completata** (impostazioni minimali: via **Come funziona** e le descrizioni ridondanti, un solo pulsante **Connetti**/**Scollega** per piattaforma, YouTube su una riga, **Messaggi sempre visibili** e **Eventi sempre visibili** con durata 0, via l'avviso "Il canale non è in diretta"). Smoke test `ok: true` con `neverExpires`; installer `ChatDock-0.12.2-Setup.exe`.
- **Ondata 3.6 delle modifiche: completata** (feed attività anche per YouTube e TikTok: Super Chat, Super Sticker, nuovi membri e abbonamenti regalati da YouTube; regali e abbonamenti Super Fan da TikTok; eventi raggruppati per piattaforma nelle impostazioni). Smoke test `ok: true` con `activityPlatformsOk`; installer `ChatDock-0.13.0-Setup.exe`.
- **Ondata 3.7 delle modifiche: completata** (controllo aggiornamenti da solo a ogni apertura, prima di mostrare le finestre, con popup centrato **Aggiornamento disponibile**; l'app resta ferma finché non si risponde; nuova impostazione **Overlay trasparenti all'avvio** attiva per predefinito). Smoke test `ok: true` con `startTransparentOk`; prova completa con finto server locale; installer `ChatDock-0.14.0-Setup.exe`.
- **Ondata 3.8 delle modifiche: completata** (menu a sei sezioni con **Aspetto della chat** dentro **Chat**; scorciatoie personalizzabili con cattura dei tasti, controllo dei doppioni e **Ripristina predefinite**; feed attività in **2 o 3 finestre indipendenti** con piattaforme, posizione, dimensione, modalità, aspetto e numero eventi propri). Smoke test `ok: true` con `settingsUiOk`, `activitySplitOk`, `activitySplitFilterOk`, `activitySettingsUiOk` e le prove sulle scorciatoie; migrazione della vecchia configurazione verificata.
- **Collaudo finale: completato (versione 1.0.0)** (log locale con rotazione a 1 MB e rimozione di chiavi/token; scheda **Diagnostica** in **Informazioni** con **Apri cartella log** e **Copia diagnostica**; revisione sicurezza; checklist finale; installer `ChatDock-1.0.0-Setup.exe`; release v1.0.0). Smoke test `ok: true` con `diagnosticsOk`; dettagli in `docs/COLLAUDO-FINALE.md`.
- **Ondata 4 — design Lamborghini: completata (versione 1.1.0)** (design scelto da `voltagent/awesome-design-md` per la vicinanza cromatica: nero assoluto `#000000`, pannelli `#181818`/`#202020`, oro `#FFC000` come unico accento, titoli e pulsanti maiuscoli con spaziatura ampia, angoli netti, pulsanti ghost/primari; `DESIGN.md` e `DESIGN-LICENSE.md` nella radice; tema chiaro adattato; testi di `smoke.ts` confrontati senza distinzione di maiuscole). Typecheck pulito; smoke test `ok: true`; installer `ChatDock-1.1.0-Setup.exe`; dettagli in `docs/ONDATA-4-DESIGN-LAMBORGHINI.md`.
- **Ondata 5 — Finestra normale ed Edit Mode: completata (versione 1.2.0)** (i 4 quadrati visibili rimossi; bordo Edit Mode 2 px `#494949`; vecchia “Finestra nera” rinominata **Edit Mode**; nuova **Finestra** normale per ogni overlay e feed attivo con frame nativo Windows, non sempre sopra le altre, X che chiude solo quella finestra; nuova scorciatoia `window` = `Ctrl+Alt+W`; `popupBounds` salvati; test `editVisualOk`, `popupOk`, `activityPopupOk`, `settingsPopupOk`). Dettagli in `docs/ONDATA-5-FINESTRA-EDIT-MODE.md`.
- Versione attuale: **1.2.0** (Fase 7 + Ondata 1 + Ondata 2.1 + Ondata 2.2 + Ondata 3.1 + Ondata 3.2 + Ondata 3.4 + Ondata 3.3 + Ondata 3.5 + Ondata 3.6 + Ondata 3.7 + Ondata 3.8 + collaudo finale + Ondata 4 design + Ondata 5 Finestra/Edit Mode).
- Repository Git inizializzato; commit delle Fasi 1–6 e della revisione grafica 0.2.1 presenti.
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
- **YouTube:** nessun login Google e nessuna chiave API personale: solo il nome del canale. L'app apre la pagina pubblica `/live` del canale ed estrae `ytInitialData`/`ytInitialPlayerResponse`, la chiave web pubblica (`INNERTUBE_API_KEY`) e il token della chat; poi legge i nuovi messaggi dall'endpoint `youtubei/v1/live_chat/get_live_chat`.
- **YouTube:** è un endpoint **non ufficiale**: può cambiare o rompersi; la documentazione deve dirlo chiaramente. Un solo canale alla volta, sola lettura.
- **TikTok:** `tiktok-live-connector` 2.5.0 con solo username; firma tramite Euler Stream (piano gratuito, nessuna chiave necessaria nell'uso normale); modulo isolato e disattivabile; licenza AGPL-3.0.
- **TikTok:** API non ufficiale, ESM-only; usare `TikTokLiveConnection`, `WebcastEvent`, `ControlEvent`, `UserOfflineError`; i dati chat sono il proto v3 grezzo (`data.content`, `data.user.displayId`, `data.common.createTime`, `data.common.msgId`).
- **Sicurezza:** nessun token salvato; `contextIsolation: true`; `sandbox: true`; `nodeIntegration: false`; nessuna telemetria e nessun server proprio.
- **Overlay multipli:** tre slot fissi (`overlays` in configurazione) con id 1–3. Ogni slot ha le piattaforme assegnate, la modalità (`transparent`/`window`), posizione e dimensione, e l'aspetto (opacità, testo, durata). Una piattaforma sta in un solo overlay; tutte le piattaforme sono sempre assegnate (predefinito: Overlay 1). Gli overlay senza piattaforme non hanno finestra e vengono distrutti. `Ctrl+Alt+E` cambia modalità a tutti; `Ctrl+Alt+1/2/3` mostra/nasconde un singolo overlay.
- **Feed attività:** finestre separate da `overlays`, controllate da `activity` in configurazione (`enabled`, `activities`). `activities` è sempre un array di tre slot (`ActivitySlot`: `id` 1–3, `platforms`, `mode`, `bounds`, `appearance`, `maxEvents`, `events`). Una piattaforma sta in una sola finestra; le finestre senza piattaforme non vengono create. Gli eventi arrivano da tutte le piattaforme: Twitch (`sub`, `resub`, `subgift`, `raid`, `bits`), YouTube (`superchat`, `member`, `membergift`) e TikTok (`gift`, `subTiktok`). Non è assegnabile alle chat. Modalità trasparente/finestra nera, click-through, posizione, aspetto, massimo eventi e tipi propri per ogni finestra; `Ctrl+Alt+A` e voci nella tray per finestra; `Ctrl+Alt+E` cambia modalità alle chat e a tutte le finestre del feed. I follow non arrivano con la connessione anonima di Twitch.
- **Impostazioni:** sei sezioni in barra laterale: **Collegamenti**, **Chat** (con **Aspetto della chat** e anteprima), **Feed attività**, **Scorciatoie**, **Generali** (tema, lingua, avvio con Windows, avvio trasparente, esclusione cattura, guida), **Informazioni**.
- **Scorciatoie personalizzabili:** `ShortcutMap` salvato in configurazione con i valori predefiniti in `src/shared/shortcuts.ts`; cambio con registrazione di prova, rifiuto di combinazioni già usate o non registrabili, `resetShortcuts` per tornare ai default. Richiedono Ctrl, Alt o Shift più un tasto.
- **Aggiornamenti all'avvio:** controllo automatico a ogni apertura (`checkAtStartup`, timeout 6 s) prima di mostrare overlay e impostazioni; se c'è una versione nuova compare solo il popup centrato con **Installa**/**Non ora** e l'app aspetta; download solo dopo il “sì”; `startTransparent` (predefinito `true`) applica la trasparenza all'avvio solo in memoria.
- **Eventi Twitch:** gli `USERNOTICE` arrivano davvero anche con l'utente anonimo `justinfan` (sub, resub, subgift, submysterygift, raid); i bit arrivano nei `PRIVMSG` con il tag `bits`. Gli eventi sono rari: i test automatici usano righe IRC di esempio.
- **Dati:** configurazione JSON in `userData`; messaggi solo in memoria; nessuno storico.
- **Log e diagnostica:** log locale in `%APPDATA%\ChatDock\logs\chatdock.log`, rotazione a 1 MB (tiene `chatdock-old.log`), nessun invio esterno. `sanitizeLogText` sostituisce con `[omesso]` valori di `key=`, `token=`, `authorization=`, `cookie=`, `signature=`, `sig=`, `Bearer …` e `Cookie: …`. **Copia diagnostica** mette negli appunti versioni, modalità di overlay/feed, stato connessioni, scorciatoie, fase aggiornamenti e ultime 60 righe del log: **senza nomi dei canali** e senza segreti. **Apri cartella log** mostra il file in Esplora file. Il file di log non contiene dati personali oltre a quello che l’utente sceglie di copiare.
- **Uso:** personale sul PC dell'utente; nessuna distribuzione pubblica in v1.
- **Nome:** **ChatDock** per file/installer/titoli, nome esteso **ChatDock - MultiChat Overlay** nell'interfaccia. La vecchia dicitura "Chat Unificata" resta solo in `LEGACY_APP_NAMES` per importare la configurazione.
- **Design (Ondata 4):** design system **Lamborghini** da `voltagent/awesome-design-md`, salvato come `DESIGN.md` (licenza MIT in `DESIGN-LICENSE.md`), scelto perché cromaticamente il più vicino: unico accento oro su tela nera. Token scuri: `--bg #000000`, `--bg-panel #181818`, `--surface #202020`, `--surface-2 #2a2a2a`, `--border #2a2a2a`, `--border-strong #494949`, `--text #ffffff`, `--muted #969696`, `--dim #7d7d7d`, `--accent #ffc000`, `--accent-strong #917300`, `--accent-ink #000000`, `--ghost rgba(255,255,255,0.5)`. Titoli, etichette, nav, segmenti e pulsanti in maiuscolo con `letter-spacing` ampio; angoli 0 px (solo toggle a pillola, puntini e avatar rotondi); pulsanti secondari ghost con bordo bianco al 50%, primari oro pieni con testo nero; campi neri con bordo Graphite; nessun gradiente/ombra. LamboType non è incluso (font proprietario): fallback `Segoe UI Variable Display, Segoe UI, Roboto, Helvetica Neue, Arial`. Il tema chiaro è un adattamento (fondo `#f8f8f8`, oro scuro `#917300`). I colori delle piattaforme, i badge e il logo “Fessura di luce” restano invariati. In `smoke.ts` i confronti sui testi dell'interfaccia usano `containsText` (case-insensitive) perché `innerText` riflette `text-transform: uppercase`.
- **Nome, rischio accettato:** la ricerca online ha mostrato che **chatdock.app** è un multichat per streamer quasi identico all'app (oltre a chatdock.io, chatdock.online e chatdock.0n3sec.com come chatbot). L'utente è stato avvisato ed ha scelto comunque **ChatDock**. Il nome è centralizzato in `src/shared/constants.ts`, quindi si può cambiare con una sola modifica.
- **Finestra normale (Ondata 5):** una Finestra nativa per ogni overlay e feed attivo (`popupWindow`, `activityPopupWindow`), URL `?window=popup&overlay=N` / `?window=popup&activity=N`, frame di sistema (`frame: true`, `alwaysOnTop: false`, ridimensionabile/minimizzabile/massimizzabile/tutto schermo), niente intestazione/toolbar/maniglie finte nel renderer; la X di sistema distrugge solo quella Finestra (l’overlay/feed e la tray restano), riapribile con `Ctrl+Alt+W`, tray o **Apri Finestra** nelle impostazioni. `popupBounds` salvati per slot (predefiniti 420×640 chat, 380×440 feed, sanitizzati 280–3840 × 220–2160); la Finestra parte chiusa e i vecchi `mode: 'window'` restano Edit Mode.
- **Edit Mode (Ondata 5):** la vecchia **Finestra nera** si chiama **Edit Mode**; niente quadrati visibili (rimossi i `::after`), bordi/angoli invisibili da 14 px/6 px restano trascinabili; bordo 2 px `#494949`. `Ctrl+Alt+E` resta trasparente ↔ Edit Mode (chat + feed); `Ctrl+Alt+W` (azione `window`, modificabile) mostra/nasconde tutte le Finestre: apre tutte quelle attive se nessuna è aperta, altrimenti le nasconde.
- **Logo:** direzione **“Fessura di luce”**, scelta dall'utente. Quadrato nero `#0B0B0C`, bordo `#232326`, fessura diagonale ambra `#BE7A33` → `#F4CD89` con filo `#FFE9CC`, luce che si dissolve alle estremità, stile piatto. Colore d'accento UI derivato: `#E3A857`. Nomi/direzioni scartati: Spiraglio, ControLuce, Feritoia; “due fumetti” e “dock a tre tacche”.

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
- **Prova nell'app installata:** completata e approvata dall'utente.
- **Installer 0.3.0:** creato e installato (`release/StreamChat-Overlay-0.3.0-Setup.exe`).

## Implementazione Fase 5

- **Moduli YouTube:** `src/main/youtube/parse.ts` (lettura dei JSON nella pagina), `live.ts` (pagina `/live`, diretta, chiave web, token chat), `chat.ts` (endpoint InnerTube `get_live_chat`), `mapper.ts` (messaggi → badge/emoji/cancellazioni), `service.ts` (orchestrazione, polling, stato, riconnessione); `src/shared/youtube-channel.ts` normalizza nome, handle, URL e `UC...`.
- **Ricerca diretta:** apertura di `https://www.youtube.com/<canale>/live?hl=en`; la diretta è riconosciuta da `videoDetails.isLive` oppure `microformat…liveBroadcastDetails.isLiveNow`.
- **Lettura chat:** token estratto da `ytInitialData → … → liveChatRenderer → continuations → reloadContinuationData → continuation`; invio a `https://www.youtube.com/youtubei/v1/live_chat/get_live_chat?key=<INNERTUBE_API_KEY>`. Intervallo tra 2 e 15 secondi in base a `timeoutMs` restituito da YouTube.
- **Header richiesti:** user agent browser, `Accept-Language`, `Cookie: CONSENT=YES+cb; SOCS=CAI`, `Origin`, `Referer`, `X-Youtube-Client-Name: 1`, `X-Youtube-Client-Version`.
- **Messaggi:** autore, colore ARGB, badge AUTORE/MOD/VIP/VERIFICATO/SUB/FONDATORE/MEMBRO, testo ed emoji Unicode come immagini `https://fonts.gstatic.com`.
- **Cancellazioni:** `markChatItemAsDeletedAction`, `removeChatItemAction`, `markChatItemsByAuthorAsDeletedAction`, `removeChatItemByAuthorAction`; il renderer riceve `chat:message-removed`.
- **Live/Offline:** controllo della pagina ogni 60 secondi; canale offline = stato `connected` in attesa; diretta avviata = chat aperta; diretta finita = chat YouTube svuotata; canale inesistente = `error`; live senza chat = messaggio “chat non disponibile”.
- **Riconnessione:** attese crescenti 1–60 s; se il token scade l'app riapre la pagina della diretta e ne ottiene uno nuovo.
- **Messaggi vecchi:** alla prima lettura YouTube restituisce anche messaggi precedenti; vengono scartati quelli più vecchi di 2 minuti.
- **Interfaccia:** scheda YouTube con campo **Canale YouTube**, Connetti/Riprova/Riconnetti, Scollega YouTube e guida; stato YouTube nell'overlay; logo YouTube rosso (`#d92d20`).
- **Sicurezza:** nessun token o segreto; CSP estesa a `https://fonts.gstatic.com` per le emoji; richieste di rete solo nel processo principale.
- **Test reali eseguiti:** `@SkyNews` live con 17 messaggi; `@LofiGirl` live con 59 messaggi ed emoji; `@MrBeast` offline; canale inesistente; mapper con badge e cancellazioni; app completa con messaggi nell'overlay e scollegamento.
- **Installer 0.4.0:** creato e installato (`release/StreamChat-Overlay-0.4.0-Setup.exe`).

## Implementazione Fase 6

- **Moduli TikTok:** `src/shared/tiktok-username.ts` (normalizzazione username/URL), `src/main/tiktok/mapper.ts` (messaggi, badge, cancellazioni), `src/main/tiktok/service.ts` (connessione, stato, attesa Live, riconnessione, demo).
- **Libreria:** `tiktok-live-connector` 2.5.0, ESM-only, licenza AGPL-3.0; `externalizeDepsPlugin()` lascia la dipendenza fuori dal bundle e Electron 45 (Node 24) la carica con `require`.
- **Connessione:** `new TikTokLiveConnection(username, { processInitialData: false, enableExtendedGiftInfo: false })`; eventi `WebcastEvent.CHAT`, `IM_DELETE`, `STREAM_END`; `ControlEvent.CONNECTED`, `DISCONNECTED`, `ERROR`; `fetchIsLive()` per lo stato.
- **Messaggi:** `data.content`, `data.user.displayId`/`nickname`, `data.user.id`, `data.common.createTime` (secondi convertiti in millisecondi), `data.common.msgId`.
- **Badge:** da `userIdentity.isModeratorOfAnchor` (MOD), `isAnchor` (AUTORE), `user.verified` (VERIFICATO), `isSubscriberOfAnchor`/`subscribeInfo.isSubscribe` (SUB), `fansClub.data.clubName` (FAN); massimo tre.
- **Cancellazioni:** `IM_DELETE` con `deleteMsgIds` e `deleteUserIds`; il renderer riceve `chat:message-removed`.
- **Live/Offline:** se offline si resta in `connected` con messaggio di attesa e si ricontrolla ogni 60 secondi; `STREAM_END` svuota la chat TikTok; canale non raggiungibile per tre controlli = `error`.
- **Riconnessione:** attese crescenti 1–60 secondi; messaggi più vecchi di 2 minuti scartati all'apertura.
- **Interfaccia:** scheda TikTok con campo **Username TikTok**, Connetti/Riprova/Riconnetti, Scollega TikTok e guida; stato TikTok nell'overlay; logo TikTok ciano (`#14c8c2`).
- **Sicurezza:** nessun token o cookie TikTok salvato; rete solo nel processo principale; CSP invariata.
- **Test reali eseguiti:** normalizzazione con 8 casi; mapper con badge e cancellazioni; `tv_asahi_news` live con connessione senza chiave, messaggi convertiti e mostrati nell'overlay, stato `connected`/`live`; scollegamento.
- **Smoke test:** nuovo controllo TikTok (stato iniziale, username non valido, scheda e campo); test live opzionale con `SMOKE_TIKTOK_LIVE=1` e `SMOKE_TIKTOK_LIVE_CHANNEL`.
- **Installer 0.5.0:** creato e installato (`release/StreamChat-Overlay-0.5.0-Setup.exe`). Fase 6 approvata dall'utente.

## Implementazione Fase 7

- **Timeline unica:** tutti i messaggi convergono nell'overlay con ID prefissati (`twitch-`, `youtube-`, `tiktok-`); la deduplica usa l'ID, quindi un messaggio non compare due volte. I messaggi scompaiono dopo il tempo scelto e restano solo in memoria (max 100).
- **Prestazioni:** `MessageItem` è avvolto in `memo`; il renderer limita i messaggi disegnati e rimuove quelli scaduti.
- **Emote di terze parti:** `src/main/twitch/emotes.ts` carica emote globali e del canale da 7TV, BetterTTV e FrankerFaceZ in parallelo, con timeout 8 s, cache in memoria 30 minuti e User-Agent `StreamChatOverlay/0.6.0`. In caso di errore restituisce una mappa vuota.
- **Identificatore canale:** `TwitchChannelInfo.id` è ottenuto dalla query pubblica già usata per Live/Offline e serve per le emote del canale.
- **Applicazione:** `applyThirdPartyEmotes` sostituisce solo parole intere nelle parti di testo; le emote native di Twitch restano invariate; le emote del canale prevalgono sulle globali.
- **Attesa iniziale:** il servizio Twitch attende le emote al massimo `INITIAL_EMOTE_WAIT_MS = 1500` e le aggiorna in background, senza bloccare la chat.
- **CSP:** `img-src` estesa a `https://cdn.7tv.app`, `https://cdn.betterttv.net`, `https://cdn.frankerfacez.com`.
- **YouTube con più dirette:** `src/shared/youtube-channel.ts` accetta canali e link `watch?v=`, `youtu.be`, `/live/` e `/shorts/`, li salva come `https://www.youtube.com/watch?v=<id>` e unisce fino a `MAX_YOUTUBE_SOURCES = 4` fonti separate da riga nuova, virgola o punto e virgola, eliminando i duplicati.
- **Scoperta delle dirette del canale:** `src/main/youtube/discover.ts` legge la scheda Live (`/<canale>/streams`), estrae da `ytInitialData` i `lockupViewModel` (formato attuale) e i `videoRenderer` (formato precedente) con etichetta `LIVE`, e restituisce fino a 4 identificatori. Se la scheda non elenca nulla, il lettore del canale prova `/live`.
- **Lettura YouTube multipla:** `YouTubeReader` gestisce una singola diretta; `YouTubeChannelReader` gestisce un canale con più dirette, creando un `YouTubeReader` per ogni diretta attiva e ricontrollando la scheda Live ogni 60 secondi. `YouTubeService` crea il lettore adatto in base alla fonte (link diretto o canale) e mantiene stato e riconnessione indipendenti per ogni fonte.
- **Recupero token chat:** `resolveChat` prova la pagina aperta, poi `watch?v=<video>`, poi la chat popout `live_chat?is_popout=1&v=<video>`; risolve il caso in cui `/live` non contiene la chat.
- **Cancellazioni YouTube:** `ChatMessage.source` identifica la diretta; `chatStore.removeByAuthor(platform, authorId, source)` cancella i messaggi di un autore solo nella diretta in cui è avvenuta la moderazione.
- **Interfaccia:** il campo YouTube è una casella multiriga **Canale o link YouTube**: con `@nomecanale` collega tutte le dirette attive del canale (fino a 4), con i link sceglie dirette specifiche. `Invio` va a capo, `Ctrl+Invio` collega; lo stato mostra `N dirette · Live/Offline`.
- **Smoke test:** controllo deterministico `youtubeSourcesOk` (canale + due link, duplicati rimossi), test live opzionale `SMOKE_YOUTUBE_MULTI=1` (due link) e `SMOKE_YOUTUBE_CHANNEL=@LofiGirl` (canale con più dirette, almeno 2 chat attive nell'overlay), con risultati in `youtubeMultiTest` e `youtubeChannelTest`.
- **Verifiche reali:** 819 emote per `montanablack88`; 6 messaggi su 8 con emote di terze parti; URL emote `200 image/webp`; chat del link diretto `4t4AQ15yj1M` con 65 messaggi nella prima pagina; fallback popout verificato con pagine reali.
- **Scoperta reale delle dirette:** `@LofiGirl` → 4 dirette, `@ChillhopMusic` → 3, `@NASA` → 2, `@MrBeast` → 0; messaggi ricevuti da più dirette dello stesso canale con la fonte corretta.
- **Prova multi-diretta reale:** con `SMOKE_YOUTUBE_MULTI=1` e due dirette attive (`gCNeDWCI0vo`, `HvZt-nh9sGg`) i messaggi di entrambe sono comparsi nell'overlay con la fonte corretta.
- **Installer 0.6.0:** creato (`release/StreamChat-Overlay-0.6.0-Setup.exe`) e installato; lo smoke test dell'app installata riporta `ok: true` e versione 0.6.0.

## Implementazione Ondata 1 (MODIFICHE.md, versione 0.7.1)

- **Due modalità dell'overlay:** `overlayMode` in configurazione vale `'transparent'` (predefinito) o `'window'`. Trasparente = nessun bordo, sfondo con l'opacità scelta, click-through, nascosto dalla barra delle applicazioni. Finestra = sfondo nero pieno, bordo, pulsanti, maniglie e intestazione; visibile nella barra delle applicazioni; i clic restano sull'overlay.
- **Memoria della modalità:** il valore viene salvato in `config.json` da `WindowManager.setEditMode` e riletto all'avvio, quindi al riavvio l'app riparte nella modalità scelta.
- **Occhio barrato:** non nasconde più l'overlay; riporta alla modalità trasparente ed è lo stesso comando di `Ctrl+Alt+E`. Pulsante dell'occhio, voce della tray e scorciatoia mostrano sempre lo stesso stato.
- **X:** nuovo pulsante **Chiudi overlay** in alto a destra nella modalità finestra; chiude solo l'overlay, l'app resta nella tray e si riapre con `Ctrl+Alt+H` o dalla tray.
- **Finestra nera reale:** lo sfondo è pieno (`#000000`), il renderer aggiunge `.overlay-stage.is-editing` e `.overlay-shell.is-editing` senza angoli arrotondati; il test automatico controlla il pixel alfa 255 in modalità finestra e 0 in modalità trasparente.
- **Testo fino a 56 px:** `fontSize` è limitato a 12–56 in configurazione e nel renderer; lo slider delle impostazioni arriva a 56. A 56 px i messaggi vanno a capo e non c'è scorrimento orizzontale nascosto (verificato dallo smoke test).
- **Icona della chat condivisa Twitch:** `ChatMessage.sourceChannel` (`id`, `name`, `avatarUrl`) viene letto dal tag ufficiale `source-room-id`; la foto profilo è ottenuta da `src/main/twitch/profiles.ts` con la GQL pubblica di Twitch (`user(id:)` → `profileImageURL`), cache 30 minuti, cache negativa 1 minuto, timeout 6 s. Il messaggio compare subito e la foto si aggiunge dopo con `chat:message-updated`.
- **Interruttore:** `twitchSharedChatIcons` (default `true`) nelle impostazioni, scheda Twitch; spegnendolo le icone spariscono dai messaggi e non partono richieste.
- **Demo:** due messaggi Twitch di chat condivisa con icone SVG in `data:` URI (`Canale di Giulia`, `LucaTTV`) subito all'avvio della demo, poi uno circa ogni 6 messaggi, così la funzione si vede senza una live condivisa.
- **Smoke test aggiunti:** `windowModeCornerAlpha = 255`, `transparentCornerAlpha = 0`, `modeAfterEnter = window`, `modeAfterEye = transparent`, `eyeMakesTransparent`, X + riapertura, `largeFontOk`, `sharedChatOk` (tag `source-room-id`), `demoSharedIcons = 2`, testo delle impostazioni con “Modalità overlay”, “Finestra nera” e “Icona del canale”. Screenshot: `streamchat-smoke-edit.png`, `streamchat-smoke-transparent.png`, `streamchat-smoke-large.png`.
- **Documentazione:** `docs/ONDATA-1-MODIFICHE.md`.
- **Installer 0.7.1:** `release/StreamChat-Overlay-0.7.1-Setup.exe`.

## Implementazione Ondata 2.1 (versione 0.8.0)

- **Modello dati:** `src/shared/types.ts` definisce `OverlaySlot` (`id: 1 | 2 | 3`, `platforms`, `mode`, `bounds`, `appearance`) e `OverlayRuntimeState` (`id`, `visible`). `AppSettings.overlays` è sempre un array di tre slot; `overlayMode`, `appearance` e `overlayBounds` non esistono più nel file salvato.
- **Configurazione:** `src/main/config.ts` ha `getOverlay`, `setPlatformOverlay` (toglie la piattaforma dallo slot precedente), `updateOverlayAppearance`, `setOverlayMode`, `setAllOverlayModes` e `setOverlayBounds`. La migrazione da una finestra sola produce Overlay 1 con tutte le chat e gli stessi valori; il file viene riscritto una sola volta (`migrated`) e le vecchie chiavi spariscono.
- **Finestre:** `src/main/windows.ts` mantiene `Map<number, BrowserWindow>`; `syncOverlays()` crea le finestre mancanti (con posizioni sfalsate), distrugge quelle degli overlay vuoti e riapplica modalità, click-through, esclusione cattura e bounds. Metodi con id: `showOverlay`/`hideOverlay`/`toggleOverlay`/`isOverlayVisible`, `getOverlayBounds`/`setOverlayBounds`, `getOverlayMode`/`setOverlayMode`, `setAllOverlayModes` e `toggleAllOverlayModes`. `sendToOverlays` invia a tutte.
- **Scorciatoie:** `ShortcutAction` include `overlay1`, `overlay2`, `overlay3` (`Control+Alt+1/2/3`); `editMode` resta `Control+Alt+E` ma ora significa “finestra/trasparente per tutti”.
- **Payload:** `SettingsChangedPayload` porta `overlayStates` al posto di `overlayVisible` ed `editMode`.
- **Renderer:** `main.tsx` legge `?overlay=<id>`; `OverlayApp` filtra i messaggi per le piattaforme dello slot, usa lo slot per modalità, aspetto e bounds, titola `Chat Unificata N` quando ci sono più overlay attivi, e l'occhio/X agiscono solo su quella finestra. `SettingsApp` ha il menu **Mostra in** in ogni scheda piattaforma, l'elenco **Finestre della chat** con interruttore modalità e mostra/nascondi per overlay, e la scheda **Aspetto** con linguette per overlay.
- **Smoke test aggiunti:** `multiWindowCreated`, `multiPlatformsOk`, `multiFilteringOk` (`multiOverlay1TikTok = 0`, `multiOverlay2TikTok > 0`), `singleHideOk`/`singleShowOk` con `Ctrl+Alt+1` reale, `multiWindowRemoved`, `multiRestoredOk`, `settingsMultiOk` (3 righe, 2 linguette, “Stai modificando Overlay 2”, interruttore finestra indipendente, testo 40 px su Overlay 2 e 16 su Overlay 1), `initialTransparent`. Screenshot aggiuntivo: `streamchat-smoke-settings-split.png`.
- **Verifica migrazione:** configurazione artificiale `overlayMode: window`, opacità 70, testo 30, 120 s, 500×700 → Overlay 1 con gli stessi valori e vecchie chiavi rimosse.
- **Documentazione:** `docs/ONDATA-2-1-CHAT-SEPARATE.md`.
- **Installer 0.8.0:** `release/StreamChat-Overlay-0.8.0-Setup.exe`.

## Implementazione Ondata 2.2 (versione 0.9.0)

- **Modello dati:** `ActivityKind` (`sub`, `resub`, `subgift`, `raid`, `bits`), `ActivityEvent` (`id`, `platform`, `kind`, `author`, `text`, `amount`, `months`, `viewers`, `timestamp`) e `ActivitySettings` (`enabled`, `mode`, `bounds`, `appearance`, `maxEvents`, `events`) in `src/shared/types.ts`. `AppSettings.activity` è sempre presente; `SettingsChangedPayload.activityVisible` e i metodi `activity` di `ChatApi` completano il modello.
- **Configurazione:** `src/main/config.ts` ha `DEFAULT_ACTIVITY` (spento, trasparente, 380×420, testo 16 px, 20 s, 5 eventi, tutti i tipi accesi), `sanitizeActivity` e i metodi `setActivityEnabled`, `updateActivity` (patch di `maxEvents`, `events`, `appearance`), `setActivityMode`, `setActivityBounds`. La migrazione non tocca `activity`: se manca, si parte dai valori predefiniti.
- **Store:** `src/main/activity-store.ts` tiene massimo 100 eventi in memoria, deduplica per id, `clear()` e `clearDemo()`.
- **Parser Twitch:** `src/main/twitch/activity.ts` converte `USERNOTICE` (`sub`, `resub`, `subgift`, `submysterygift`, `raid`) e `PRIVMSG` con `bits`; testo in italiano con mesi, quantità, destinatario e spettatori. `TwitchService` chiama `onActivity` per ogni `USERNOTICE` e per ogni `PRIVMSG`.
- **Finestra:** `src/main/windows.ts` aggiunge `WindowType 'activity'`, `activityWindow`, `createOverlayLikeWindow` condiviso con gli overlay, `syncActivity`, `show/hide/toggleActivity`, `isActivityVisible`, `setActivityMode`, `get/setActivityBounds`, `resetActivityPosition`, `sendToActivity`; `sendToAll` include il feed; `applyContentProtection` e `isTrustedSender` lo considerano. La finestra predefinita parte in basso a sinistra.
- **Scorciatoia e tray:** azione `activity` = `Control+Alt+A`; voce **Feed attività** con spunta, attiva solo se il feed è acceso.
- **IPC/preload:** `activity:set-enabled`, `activity:update-settings`, `activity:set-mode`, `activity:get-bounds`, `activity:set-bounds`, `activity:reset-position`, `activity:toggle`, `activity:is-visible`, `activity:get-recent`; eventi `activity:event` e `activity:clear`. Validazione di `maxEvents` 1–10, dei tipi e dell'aspetto.
- **Renderer:** `ActivityApp.tsx` legge `?window=activity`, filtra gli eventi per tipo e scadenza, mostra al massimo `maxEvents` (1–10), icone per tipo (stella, rinnovo, regalo, raid, bit), orario e logo Twitch; in modalità finestra ha intestazione, occhio, ingranaggio, X, toolbar con testo ± e otto maniglie. `main.tsx` instrada le tre finestre.
- **Impostazioni:** scheda **Feed attività** con interruttore generale, interruttori di tipo raggruppati in **Twitch**, **YouTube** e **TikTok**, **Finestra nera**, mostra/nascondi, ripristina posizione, massimo eventi, opacità, testo 12–56 px, durata 5–120 s e ripristina aspetto. I cursori dell'aspetto sono rallentati di 160 ms come quelli delle chat.
- **Demo:** `DemoService` riceve `onActivity`; all'avvio emette subito tre eventi, uno per piattaforma (`sub` Twitch, `superchat` YouTube, `gift` TikTok), poi uno ogni 5 tick (circa 12–19 s) alternando tutti i tipi. Attivando o disattivando la demo il feed viene svuotato, come per i messaggi finti.
- **Smoke test aggiunti:** `activityParserOk` (sub, resub 12 mesi, regalo 5, raid 120 spettatori, bit 500; follow e messaggi normali scartati); `activityWindowCreated`, `activityItems` (3 eventi demo), `activityFilterOk` (spegnendo i sub spariscono solo quelli), `activityMaxOk` (2 con impostazione a 2), `activityWindowModeOk` (alfa 255, click-through false), `activityTransparentOk` (click-through true), `activityHiddenByShortcut`/`activityShownByShortcut` con `Ctrl+Alt+A` reale, `activityWindowRemoved`. Testi impostazioni con **Feed attività**. Screenshot `%TEMP%\streamchat-smoke-activity.png`.
- **Verifica reale degli eventi:** su `kaicenat` osservati `sub` e `resub` reali con l'utente anonimo; bit nei `PRIVMSG`; raid e regali sullo stesso canale `USERNOTICE`; follow assenti.
- **Documentazione:** `docs/ONDATA-2-2-ACTIVITY-FEED.md`.
- **Installer 0.9.0:** `release/StreamChat-Overlay-0.9.0-Setup.exe`.

## Implementazione Ondata 3.1 (versione 0.10.0)

- **Nomi e direzioni:** tre nomi (Spiraglio, ControLuce, Feritoia) e tre direzioni di logo proposti; l'utente ha scelto **ChatDock** e **“Fessura di luce”** dopo la verifica online (vedi Decisioni).
- **Costanti:** `src/shared/constants.ts` con `APP_NAME = 'ChatDock'`, `APP_FULL_NAME = 'ChatDock - MultiChat Overlay'`, `APP_VERSION = '0.10.0'`, `APP_ID = 'com.streamchat.overlay'` invariato e `LEGACY_APP_NAMES = ['Chat Unificata']`.
- **Generatore icone:** `scripts/generate-icon.ps1` riscritto: disegna il logo a ogni dimensione (16, 24, 32, 48, 64, 128, 256, 512), produce `build/icon.ico`, `build/icon-*.png`, `build/icon.png`, `resources/icon.png`, `resources/tray.png` (32 px), `resources/logo.png` e `resources/logo.svg`.
- **Nome applicato:** `src/main/index.ts` (`app.setName`), `src/main/windows.ts` (titoli e icone), `src/main/tray.ts` (tooltip), `src/main/twitch/emotes.ts` (User-Agent `ChatDock/0.10.0`), `src/renderer/index.html`, `OverlayApp.tsx`, `ActivityApp.tsx`, `SettingsApp.tsx`, `package.json`, `package-lock.json`, `electron-builder.yml` (`productName`, `artifactName`, `shortcutName`).
- **Migrazione dati:** `migrateLegacyUserData()` copia `%APPDATA%\Chat Unificata\config.json` in `%APPDATA%\ChatDock\config.json` al primo avvio, solo se la destinazione è vuota; saltata con `SMOKE_TEST=1`.
- **Test automatico:** nuovo controllo `identityOk` (nome, icona finestra 512×512, icona tray 32×32, titolo overlay, nome esteso nelle impostazioni in maiuscolo). `npm.cmd run smoke` → `ok: true`.
- **Installer:** `release/ChatDock-0.10.0-Setup.exe`; cartella e collegamento cambiano nome, quindi la vecchia installazione “StreamChat Overlay” va disinstallata a mano (i dati vengono importati).
- **Documentazione:** `docs/ONDATA-3-IDENTITA-GRAFICA.md`.

## Implementazione Ondata 3.2 (versione 0.10.0)

- **Ricerca prima del codice:** letti Microsoft Learn (*Guidelines for app settings*, *NavigationView*), Nielsen Norman Group (impostazioni e architettura dell'informazione), Paralect *Signs of AI slop* e il riassunto delle linee guida Anthropic sul design. Difetti tipici delle UI "fatte dall'IA": gradiente viola/blu, card dentro card, emoji come icone, spaziature casuali, ombre ovunque, testi generici. Riassunto con fonti e tabella "prima/dopo" in `docs/ONDATA-3-IDENTITA-GRAFICA.md`.
- **Sette sezioni con barra laterale:** `SectionId = 'links' | 'chats' | 'appearance' | 'activity' | 'shortcuts' | 'general' | 'about'`, etichette **Collegamenti**, **Chat**, **Feed attività**, **Aspetto**, **Scorciatoie**, **Generali**, **Informazioni**, raggruppate in **Area operativa** (Collegamenti, Chat, Feed attività), **Personalizzazione** (Aspetto, Scorciatoie) e **Sistema** (Generali, Informazioni, ancorato in basso). Correzioni richieste dall'utente: **Mostra in** e **Icona del canale di origine** stanno in *Chat*, **demo**, **esclusione dalla cattura** e **Lingua** in *Generali*.
- **Tema:** `AppTheme = 'dark' | 'light' | 'system'` in `src/shared/types.ts`; `AppSettings.theme` (default `dark`), `sanitizeTheme` e `setTheme` in `src/main/config.ts`; `IPC.setTheme = 'settings:set-theme'` e handler con `requireTheme` in `src/main/ipc.ts`; `setTheme` nel preload e in `ChatApi`.
- **Renderer:** `SettingsApp.tsx` diviso in barra laterale + contenuto; `document.documentElement.dataset.theme` applicato da un `useEffect`, con ascolto di `prefers-color-scheme` quando il tema è *Come Windows*. L'overlay e il feed attività **non** seguono il tema: restano scuri.
- **Finestra impostazioni:** 900×780 px (minimo 720×560) e sfondo iniziale coerente col tema (`nativeTheme` + configurazione) per evitare il lampo bianco/nero.
- **CSS:** token semantici in `:root` (`--bg`, `--bg-panel`, `--surface`, `--surface-2`, `--border`, `--border-strong`, `--text`, `--muted`, `--dim`, `--accent`, `--accent-strong`, `--accent-ink`, `--accent-soft`, `--danger`, `--ok`, `--warn`) e override in `:root[data-theme="light"]`. Eliminati accento viola, gradienti, ombre e card annidate; aggiunti `.settings-app`, `.sidebar`, `.nav-item`, `.panel`, `.setting-row`, `.status-pill`, `.segmented`, `.preview-*`, `.select-input`, `.hint-line`, `kbd`.
- **Icone:** un solo set a tratto in `components/Icons.tsx`, con `LinkIcon`, `ChatIcon`, `PaletteIcon`, `KeyboardIcon`, `SlidersIcon`, `InfoIcon`, `SunIcon`, `MoonIcon`, `MonitorIcon`.
- **Anteprima dal vivo:** nella sezione *Aspetto* tre messaggi di esempio con i loghi reali usano opacità, dimensione testo e durata dell'overlay scelto; si aggiorna mentre si muovono i cursori.
- **Testi:** note e stati vuoti in italiano semplice; ogni sezione ha titolo e descrizione; cursori e interruttori rallentati di 160 ms come prima.
- **Smoke test aggiunti:** `settingsNavCount = 7` e ordine delle voci; `settingsUiOk` (tema `dark` → `light` con sfondo `rgb(245,244,241)` → `dark` con `rgb(11,11,12)`; anteprima a `40px` su Overlay 2 e 16 px su Overlay 1); `settingsPreview`; `settingsSectionShots` con screenshot di tutte le sezioni e `lightSettingsImagePath` per il tema chiaro; `openSection()` usato dai test esistenti. `npm.cmd run smoke` → `ok: true`.
- **Documentazione:** sezione 3.2 di `docs/ONDATA-3-IDENTITA-GRAFICA.md`; README aggiornato con i nuovi percorsi delle impostazioni.

### Rifinitura 3.2.1 (dopo la prova dell'utente)

- **Modalità finestra senza viola:** `.overlay-shell.is-editing` usa bordo `#232326` e intestazione `#0b0b0c`; la toolbar è a tutta larghezza, `background #131315` con bordo inferiore, etichetta ambra `#e3a857` e valori `#e8e8e8`. Le maniglie sono invisibili con la sola presa agli angoli (`#33333a`, ambra al passaggio del mouse); rimosso `.edit-done` e il pulsante "Torna trasparente" da overlay e feed.
- **`Ctrl+Alt+E` esteso al feed:** `WindowManager.setAllOverlayModes` imposta anche `activity.mode` e restituisce `config.get()`; `getOverlayMode()` conta il feed se `activity.enabled` e in modalità `window`. La voce della tray è **Finestra nera (tutto)**.
- **Barra laterale a gruppi:** `SIDEBAR_GROUPS` con **Area operativa**, **Personalizzazione** e **Sistema**; CSS `.nav-group`, `.nav-group-label`, ultimo gruppo in basso con bordo; media query aggiornata.
- **Collegamenti snelliti:** via i testi introduttivi, l'etichetta del campo e le note; **Connetti** sempre con la stessa parola e **Scollega** rosso accanto quando connesso. Rimosse le variabili `twitchError`/`youtubeError`/`tiktokError` e la parola **Riconnetti**.
- **Icona della chat condivisa in *Chat*:** riquadro "Chat condivisa di Twitch" con l'interruttore **Icona del canale di origine**.
- **Lingua:** `AppLanguage = 'it'` in `src/shared/types.ts`; `SettingsApp.language` (default `it`), `sanitizeLanguage`/`setLanguage` in `config.ts`, `IPC.setLanguage` e handler `requireLanguage`; riga **Lingua dell'interfaccia** in *Generali*.
- **Testi:** "Feed attività" in barra laterale, titolo finestra, tray, scorciatoie e note; rimossi i riferimenti a "activity feed" nell'interfaccia.
- **Smoke test aggiunti:** `activityEditOnOk`/`activityEditOffOk` (Ctrl+Alt+E reale porta il feed in finestra e poi trasparente), ordine voci aggiornato con **Feed attività** nel gruppo operativo, controlli su **Lingua dell'interfaccia**, **Italiano** e **Icona del canale di origine**. `npm.cmd run smoke` → `ok: true`.
- **Test sull'app installata:** corretto lo smoke test che nell'app confezionata cercava l'interruttore **Avvia con Windows** senza aprire *Generali* (la sezione attiva poteva essere un'altra). Ora apre *Generali*, verifica che il pulsante esista e attiva/ripristina l'avvio con Windows. Sull'app installata `ok: true` con `loginItemEnabled` e `loginItemRestored` veri.
- **Installer:** `release/ChatDock-0.10.0-Setup.exe` ricreato e installato; l'app installata usa la nuova interfaccia e i dati esistenti.

## Implementazione Ondata 3.4 (versione 0.11.7)

- **Scelta:** GitHub Releases pubblico + `electron-updater` 6.8.11 (dipendenza di produzione), zero costi. Repository **`https://github.com/mingheracing/ChatDock`**, creato dal browser e poi con GitHub CLI 2.106.1 (`gh release create`); le release future si pubblicano da qui, senza passaggi manuali dell'utente.
- **Modulo `src/main/updater.ts`:** `UpdateManager` con stati `disabled`, `idle`, `checking`, `available`, `downloading`, `downloaded`, `up-to-date`, `error`; primo controllo dopo 15 s, poi ogni 4 ore; `autoDownload = true`, `autoInstallOnAppQuit = false` (chiudere l'app non installa), `allowDowngrade = false`; `install()` chiama `quitAndInstall(true, true)`, cioè **installazione silenziosa** senza finestre e riapertura automatica (con `false` l'installer apriva la sua finestra e aspettava un clic: corretto dopo la prova reale).
- **Privacy:** `autoUpdater.disableDifferentialDownload = true`. Così non vengono chieste le `.blockmap` e non viene creato né inviato l'identificativo casuale di staging; le uniche richieste sono `latest.yml` e l'installer completo. Nessun dato personale, nessuna telemetria, configurazione non toccata.
- **Sicurezza:** `checkForUpdates()` verifica l'impronta SHA-512 di `latest.yml`; `latest.yml` e installer devono venire dalla stessa compilazione.
- **Attivazione:** `UPDATE_REPO` in `src/shared/constants.ts` e `publish.owner` in `electron-builder.yml` valgono `mingheracing` / `ChatDock`. `isRepoConfigured()` confronta il proprietario con `UPDATE_REPO_PLACEHOLDER_OWNER` passando da `string` (altrimenti TypeScript segnala che i due valori letterali non si sovrappongono). In sviluppo (`app.isPackaged` falso) e con `SMOKE_TEST=1` è sempre spento.
- **Pulizia cache:** `cleanOldDownloads()` all'avvio di `start()` toglie `%LOCALAPPDATA%\chatdock-updater\installer.exe` e, in `pending`, gli installer e `update-info.json` delle versioni **minori o uguali** a `APP_VERSION` (`UPDATER_CACHE_DIR` in `constants.ts`). Senza questa pulizia restavano circa 119 MB per ogni aggiornamento.
- **IPC e tipi:** `IPC.getUpdateState`/`checkForUpdates`/`installUpdate`/`hideUpdatePrompt`/`updateState`, `UpdatePhase`/`UpdateState`, metodi in `ChatApi`, `onUpdateState` nel preload, handler con controllo del mittente.
- **Interfaccia:** riquadro **Aggiornamenti** in **Informazioni** con stato, versione installata, ultimo controllo, barra di avanzamento, **Cerca aggiornamenti**, **Riavvia e installa**, **Più tardi** (diventa **Installa ora**), nota sulla privacy e suggerimento in caso di errore.
- **Avviso di aggiornamento (finestra dell'app):** quando il download finisce `windows.showUpdatePrompt()` apre una finestra senza bordo di 460×272 px in basso a destra, sempre sopra le altre, con `?window=update` → `UpdatePromptApp.tsx`: titolo **Aggiornamento pronto**, testo “ChatDock X è pronta.”, **Riavvia e installa** (`installUpdate`) e **Più tardi**/**Esc** (`hideUpdatePrompt`). Compare una volta per versione a ogni avvio. È la soluzione al fatto che sul PC di prova le notifiche di Windows sono **disattivate** (`HKCU\...\PushNotifications\ToastEnabled = 0`): la notifica da sola non si vedeva.
- **Notifica di Windows (in più):** `showUpdateReadyNotification` mostra “ChatDock: aggiornamento pronto” (una volta per versione, solo nell'app installata e fuori dallo smoke test); il clic apre le impostazioni su **Informazioni** (`openSettings('about')`, letto dal renderer con `?section=`). Il menu della tray mostra **Aggiornamento X pronto · Installa…** e il tooltip cambia finché è pronto.
- **Test:** typecheck e build superati; smoke dev `ok: true` con `updateOk` e `updateSectionOk`; **prova end-to-end con finto server locale** (`latest.yml` 99.0.0): `checking-for-update` → `update-available` → `download-progress 100` → `update-downloaded`; il server riceve solo `latest.yml` e l'installer.
- **Release reali pubblicate:** 0.11.0 (prima), poi 0.11.1–0.11.6 usate per le prove, infine **0.11.7** definitiva; le release di prova sono state **cancellate** (con i tag) e resta solo la 0.11.7, con installer (124.300.932 byte) e `latest.yml`; SHA-512 su GitHub identico a quello locale.
- **Aggiornamento reale provato tre volte** (0.11.2 → 0.11.3, 0.11.4 → 0.11.6, 0.11.6 → 0.11.7) con il debugger di Chromium (`--remote-debugging-port=9222`, script in `%TEMP%\opencode`): stati `idle` → `checking` → `available` → `downloading` (percentuali reali) → `downloaded`; clic su **Riavvia e installa** → app chiusa, installer silenzioso, ChatDock riaperta con la versione nuova, cache vuota.
- **Finestra di avviso verificata:** tra le finestre dell'app compare `index.html?window=update`; screenshot `%TEMP%\opencode\update-prompt.png` con “ChatDock 0.11.7 è pronta.”, **Più tardi** e **Riavvia e installa**.
- **Configurazione conservata:** dopo gli aggiornamenti `%APPDATA%\ChatDock\config.json` non è stato toccato (stessa data di modifica, overlay e assegnazioni presenti).
- **Documentazione:** `docs/ONDATA-3-4-AGGIORNAMENTI.md` con attivazione passo passo, privacy, firma del codice (opzioni gratuite e a pagamento, conseguenze, nessuna scelta imposta) e limiti.

## Implementazione Ondata 3.3 (versione 0.12.0)

- **Flag di primo avvio:** `AppSettings.onboardingDone: boolean` (default `false`) in `src/shared/types.ts`; in `src/main/config.ts` il caricamento tratta il valore assente come `false`, `sanitizeSettings` lo normalizza e `ConfigStore.setOnboardingDone(done)` lo salva. Riaprire la guida **non** azzera il flag.
- **Finestra della guida:** `src/main/windows.ts` con `WindowType 'onboarding'`, `showOnboarding()`, `closeOnboarding()`, `hasOnboarding()`, `getOnboardingWindow()`. Finestra senza bordo di **820×620 px**, centrata sullo schermo principale, non ridimensionabile, sempre sopra le altre, con lo stesso preload sicuro (`contextIsolation`, `sandbox`, `nodeIntegration: false`). Compare tra le finestre fidate per l'IPC e riceve gli eventi di aggiornamento come le altre.
- **Apertura al primo avvio:** in `src/main/index.ts`, dentro il ramo fuori dallo smoke test, dopo l'avvio di Twitch, YouTube e TikTok: se `onboardingDone` è falso, `showOnboarding()` parte dopo 1,2 s. Con `SMOKE_TEST=1` non compare.
- **IPC:** `IPC.openOnboarding` (`app:open-onboarding`) e `IPC.completeOnboarding` (`app:complete-onboarding`); dipendenze `openOnboarding`/`completeOnboarding` in `registerIpc`, metodi in `ChatApi` e nel preload. Il completamento salva il flag, notifica le impostazioni, chiude la finestra e aggiorna la tray.
- **Renderer:** nuovo `src/renderer/src/OnboardingApp.tsx` (caricato con `?window=onboarding` da `main.tsx`). Sette passaggi in una colonna di sinistra: **Benvenuto**, **Twitch**, **YouTube**, **TikTok**, **Prova**, **Posizione**, **Fatto**. In basso **Indietro**, **Salta il passaggio**, **Avanti** e, sull'ultimo, **Inizia a usare ChatDock**; in alto la **X**, e **Esc** chiude come **X**.
- **Collegamenti veri:** i campi usano `setTwitchChannel`/`connectTwitch`, `setYouTubeChannel`/`connectYouTube`, `setTikTokUsername`/`connectTikTok`, quindi la guida collega davvero i canali e mostra lo stato (collegato, in attesa della diretta, errore). Il passo della demo usa `setDemoMode` e mostra l'overlay con `showOverlay`.
- **Permessi e limiti spiegati:** il passo **Benvenuto** elenca sola lettura, nessun account/password/token, messaggi solo in memoria, nessuna telemetria e l'unico permesso di Windows (avvio automatico). Il passo **YouTube** contiene il riquadro apribile **Serve un progetto Google Cloud?** che spiega perché **non** serve e che l'endpoint pubblico può rompersi; il passo **TikTok** spiega l'API non ufficiale.
- **Riapertura:** pannello **Guida al primo avvio** in **Impostazioni › Generali** con **Rivedi la guida** (`openOnboarding`) e voce **Guida al primo avvio…** nella tray.
- **Stile:** classi `.onboarding-*` in `styles.css`, tema scuro fisso come overlay e avviso di aggiornamento, accento ambra `#E3A857`, loghi reali di piattaforma e icone a tratto per i passaggi completati.
- **Smoke test aggiunti:** `onboardingOk` (finestra aperta, **7** passaggi, tutti i titoli nell'ordine previsto, **Avanti** porta al passo successivo, completamento con `onboardingDone = true` e finestra chiusa), `guideSectionOk` (**Guida al primo avvio** e **Rivedi la guida** nelle impostazioni), `onboardingSaved`, `onboardingSteps`, `onboardingTitles`. Screenshot `streamchat-smoke-onboarding.png` e `streamchat-smoke-onboarding-controls.png`.
- **Documentazione:** `docs/ONDATA-3-3-ONBOARDING.md`.
- **Installer:** `release/ChatDock-0.12.0-Setup.exe` e `release/latest.yml`; installer installato sul PC (`0.11.9` → `0.12.0`) e smoke test sull'app installata `ok: true` con `onboardingOk`, `guideSectionOk`, `identityOk` e `updateOk`.
- **Primo avvio reale:** avviando l'app installata con una cartella dati nuova (`--user-data-dir`) la finestra `?window=onboarding` compare da sola con **Benvenuto in ChatDock** e **7** passaggi; screenshot `%TEMP%\opencode\onboarding-first-launch.png`.
- **Release:** `v0.12.0` pubblicata su GitHub con installer e `latest.yml`; il file `releases/latest/download/latest.yml` restituisce `version: 0.12.0` con la stessa SHA-512 dell'installer locale.

## Implementazione Ondata 3.5 (versione 0.12.1)

- **Richieste:** via il tasto **Come funziona** (contenuti sul README), **Connetti** e **Scollega** mai affiancati, YouTube su una riga, niente descrizioni inutili, possibilità di non far scomparire i messaggi. L'inglese è rimandato.
- **`SettingsApp.tsx`:** `SectionMeta` perde `description` e la pagina mostra solo il titolo; rimossi i riquadri `details.help-details` di Twitch, YouTube e TikTok e i paragrafi ridondanti di Chat, Aspetto, Feed attività, Scorciatoie, Generali e Informazioni.
- **Un solo pulsante:** ogni scheda mostra `Scollega` (classe `danger`) se `state` è `connected` o `connecting`, altrimenti `Connetti`; `Invio` collega solo quando non è già collegata.
- **YouTube a una riga:** `textarea.text-area` sostituita da `input.text-input`; `youtubeDraft` viene inizializzato unendo le fonti con `, ` e `normalizeYouTubeSources` accetta già virgole, punti e virgola e righe nuove. Stessa modifica nel campo della guida al primo avvio.
- **Messaggi sempre visibili:** `messageDurationSeconds = 0` significa "mai". `sanitizeAppearance` in `config.ts` accetta `0–300`; `OverlayApp.tsx` e `ActivityApp.tsx` usano `cutoffFor(duration)` (`0` = nessun taglio) e saltano la potatura quando la durata è `0`. Interruttori **Messaggi sempre visibili** (Aspetto, per overlay) ed **Eventi sempre visibili** (Feed attività); il cursore della durata sparisce quando sono accesi e tornano a 60 s / 20 s quando si spengono.
- **Pulizia CSS:** rimossi `.help-details` e `.text-area`; l'anteprima mostra "messaggi sempre visibili" quando la durata è zero.
- **Test automatico:** nuovo controllo `neverExpires` (durata 0, il messaggio più recente è ancora presente dopo 12 s) e `settingsAllText` con **Messaggi sempre visibili**. `npm.cmd run smoke` → `ok: true`.
- **Controllo dal vivo (Chromium):** campo YouTube `INPUT`; con Twitch collegato resta solo **Scollega**, dopo lo scollegamento solo **Connetti**; l'interruttore porta la durata a `0` e nasconde il cursore.
- **Documentazione:** `docs/ONDATA-3-5-PULIZIA.md`; README con la nuova sezione **Come funziona** (le spiegazioni tolte dall'app).
- **Versioni:** `package.json`, `package-lock.json`, `APP_VERSION` a `0.12.1`; User-Agent delle emote ora usa `APP_VERSION`.
- **Installer:** `release/ChatDock-0.12.1-Setup.exe` e `release/latest.yml`; installato sul PC (0.12.0 → 0.12.1) e smoke test sull'app installata `ok: true` con `neverExpires`, `identityOk`, `onboardingOk`, `guideSectionOk`, `updateOk`, `loginItemEnabled`, `loginItemRestored`.
- **Controllo visivo sull'app installata:** screenshot `%TEMP%\opencode\final-collegamenti.png` (un solo pulsante per riga, **Scollega** dove il canale è collegato) e `%TEMP%\opencode\final-aspetto.png` (**Messaggi sempre visibili** acceso, cursore della durata sparito, anteprima “messaggi sempre visibili”). Le prove usano una cartella dati temporanea: la configurazione reale non viene toccata.
- **Release:** `v0.12.1` pubblicata su GitHub con installer e `latest.yml`; `releases/latest/download/latest.yml` restituisce `version: 0.12.1` con la SHA-512 dell'installer locale.
- **Rifinitura 3.5.1 (versione 0.12.2):** rimossi `OFFLINE_MESSAGE` da `src/main/youtube/reader.ts`, `src/main/youtube/service.ts` e `src/main/tiktok/service.ts`; `message` resta `null` e sotto il campo non compare più l'avviso "Il canale non è in diretta". Installer `ChatDock-0.12.2-Setup.exe` installato, smoke test `ok: true`, release `v0.12.2`.

## Implementazione Ondata 3.6 (versione 0.13.0)

- **Tipi di evento:** `ActivityKind` aggiunge `superchat`, `member`, `membergift` (YouTube) e `gift`, `subTiktok` (TikTok). `ACTIVITY_KIND_VALUES` e `DEFAULT_ACTIVITY.events` in `config.ts` li accendono per predefinito; le configurazioni esistenti li ricevono senza perdere le scelte già fatte. `ACTIVITY_KIND_META` e `ACTIVITY_KIND_GROUPS` (Twitch, YouTube, TikTok) in `src/shared/constants.ts`.
- **YouTube:** `mapYouTubeActivity` in `src/main/youtube/mapper.ts` converte `liveChatPaidMessageRenderer` (Super Chat), `liveChatPaidStickerRenderer` (Super Sticker), `liveChatMembershipItemRenderer` (nuovo membro o mesi) e `liveChatSponsorshipsGiftPurchaseAnnouncementRenderer` (abbonamenti regalati, quantità dal testo). `YouTubeReaderHandlers.onActivity` inoltra al servizio; `YouTubeChannelReader` lo passa a ogni lettore di diretta; i messaggi della prima pagina più vecchi di 2 minuti vengono scartati anche per gli eventi. `YouTubeServiceHandlers.onActivity` arriva a `index.ts`.
- **TikTok:** nuovo `src/main/tiktok/activity.ts` con `mapTikTokGift` (nome del regalo, quantità, `repeatEnd` per non mostrare ogni passo di un regalo a striscia) e `mapTikTokSubscribe` (mesi da `subMonth`). `TikTokService` ascolta `WebcastEvent.GIFT` e `WebcastEvent.SUB_NOTIFY` con gli stessi controlli di generazione e stato della chat.
- **Interfaccia:** `ActivityApp` usa l'icona giusta per ogni tipo (comprese due nuove, `CoinIcon` e `UserPlusIcon`), il logo e il colore della piattaforma dell'evento (`--platform-color`) e la pillola **Tutte le piattaforme**; le impostazioni mostrano gli interruttori raggruppati per piattaforma con l'etichetta di gruppo.
- **Demo:** tre eventi subito (Twitch, YouTube, TikTok), poi uno ogni 5 tick alternando gli otto tipi; `activityIndex` riparte da zero quando si riattiva la demo.
- **Smoke test aggiunti:** `activityPlatformsOk` (Super Chat con importo, membro 12 mesi, regalo 3 abbonamenti, regalo TikTok con nome, combo scartata, combo finale 5, abbonamento TikTok 3 mesi) e `activityPlatforms` nel risultato; i testi attesi dell'activity includono **Super Chat** e **Membro**.
- **Documentazione:** `docs/ONDATA-3-6-FEED-ATTIVITA.md`; README e AGENTS aggiornati.
- **Prova visiva:** `%TEMP%\opencode\activity-platforms.png` (tre eventi, uno per piattaforma, con i loghi colorati) e `%TEMP%\opencode\activity-settings.png` (gruppi **TWITCH**, **YOUTUBE**, **TIKTOK**).

## Implementazione Ondata 3.7 (versione 0.14.0, inclusa nella 0.15.0)

- **Controllo all'avvio:** `UpdateManager.checkAtStartup(6000)` in `src/main/updater.ts` esegue il controllo e aspetta al massimo 6 s; `autoDownload = false`. `src/main/index.ts` chiama `startupUpdate()` prima di creare le finestre: se lo stato è `available` mostra `windows.showUpdatePrompt()` e non chiama `finishStartup()` finché l'utente non risponde (**Installa** → `downloadUpdate()` e poi `quitAndInstall(true, true)`; **Non ora**/chiusura → avvio normale). La tray esiste subito per poter uscire.
- **Popup centrato:** `WindowManager.showUpdatePrompt()` crea una finestra senza bordo di 480×350 px al centro dello schermo, sempre sopra le altre, con `?window=update` → `UpdatePromptApp.tsx`; stati controllo, disponibile (versione e novità), download con barra, pronto, errore con **Riprova**.
- **Overlay trasparenti all'avvio:** `AppSettings.startTransparent` (default `true`) in `config.ts`, `ConfigStore.applyStartupTransparency()` imposta in memoria la modalità trasparente su tutti gli slot (chat e feed) senza riscrivere il file; interruttore **Overlay trasparenti all'avvio** in **Generali**; IPC `setStartTransparent`.
- **Test:** smoke test `ok: true` con `startTransparentOk`; prova completa con finto server locale (`CHATDOCK_UPDATE_URL`, `latest.yml` 99.0.0) e con `START_EDITING` spento/acceso per la trasparenza all'avvio.
- **Documentazione:** `docs/ONDATA-3-7-AVVIO.md`; README aggiornato.

## Implementazione Ondata 3.8 (versione 0.15.0)

- **Menu a sei sezioni:** `SectionId` senza `appearance`; **Aspetto della chat** e anteprima dal vivo dentro **Chat**; **Tema dell'app** in **Generali**; barra laterale con **Area operativa** (Collegamenti, Chat, Feed attività), **Personalizzazione** (Scorciatoie), **Sistema** (Generali, Informazioni).
- **Scorciatoie personalizzabili:** nuovo `src/shared/shortcuts.ts` (`DEFAULT_SHORTCUTS`, normalize, etichette); `ShortcutManager` in `src/main/shortcuts.ts` registra da configurazione, prova la nuova combinazione prima di salvare e rifiuta i doppioni; `ConfigStore.setShortcuts`; IPC `shortcuts:set`, `shortcuts:reset`, `shortcuts:get`; preload/`ChatApi` `setShortcut`, `resetShortcuts`, `getShortcuts`; editor in **Scorciatoie** con **Cambia**, cattura tasti, **Esc** per annullare, messaggio di errore e **Ripristina predefinite**. `OnboardingApp` e tray usano i tasti configurati.
- **Feed attività multiplo:** `ActivitySlot` e `ActivityRuntimeState` in `src/shared/types.ts`; `ActivitySettings { enabled, activities }`. `config.ts`: `sanitizeActivities` con migrazione dal vecchio `activity` singolo al Feed 1 (tutte le piattaforme e stessi valori), `setActivityPlatform`, `updateActivity(id, patch)`, `setActivityMode(id)`, `setAllActivityModes`, `setActivityBounds`, `DEFAULT_ACTIVITY_SLOT`. `windows.ts`: `Map<number, BrowserWindow>` per il feed, `syncActivities`, `getActivityWindow(id)`, `getActivityStates`, `sendToActivities`, `?activity=<id>`; `ActivityApp` filtra per slot e si intitola `Feed attività N`; tray con voce per ogni finestra attiva. IPC `activity:*` con id; `SettingsApp` con **Disposizione** (**Tutte insieme**/**Una per finestra**), menu **Feed 1/2/3**, **Finestre del feed** e linguette in **Eventi e aspetto**.
- **Smoke test:** `ok: true` con `settingsNavCount = 6`, `settingsUiOk`, `activitySplitOk`, `activitySplitFilterOk`, `activityMaxOk`, `activityWindowModeOk`, `activityTransparentOk`, `activityEditOnOk`, `activitySettingsUiOk`, `activityWindow2Removed`, `activityCustomShortcutOk`, `activityDuplicateShortcutRejected`, `activityShortcutResetOk`, `activityHiddenByShortcut`, `activityShownByShortcut`; `Control+Shift+F9`/`Control+Alt+F9` premuti con invio tasti reale (`pressGlobalShortcut`). `Control+Alt+K` non è registrabile su questo PC.
- **Prove visive:** `%TEMP%\opencode\v015-chat-appearance.png`, `v015-activity.png`, `v015-shortcuts.png`; cattura dal vivo di `Ctrl+Alt+U` su **Apri impostazioni** e ripristino.
- **Migrazione verificata:** copiando la configurazione reale 0.14.0 nella 0.15.0 escono Feed 1 con tutte le piattaforme e gli stessi valori, Feed 2 e 3 vuoti, scorciatoie predefinite.
- **Documentazione:** `docs/ONDATA-3-8-MENU-SCORCIATOIE-FEED.md`; README e AGENTS aggiornati.

## Collaudo finale (versione 1.0.0)

- **Log locale:** `src/main/diagnostics.ts` crea `logs/chatdock.log` in `userData`, ruota a 1 MB (`chatdock-old.log`), collega `console.log/warn/error` al file e passa ogni testo da `sanitizeLogText`. `initLogging()` viene chiamata in `src/main/index.ts` prima di caricare la configurazione; `readLogTail`, `getLogFilePath`, `getLogSize` servono alla diagnostica. Anche nello smoke test il log finisce nella cartella dati separata.
- **Diagnostica:** `AppInfo.logPath`; IPC `diagnostics:open-log-folder` (`shell.showItemInFolder`) e `diagnostics:copy` (`clipboard.writeText` con `buildDiagnosticsReport` in `src/main/ipc.ts`); preload/`ChatApi` `openLogFolder`, `copyDiagnostics`; pannello **Diagnostica** in **Impostazioni → Informazioni** con **Apri cartella log** e **Copia diagnostica** (feedback “Copiato negli appunti”).
- **Sicurezza verificata:** nessun file sensibile tracciato; scansione di `src`, `package.json`, `electron-builder.yml` senza chiavi/token; tutte le quattro finestre hanno `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`, `webSecurity: true`, `allowRunningInsecureContent: false`; CSP nell’app installata con `connect-src 'none'`; permessi negati; navigazione esterna e webview bloccate; mittente IPC verificato; nessun dato personale nel log o nella diagnostica.
- **Test automatico:** `npm.cmd run typecheck` pulito; `npm.cmd run smoke` → `ok: true` con `diagnosticsOk = true` (intestazione di avvio nel log, `[omesso]` al posto di `key=SUPERSECRETO123 token=ALTROSEGRETO456`, appunti con versioni/stato/scorciatoie/log e senza il segreto). Screenshot `%TEMP%\streamchat-smoke-settings-diagnostics.png`.
- **Installer e rilascio:** `npm.cmd run dist` crea `release/ChatDock-1.0.0-Setup.exe`; installato e verificato con smoke test sull’app installata (`ok: true`); release GitHub **v1.0.0** con installer e `latest.yml`; tag `v1.0.0`.
- **Documentazione:** `docs/COLLAUDO-FINALE.md` con checklist finale; README e AGENTS aggiornati a 1.0.0.

## Ondata 4 — Design Lamborghini (versione 1.1.0)

- **Richiesta:** installare `voltagent/awesome-design-md` e applicare il design cromaticamente più vicino ai colori attuali (`#0B0B0C`, `#232326`, ambra `#E3A857`).
- **Installazione:** il repository è una raccolta di file `DESIGN.md`; salvato `design-md/lamborghini/DESIGN.md` come `DESIGN.md` nella radice, licenza MIT in `DESIGN-LICENSE.md`. Confronto delle palette dei candidati scuri (Lamborghini, Bugatti, Palantir, Suno, Vercel, VoltAgent, OpenAI) in `docs/ONDATA-4-DESIGN-LAMBORGHINI.md`: vince **Lamborghini** (nero assoluto + oro `#FFC000` come unico accento).
- **Token (`src/renderer/src/styles.css`):** `--bg #000000`, `--bg-panel #181818`, `--surface #202020`, `--surface-2 #2a2a2a`, `--border #2a2a2a`, `--border-strong #494949`, `--text #ffffff`, `--muted #969696`, `--dim #7d7d7d`, `--accent #ffc000`, `--accent-strong #917300`, `--accent-ink #000000`, `--accent-soft rgba(255,192,0,0.14)`, `--ghost rgba(255,255,255,0.5)`; tema chiaro adattato (`#f8f8f8`, oro scuro `#917300`). Grigi acromatici; restano i colori di piattaforma, badge e logo.
- **Tipografia e forma:** titoli di pagina 26 px peso 400 maiuscoli `letter-spacing 0.08em`, titoli dei pannelli, etichette, nav, segmenti e pulsanti in maiuscolo con spaziatura ampia; angoli 0 px su pannelli, pulsanti, campi, segmenti, righe, anteprima, onboarding e overlay; badge/pillole 2 px; restano a pillola solo gli interruttori (più puntini di stato e avatar). LamboType non disponibile → fallback di sistema.
- **Componenti:** pulsanti secondari ghost (trasparenti, bordo bianco 50%, hover `--surface-2`, niente `translateY`), primari oro pieni con testo nero e hover `#917300`; campi neri con bordo Graphite e focus oro; cursori con binario e maniglia quadrata; toggle a pillola; barra laterale con voce attiva a bordo sinistro oro; onboarding con step a bordo sinistro oro e numeri quadrati; overlay e feed con titolo maiuscolo, toolbar `#181818`, maniglie `#494949`/oro, messaggi `#f5f5f5`.
- **Finestre (`src/main/windows.ts`):** sfondi iniziali `#000000` (impostazioni scuro, guida, avviso aggiornamento) e `#f8f8f8` (impostazioni chiaro).
- **Anteprima (`SettingsApp.tsx`):** sfondo trasparente dell'anteprima ora `rgba(0,0,0,opacità)`.
- **Test (`src/main/smoke.ts`):** aggiunto `containsText` (case-insensitive) per i testi dell'interfaccia, perché `innerText` restituisce il testo trasformato in maiuscolo dal CSS; usato per `guideSectionOk`, `activitySettingsUiOk`, titolo del feed, `overlayText` con `APP_NAME` e l'elenco dei testi delle impostazioni.
- **Verifiche:** `npm.cmd run typecheck` pulito; `npm.cmd run smoke` → `ok: true` (inclusi `settingsUiOk`, `activitySettingsUiOk`, `guideSectionOk`, `diagnosticsOk`, `identityOk`, `startTransparentOk`); controllo visivo degli screenshot `%TEMP%\streamchat-smoke-settings*.png`, `-onboarding.png`, `-edit.png`.
- **Documentazione:** `docs/ONDATA-4-DESIGN-LAMBORGHINI.md`; README e AGENTS aggiornati a 1.1.0.
- **Installer e release:** `release/ChatDock-1.1.0-Setup.exe` e `release/latest.yml`; release GitHub `v1.1.0`.

## Revisione grafica 0.2.1

- Richiesta dell'utente: eliminare glow ed effetti visivi inutili; mostrare solo testo (autore, badge, orario, messaggio) e usare i **loghi reali** delle piattaforme.
- Rimossi: bagliori, ombre, gradienti, `backdrop-filter`, animazioni, avatar, barra colorata del messaggio, striscia piattaforme, piè di pagina, pallini decorativi.
- Aggiunto `src/renderer/src/components/PlatformIcon.tsx` con i loghi SVG di Twitch, YouTube e TikTok, colorati con `--platform-color`.
- Sfondo overlay nero puro con opacità regolabile; impostazioni appiattite (niente gradienti/ombre).
- Il test automatico verifica anche la presenza dei tre loghi (`data-platform`).

## Implementazione Ondata 5 (versione 1.2.0)

- **Richiesta:** togliere i 4 quadrati visibili in modifica, bordo più spesso e visibile, rinominare la vecchia “Finestra nera” in **Edit Mode**, creare una **Finestra** normale in stile chat popup di YouTube Studio con frame nativo Windows/macOS, con tasto separato.
- **Tipi e scorciatoie:** `OverlaySlot.popupBounds` e `ActivitySlot.popupBounds`; `PopupStates`; `SettingsChangedPayload.overlayPopups`/`activityPopups`; `ShortcutAction` aggiunge `'window'` con default `Control+Alt+W` ed etichette **Edit Mode (trasparente o modifica)** e **Mostra/nascondi la Finestra**; `ChatApi.togglePopupWindow`, `toggleActivityPopup`, `getPopupStates`; IPC `popup:toggle`, `popup:toggle-activity`, `popup:get-states`.
- **Configurazione:** `DEFAULT_POPUP_BOUNDS` 420×640 (chat) e `DEFAULT_ACTIVITY_POPUP_BOUNDS` 380×440 (feed), `sanitizePopupBounds` 280–3840 × 220–2160, `popupBounds` in ogni slot e nei sanitizzatori; `setOverlayPopupBounds`/`setActivityPopupBounds`; i vecchi salvataggi restano in Edit Mode e la Finestra parte chiusa.
- **Finestre (`src/main/windows.ts`):** mappe `popups` per overlay e `activityPopups` per il feed; `createPopupWindow`/`createActivityPopupWindow` con `frame: true`, `alwaysOnTop: false`, ridimensionabile/minimizzabile/massimizzabile/tutto schermo, `skipTaskbar: false`; URL `?window=popup&overlay=N` e `?window=popup&activity=N`; `showPopup`/`hidePopup`/`togglePopup`/`isPopupVisible` e equivalenti activity; `toggleAllPopups`; `getPopupStates`; salvataggio bounds con `getNormalBounds` (non memorizza lo stato “tutto schermo”); distruzione popup quando l’overlay/feed resta vuoto; inclusione in click-through, esclusione cattura, diffusione eventi e mittenti fidati.
- **Renderer:** `main.tsx` instrada le Finestre verso `OverlayApp popup` / `ActivityApp popup`; niente header/toolbar/occhio/X/maniglie finte; sfondo nero pieno; titolo `${APP_NAME} - Chat` / `Overlay N` / `Feed attività N`; `body.popup-window`, `.overlay-shell.is-popup`; Edit Mode con bordo `2px solid #494949`, rimossi i quadrati `::after` ma restano le zone `.resize-handle` invisibili (14 px angoli, 6 px lati) con cursori di ridimensionamento.
- **Impostazioni e tray:** interruttore **Edit Mode**, pulsanti **Apri Finestra**/**Chiudi Finestra**, stato **Finestra aperta/chiusa** per overlay e feed; voce tray **Finestra (`Ctrl+Alt+W`)** e **Edit Mode (tutto)**; guida al primo avvio aggiornata con **Edit Mode** e `Ctrl+Alt+W` (tasti in colonna); nota **Overlay trasparenti all’avvio** aggiornata.
- **Diagnostica:** stato riporta **Edit Mode**/trasparente e **Finestra: aperta/chiusa** per overlay e feed.
- **Smoke test (`npm.cmd run smoke` → `ok: true`):** `editVisualOk` (etichetta **Edit Mode**, bordo 2 px `#494949`, `::after` assente, angolo 14 px con cursore `nesw-resize`, trascinamento che ridimensiona ancora); `popupOk` (toggle, `isAlwaysOnTop() === false`, ridimensionabile/minimizzabile/massimizzabile/tutto schermo, frame nativo verificato con `GetWindowLongPtr`/`hasNativeFrame`: `WS_CAPTION`, `WS_THICKFRAME`, `WS_MINIMIZEBOX`, `WS_MAXIMIZEBOX`, `WS_SYSMENU`; titolo `ChatDock - Chat`; URL `window=popup&overlay=1`; sfondo nero; niente comandi finti; messaggi demo presenti; `getPopupStates()`; bounds 520×700 salvati; `Ctrl+Alt+W` nasconde e riapre; X distrugge solo la Finestra lasciando vivo l’overlay; riapertura con scorciatoia); `activityPopupOk` (Finestra del feed con eventi demo, stessi controlli, X che lascia vivo il feed); `settingsPopupOk` (pulsanti **Apri Finestra**/**Chiudi Finestra** e stato); screenshot `%TEMP%\streamchat-smoke-popup.png`, `-edit.png`, `-settings-chat.png`, `-onboarding-controls.png`.
- **Correzioni accessorie:** rimossi i mojibake `attività`, `è`, `così`, `Modalità`, `Finché` in `src/main/windows.ts` e `src/shared/constants.ts`.
- **Installer e release:** `release/ChatDock-1.2.0-Setup.exe` (124.317.875 byte) e `release/latest.yml` (SHA-512 `ucvaNlizOOto+0nkv7h2ohJEd6QPtN1tAOfoui/3uca0lLodGFGEgkDt5DZy4o4YZjPyQ4xV+IRP3CCrytBXxg==`); installato con `/S` sopra la 1.1.0, versione file `1.2.0.0`, smoke test sull’app installata `ok: true` con `popupOk`, `activityPopupOk`, `settingsPopupOk`, `editVisualOk` e tutti i controlli precedenti; release GitHub **v1.2.0** e tag `v1.2.0`.
- **Documentazione:** `docs/ONDATA-5-FINESTRA-EDIT-MODE.md`; README e AGENTS aggiornati a 1.2.0.

## Assunzioni (da confermare)

- Si legge la chat pubblica del canale scelto, anche se non è dell'utente.
- Su Twitch e TikTok si collega un canale alla volta; su YouTube si possono collegare fino a 4 fonti e ogni canale può avere fino a 4 dirette insieme.
- Le chat si possono tenere insieme oppure dividere in 3 overlay al massimo; ogni piattaforma sta in un solo overlay.
- YouTube non richiede un progetto Google Cloud: si usa la pagina pubblica.
- Non serve un account Euler Stream nell'uso normale; una chiave gratuita può servire per uso intenso di TikTok.
- Interfaccia in italiano.

## Fasi

1. **Analisi e piano** — completata.
2. **Base e overlay demo** — completata e approvata: scaffold, finestra trasparente, tray, messaggi demo, impostazioni, installer.
3. **Overlay interattivo** — completata e approvata: modalità modifica, click-through, ridimensionamento, scorciatoie globali, persistenza, esclusione cattura, aspetto.
4. **Twitch** — completata e approvata: nome canale, chat anonima, cancellazioni, badge, emote native, live on/off, riconnessione.
5. **YouTube** — completata e approvata: nome canale, chat pubblica anonima, emoji, badge, cancellazioni, live on/off, riconnessione.
6. **TikTok** — completata e approvata: connessione con username, chat, badge, cancellazioni, live on/off, riconnessione, isolamento errori.
7. **Chat unificata ed emote** — completata: timeline unica, deduplica, scomparsa messaggi, emote Twitch/7TV/BTTV/FFZ, correzione YouTube con più dirette.
8. **Ondata 1 delle modifiche** — completata e approvata: overlay trasparente/finestra nera ricordata, occhio e X, testo fino a 56 px, icona del canale nella chat condivisa Twitch.
9. **Ondata 2.1 delle modifiche** — completata e approvata: chat separate in 2 o 3 overlay indipendenti, con menu "Mostra in", `Ctrl+Alt+1/2/3`, impostazioni e aspetto per overlay, migrazione automatica.
10. **Ondata 2.2 delle modifiche (activity feed)** — completata e approvata: finestra separata con sub, rinnovi, regali, raid e bit Twitch, `Ctrl+Alt+A`, scheda impostazioni, demo e test automatici.
11. **Ondata 3 di MODIFICHE.md** — completata: 3.1 nome/logo, 3.2 grafica con barra laterale (compresa la rifinitura 3.2.1), 3.4 aggiornamenti da Internet e 3.3 onboarding.
12. **Ondata 3.5 delle modifiche** — completata: impostazioni minimali, un pulsante per collegamento, YouTube a una riga, messaggi ed eventi che non scompaiono.
13. **Ondata 3.6 delle modifiche** — completata: feed attività anche per YouTube (Super Chat, Super Sticker, membri, abbonamenti regalati) e TikTok (regali, abbonamenti Super Fan), raggruppato per piattaforma.
14. **Ondata 3.7 delle modifiche** — completata: controllo aggiornamenti automatico all'avvio con popup centrato **Installa**/**Non ora**, overlay trasparenti all'avvio attivi per predefinito.
15. **Ondata 3.8 delle modifiche** — completata: menu a sei sezioni con aspetto chat dentro **Chat**, scorciatoie personalizzabili, feed attività in 2 o 3 finestre indipendenti.
16. **Collaudo finale** — completato: diagnostica, log locale senza segreti, demo mode, sicurezza, checklist finale, installer 1.0.0, README, tag v1.0.0.
17. **Ondata 4 — design Lamborghini** — completata: design da `awesome-design-md` scelto per vicinanza cromatica, `DESIGN.md` nella radice, nuova palette/tipografia/componenti, tema chiaro adattato, installer 1.1.0, documentazione.
18. **Ondata 5 — Finestra normale ed Edit Mode** — completata: niente quadrati in modifica e bordo 2 px, “Finestra nera” rinominata **Edit Mode**, nuova **Finestra** normale con frame nativo per chat e feed, `Ctrl+Alt+W`, installer 1.2.0, documentazione.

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
- `dist`: crea `release/ChatDock-1.2.0-Setup.exe` e `release/latest.yml`.
- Nota: su questo PC usare `npm.cmd`, non `npm`, perché PowerShell blocca `npm.ps1`.
- Se `git` non è nel PATH: `& 'C:\Program Files\Git\cmd\git.exe' ...`.

## Limiti noti

- **YouTube:** nessuna API ufficiale per la chat pubblica con il solo nome del canale: si usa la pagina web e un endpoint non ufficiale, che può rompersi.
- **YouTube:** la chat esiste solo durante una diretta; alcune dirette richiedono un account (età, iscritti, restrizioni geografiche).
- **YouTube:** con il nome del canale l'app collega tutte le dirette attive del canale, fino a 4; oltre 4 si possono incollare i link delle dirette desiderate.
- **YouTube:** le emoji personalizzate del canale non sono esposte; si possono mostrare solo le emoji Unicode.
- **Twitch:** le emote di 7TV, BetterTTV e FrankerFaceZ dipendono da servizi non ufficiali; se non rispondono mancano solo quelle emote.
- **TikTok:** API non ufficiale, dipendenza da Euler Stream, possibile rottura o cambio di limiti.
- **TikTok:** la chat esiste solo durante una diretta; solo testo, senza emote personalizzate; un solo canale alla volta.
- **Overlay multipli:** ogni piattaforma può stare in un solo overlay alla volta (niente duplicati) e gli overlay disponibili sono 3.
- **Feed attività:** gli eventi arrivano solo durante una diretta. YouTube espone Super Chat, Super Sticker, membri e abbonamenti regalati; TikTok regali e abbonamenti Super Fan; i follow non arrivano via IRC. Gli eventi restano solo in memoria e il feed è separato dalle chat: una o più finestre (fino a 3), non uno slot delle chat.
- **Scorciatoie:** una combinazione senza Ctrl, Alt o Shift non è accettata; una combinazione già usata da ChatDock o da un altro programma viene rifiutata e resta attiva quella di prima.
- **Giochi:** overlay non garantito su fullscreen esclusivo o giochi con anti-cheat.
- **Aggiornamenti:** solo nell'app installata, con repository GitHub pubblico e versione crescente; download completo (~119 MB); senza Internet il controllo fallisce senza bloccare l'app.
- **Aggiornamenti:** le notifiche di Windows possono essere disattivate sul PC; per questo l'avviso principale è la finestra dell'app **Aggiornamento disponibile**, che si vede sempre.
- **Guida al primo avvio:** è in italiano, compare una volta sola e riunisce spiegazioni e collegamenti; non sostituisce le impostazioni e non collega nulla senza il clic su **Collega**.
- **Aggiornamenti:** le release si pubblicano a mano (o con GitHub CLI) da questo PC; non c'è una pipeline automatica su GitHub Actions.
- **Installer:** non firmato, quindi Windows SmartScreen mostrerà un avviso. Le opzioni di firma (gratuite e a pagamento) sono spiegate in `docs/ONDATA-3-4-AGGIORNAMENTI.md`; la scelta resta all'utente.
- **Finestra normale:** è una finestra di Windows come le altre, quindi può finire dietro ad altre applicazioni; non è trasparente e non è click-through (il testo resta selezionabile). La X chiude solo quella Finestra e parte chiusa al riavvio.
- **Edit Mode:** bordi e angoli da trascinare sono invisibili (nessun quadrato); il ridimensionamento funziona su bordi/angoli della finestra, non sui bordi dello schermo.
- **Scorciatoie:** se un altro programma occupa `Ctrl+Alt+W`, ChatDock lo segnala in **Scorciatoie** e la Finestra si apre da tray o impostazioni.

## Prossimo passo

**Ondata 5 completata: versione 1.2.0 pronta.** Niente quadrati visibili in modifica, bordo 2 px, “Finestra nera” rinominata **Edit Mode**, nuova **Finestra** normale con frame nativo per chat e feed e scorciatoia `Ctrl+Alt+W`. Typecheck pulito, smoke test `ok: true` in sviluppo e sull’app installata (con `editVisualOk`, `popupOk`, `activityPopupOk`, `settingsPopupOk`), installer `ChatDock-1.2.0-Setup.exe` installato e verificato, release GitHub v1.2.0 e tag v1.2.0. In attesa della prova e dell’approvazione dell’utente.

**Dopo la 1.2.0:** eventuali nuove modifiche solo su richiesta esplicita dell'utente, una ondata alla volta.
