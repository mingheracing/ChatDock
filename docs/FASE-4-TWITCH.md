# Fase 4 — Twitch

## Obiettivo

Collegare il canale Twitch dell’utente e mostrare nell’overlay la chat reale, con:

- login tramite **Device Code Flow** (nessun Client Secret);
- salvataggio del token **cifrato** con Windows;
- chat via **EventSub WebSocket**;
- cancellazione di singoli messaggi e di tutti i messaggi di un utente;
- badge, colore dell’autore ed **emote native di Twitch**;
- stato **Live/Offline** del canale;
- **rinnovo automatico** del token e **riconnessione** con attesa crescente.

## Cosa è stato realizzato

### 1. App Twitch dell’utente

L’app usa un **Client ID pubblico** creato dall’utente nella console sviluppatori di Twitch.
Il Client ID non è un segreto e viene salvato in `config.json`.

Non viene mai chiesto il **Client Secret**: il flusso usato è il Device Code Flow per client
pubblici, che non lo richiede.

### 2. Login Device Code

1. L’app chiede a Twitch un codice dispositivo (`POST https://id.twitch.tv/oauth2/device`).
2. Mostra il codice utente e apre `https://www.twitch.tv/activate` (con il codice già incluso
   nell’indirizzo).
3. L’utente conferma i permessi sul sito Twitch.
4. L’app scambia il codice dispositivo con la coppia access token / refresh token
   (`POST https://id.twitch.tv/oauth2/token`).
5. Il token viene salvato in `%APPDATA%\Chat Unificata\twitch-token.bin`, cifrato con
   `safeStorage` (DPAPI su Windows).

Scope richiesto: **`user:read:chat`**.

### 3. Rinnovo del token

- L’access token Twitch dura circa **4 ore**.
- Alla connessione l’app verifica il token con `GET https://id.twitch.tv/oauth2/validate` e
  controlla che lo scope `user:read:chat` sia presente.
- L’app lo rinnova in anticipo, qualche minuto prima della scadenza.
- Il refresh token del Device Code Flow è **monouso**: a ogni rinnovo viene salvato quello nuovo.
- Se il refresh token non è più valido (per esempio dopo **30 giorni di inattività**), l’app
  cancella il token e chiede di ricollegare l’account.

### 4. EventSub WebSocket

Alla connessione l’app:

1. apre `wss://eventsub.wss.twitch.tv/ws`;
2. attende il messaggio `session_welcome` con l’identificatore di sessione;
3. crea le sottoscrizioni con `POST https://api.twitch.tv/helix/eventsub/subscriptions`.

Sottoscrizioni create:

| Tipo | Uso |
| --- | --- |
| `channel.chat.message` | messaggi della chat |
| `channel.chat.clear` | cancellazione di tutta la chat |
| `channel.chat.clear_user_messages` | cancellazione dei messaggi di un utente |
| `channel.chat.message_delete` | cancellazione di un singolo messaggio |
| `stream.online` | il canale va in diretta |
| `stream.offline` | il canale smette la diretta |

La connessione gestisce anche:

- **keepalive** con controllo di inattività;
- richiesta di **riconnessione** di Twitch (`session_reconnect`) su un secondo socket;
- **revoca** di una sottoscrizione;
- chiusura e riconnessione con attesa crescente (1, 2, 4… fino a 60 secondi).

### 5. Interfaccia

- Nuova scheda **Twitch** nelle impostazioni, con:
  - stato del collegamento (Non collegato, In attesa, Connessione…, Collegato, Errore);
  - campo **Client ID** con pulsante Salva;
  - codice dispositivo con pulsanti **Apri pagina Twitch**, **Copia codice**, **Annulla**;
  - pulsanti **Collega Twitch**, **Scollega Twitch**, **Riprova**;
  - guida passo-passo per creare l’app Twitch.
- Nell’overlay l’etichetta di stato mostra **Live**, **Twitch**, **Connessione…**, **Demo** o
  **Offline**.
- I messaggi Twitch mostrano badge (AUTORE, MOD, VIP, SUB, FONDATORE, PARTNER, …), colore
  dell’autore, orario, testo ed **emote**.
- La modalità demo e Twitch non convivono: attivando la demo la connessione Twitch viene
  sospesa (il token resta salvato); disattivandola, se il token esiste, l’app si ricollega.

### 6. Sicurezza

- Token solo in `twitch-token.bin` cifrato, mai in `config.json` e mai nei log.
- Nessun Client Secret nel programma.
- Il codice dispositivo e gli indirizzi di verifica sono validati prima di aprire il browser.
- La CSP consente solo le immagini della CDN ufficiale delle emote Twitch
  (`https://static-cdn.jtvnw.net`).

## File principali

| File | Contenuto |
| --- | --- |
| `src/main/twitch/api.ts` | Device Code, refresh, revoca, Helix, EventSub |
| `src/main/twitch/token-store.ts` | salvataggio cifrato del token |
| `src/main/twitch/eventsub.ts` | WebSocket, keepalive, riconnessione |
| `src/main/twitch/mapper.ts` | eventi Twitch → messaggi, badge, emote |
| `src/main/twitch/service.ts` | orchestrazione di login, stato e riconnessione |
| `src/main/index.ts` | collegamento del servizio, demo e notifiche |
| `src/main/ipc.ts` | handler IPC di Twitch e appunti |
| `src/preload/index.ts` | API tipizzate per il renderer |
| `src/renderer/src/SettingsApp.tsx` | scheda Twitch |
| `src/renderer/src/OverlayApp.tsx` | stato Live/Demo/Offline |
| `src/renderer/src/components/MessageItem.tsx` | rendering di testo ed emote |
| `src/renderer/src/styles.css` | stili della scheda e delle emote |

## Procedura per l’utente

1. Aprire <https://dev.twitch.tv/console/apps> e accedere con il proprio account Twitch.
2. Cliccare **Registra la tua applicazione**.
3. Compilare:
   - **Nome:** `Chat Unificata`;
   - **URL di reindirizzamento OAuth:** `http://localhost`;
   - **Categoria:** `Chat Bot`;
   - **Client Type:** `Public`.
4. Creare l’app e copiare il **Client ID**.
5. Nell’app: **Impostazioni → Twitch**, incollare il Client ID e premere **Salva**.
6. Premere **Collega Twitch**.
7. Nella pagina Twitch inserire il codice mostrato (di solito è già compilato) e confermare.
8. Aprire una diretta sul proprio canale: i messaggi compaiono nell’overlay.

## Test eseguiti

- Controllo TypeScript (`typecheck`): superato.
- Compilazione (`build`): superata.
- Test automatico completo (`smoke`): `ok: true`.
  - scheda Twitch presente nelle impostazioni;
  - stato iniziale `disconnected`;
  - Client ID non valido rifiutato.
- **Handshake EventSub reale** verso `wss://eventsub.wss.twitch.tv/ws`: ricevuto
  `session_welcome` con identificatore di sessione, nessun errore e nessuna chiusura imprevista.
- **Mapper** provato con un evento di esempio: badge MOD/SUB/VIP, colore autore, testo ed emote
  convertiti correttamente.
- **Endpoint OAuth** provato con un Client ID non valido: Twitch risponde `400 invalid client`,
  gestito come errore di configurazione.
- **URL emote** verificato: `200 image/png`.

## Non ancora verificato

La prova **end-to-end con un account reale** (autorizzazione Device Code e arrivo dei messaggi
in chat) richiede il Client ID dell’utente e la sua conferma sul sito Twitch. Va eseguita prima
di considerare la fase approvata.

## Limiti

- Si legge solo la chat del **proprio canale**.
- Una sola live Twitch alla volta.
- Solo emote native di Twitch; 7TV/BTTV/FFZ arriveranno nella fase della chat unificata.
- Il refresh token scade dopo 30 giorni di inattività: in quel caso serve ricollegare l’account.
- Se Twitch cambia le API o le sottoscrizioni, la connessione può richiedere aggiornamenti.
- L’installer 0.3.0 verrà creato solo dopo la prova reale e l’approvazione.
