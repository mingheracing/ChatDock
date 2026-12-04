# Fase 1 — Analisi, piano e rischi

**Data:** 4 dicembre 2026
**Stato:** completata, in attesa di approvazione per la Fase 2
**Codice scritto:** nessuno

---

## 1. Obiettivo del progetto

Realizzare un'app desktop per Windows 11, con Electron e TypeScript, che unisca in un'unica finestra sovrapposta trasparente le chat live di Twitch, YouTube e TikTok.

Requisiti principali della v1:

- icona nella tray;
- popup trasparente sempre sopra le altre finestre;
- modalità modifica per spostare e ridimensionare;
- click-through (i clic passano alla finestra sottostante);
- scorciatoie globali;
- esclusione dalla cattura schermo;
- personalizzazione di aspetto e posizione;
- connessione automatica alle live;
- chat unificata in sola lettura;
- emote native Twitch e 7TV/BTTV/FFZ;
- installer `.exe` con electron-builder;
- budget zero.

Fuori dalla v1: alert, filtri, suoni, lettura vocale, conteggio spettatori, storico messaggi, multi-account.

---

## 2. Verifiche sulla documentazione

### 2.1 Twitch

- **Device Code Flow con client pubblico:** l'app si registra come *Public* e non usa un client secret. L'utente autorizza inserendo un codice sul sito Twitch.
- **Durate:** codice dispositivo valido 30 minuti; access token 4 ore; refresh token 30 giorni e monouso. Ogni rinnovo restituisce un nuovo refresh token.
- **Scope necessario:** `user:read:chat`.
- **Eventi chat:** `channel.chat.message`, `channel.chat.clear`, `channel.chat.clear_user_messages`, `channel.chat.message_delete`.
- **Eventi live:** `stream.online`, `stream.offline`; secondo la documentazione non richiedono scope aggiuntivi.
- **EventSub WebSocket:** massimo 3 connessioni per token utente, 300 iscrizioni per connessione, costo massimo 10. Dopo una riconnessione bisogna gestire il resubscribe.
- **Vantaggio:** la chat Twitch non consuma quota API giornaliera.

### 2.2 YouTube

- **OAuth desktop con PKCE:** redirect su `127.0.0.1` (loopback), scope `https://www.googleapis.com/auth/youtube.readonly`.
- **Personal mode:** progetto Google Cloud configurato una volta come *Personal*.
  - Nessuna verifica dell'app.
  - Nessun limite di 100 utenti.
  - Nessuna scadenza delle autorizzazioni dopo 7 giorni.
  - Nessuna schermata "app non verificata".
  - Funziona solo con l'account Google che ha creato il progetto.
- **Scoperta live:** `liveBroadcasts.list(mine=true)` costa 1 unità.
- **Chat:** `liveChatMessages.streamList` è server-streaming; il server chiude dopo circa 10 secondi; si riapre passando `nextPageToken`. Costa 5 unità per chiamata.
- **Quota:** 10.000 unità al giorno. `search.list` ha un bucket separato di 100 chiamate al giorno e va evitato.
- **Conto della quota:** 10.000 / 5 = 2.000 chiamate. A 10 secondi di intervallo: circa 5,5 ore. A 20 secondi: circa 11 ore. A 30 secondi: circa 16 ore.
- **Limite:** le emote personalizzate del canale non sono esposte dall'API; si possono mostrare solo le emoji Unicode.

### 2.3 TikTok

- **Libreria:** `tiktok-live-connector` (non ufficiale), versione 2.5.0 al momento della verifica, licenza **AGPL-3.0**.
- **Accesso:** solo username; nessuna password, nessun cookie, nessun session ID.
- **Firma:** tramite Euler Stream. Il piano gratuito prevede 1.500 richieste al giorno, 100 stanze distinte al giorno, 25 WebSocket simultanei e 10 CAPTCHA al giorno.
- **Rischi:** API non ufficiale, possibile rottura, dipendenza da un servizio esterno, licenza AGPL se l'app viene distribuita.
- **Decisione:** modulo isolato, disattivabile, con errori che non bloccano Twitch e YouTube.

### 2.4 Electron, Windows e installer

- **Finestra trasparente e sempre sopra:** supportata.
- **Click-through:** `win.setIgnoreMouseEvents(true, { forward: true })`. Su Windows il `forward` può smettere di funzionare se davanti c'è una finestra con privilegi più alti (Task Manager, installer).
- **Esclusione cattura:** `win.setContentProtection(true)` usa `WDA_EXCLUDEFROMCAPTURE` su Windows 10 2004 e successivi. La finestra viene rimossa dalla cattura; la modifica diventa effettiva alla composizione successiva.
- **Token:** `safeStorage` usa la protezione di Windows legata all'utente. I dati cifrati non sono leggibili da un altro utente o da un altro PC.
- **Scorciatoie globali:** `globalShortcut`.
- **Installer:** electron-builder con NSIS, `oneClick: false`, `perMachine: false` per installazione per-utente senza admin. Installer non firmato: SmartScreen mostrerà un avviso.

---

## 3. Architettura proposta

```text
Finestra overlay (React + TypeScript)
        ↕  ponte sicuro (preload, contextBridge)
Processo principale Electron
   ├─ Twitch (EventSub WebSocket)
   ├─ YouTube (OAuth + streamList)
   ├─ TikTok (modulo isolato)
   ├─ Emote (Twitch native + 7TV/BTTV/FFZ)
   ├─ Configurazione + safeStorage
   └─ Tray, scorciatoie, finestra impostazioni
```

### Scelte tecniche

- **Electron + TypeScript + React**, con Vite/electron-vite.
- **electron-builder** per l'installer NSIS.
- **Nessun server proprio, nessuna telemetria.**
- **Processo principale:** rete, token, riconnessioni, finestre, tray, scorciatoie.
- **Renderer:** solo interfaccia; non ha accesso a Node.js.
- **Preload:** espone un'API minima e tipizzata tramite `contextBridge`.
- **Configurazione:** file JSON in `app.getPath('userData')`; token cifrati con `safeStorage`.
- **Messaggi:** solo in memoria, buffer circolare, deduplica per ID, scomparsa dopo un tempo configurabile.
- **Supervisori per piattaforma:** stato, riconnessione con attesa crescente, errori isolati.

### Sicurezza

- `contextIsolation: true`
- `sandbox: true`
- `nodeIntegration: false`
- CSP restrittiva; immagini solo da domini consentiti.
- Nessun caricamento di codice remoto.
- Validazione degli input IPC.
- Log con redazione di token, codici dispositivo, client secret e chiavi API.
- Nessun segreto nel repository Git.

### Modello messaggio unificato

```ts
type Platform = 'twitch' | 'youtube' | 'tiktok';

interface ChatMessage {
  id: string;
  platform: Platform;
  channel: string;
  author: {
    id: string;
    name: string;
    color?: string;
    badges?: Badge[];
    avatarUrl?: string;
  };
  text: string;
  fragments: Fragment[]; // testo | emote | menzione
  timestamp: number;
  isModerator?: boolean;
  isOwner?: boolean;
  isSubscriber?: boolean;
}
```

Eventi supportati: nuovo messaggio, messaggio cancellato, chat svuotata, messaggi utente cancellati, stato live, stato provider, avviso quota.

### Emote

- **Twitch:** emote native dall'array `emotes` del messaggio; badge dal CDN Twitch.
- **7TV/BTTV/FFZ:** cataloghi del canale Twitch, cache, corrispondenza delle parole intere.
- **YouTube:** emoji Unicode; niente emote grafiche del canale (limite API).
- **TikTok:** emote fornite dal connector, se disponibili; altrimenti testo.
- **Sicurezza:** URL solo HTTPS e solo domini consentiti.

---

## 4. Piano a fasi

| Fase | Contenuto | Risultato verificabile | Commit |
|---|---|---|---|
| **2. Base e overlay demo** | Git/Node, scaffold, finestra trasparente, tray, messaggi demo, installer. | L'app si apre, mostra messaggi finti, si installa e disinstalla. | Sì |
| **3. Overlay interattivo** | Modifica, trascinamento, ridimensionamento, click-through, scorciatoie, persistenza, esclusione cattura, aspetto. | Scorciatoie e click-through funzionano; la posizione resta dopo il riavvio. | Sì |
| **4. Twitch** | Device Code, rinnovo token, EventSub, chat, cancellazioni, badge, emote native, live on/off, riconnessione. | Con una live Twitch reale i messaggi arrivano e si cancellano correttamente. | Sì |
| **5. YouTube** | Wizard Google Cloud Personal, OAuth PKCE, rinnovo token, scoperta live, `streamList`, controllo quota, riconnessione. | Con una live YouTube reale i messaggi arrivano; l'app avvisa sulla quota. | Sì |
| **6. TikTok** | Chiave Euler, connessione con username, chat, live on/off, riconnessione, isolamento. | Con una live TikTok i messaggi arrivano; un guasto TikTok non blocca le altre chat. | Sì |
| **7. Chat unificata ed emote** | Timeline unica, deduplica, scomparsa messaggi, emote Twitch/7TV/BTTV/FFZ, emoji YouTube, prestazioni. | Le tre chat convivono, ordinate, con emote e scomparsa messaggi. | Sì |
| **8. Collaudo finale** | Diagnostica, log, demo mode, sicurezza, checklist, installer finale, README/AGENTS, tag v1.0.0. | Checklist finale superata. | Sì + tag |

### Criteri di accettazione della Fase 8

- Persistenza degli account dopo il riavvio.
- Riconnessione automatica dopo perdita di rete.
- Overlay sopra un gioco in finestra senza bordi.
- Click-through verificato.
- Esclusione dalla cattura OBS verificata.
- Scomparsa dei messaggi dopo il tempo configurato.
- Isolamento degli errori: un provider guasto non blocca gli altri.
- Modalità demo funzionante senza account.
- Installer `.exe` installabile e disinstallabile.

---

## 5. Rischi e mitigazioni

| Rischio | Impatto | Mitigazione |
|---|---|---|
| Quota YouTube esaurita su live lunghe | Alto | Controllo quota in tempo reale; intervallo adattivo 10/20/30 secondi; avviso; stop a quota zero; documentazione. |
| TikTok/Euler cambiano API o limiti | Alto | Modulo isolato e disattivabile; messaggio chiaro; il resto dell'app continua. |
| Licenza AGPL di TikTok | Medio | Uso personale; se distribuita, sorgente disponibile o modulo sostituito. |
| Refresh token Twitch scade dopo 30 giorni di inattività | Medio | Rinnovo automatico; avviso; procedura di riconnessione. |
| Overlay su fullscreen esclusivo/anti-cheat | Medio | Documentare l'uso in finestra senza bordi; nessuna iniezione nel gioco. |
| OBS non esclude la finestra | Basso/Medio | `setContentProtection`; test con OBS Display Capture. |
| Setup troppo complicato | Alto | Wizard passo-passo, test connessione, modalità demo, messaggi semplici. |
| SmartScreen/antivirus | Basso | Installer per-utente; istruzioni per "Esegui comunque". |
| Token o segreti nei log | Alto | `safeStorage`, redazione log, CSP, `contextIsolation`, niente segreti in Git. |
| Memoria/CPU con molte emote | Medio | Buffer limitato, cache, caricamento pigro, limite messaggi. |
| Perdita connessione/duplicati | Medio | Backoff, deduplica per ID, `nextPageToken`. |
| Multi-monitor e scala Windows | Basso/Medio | Coordinate in DIP, controllo che la finestra resti in uno schermo valido. |

---

## 6. Prerequisiti

### Installati in Fase 1

- Git 2.56.1
- Node.js 26.14.0 LTS
- npm 11.21.3 (usare `npm.cmd`)

### Da creare, guidati, nelle fasi successive

1. **App Twitch** nel portale sviluppatori: Client ID pubblico, nessun secret. Circa 5 minuti; richiede 2FA.
2. **Progetto Google Cloud Personal mode** + client OAuth "Desktop" + YouTube Data API v3. Circa 15–20 minuti, una volta sola. Nessuna carta di credito.
3. **Account gratuito Euler Stream** + chiave API per TikTok. Circa 5 minuti, senza carta.
4. **Username TikTok** di una live pubblica per il test.

### Default dell'overlay (modificabili in Fase 3)

- Posizione: in alto a destra.
- Dimensione: circa 420×600 px.
- Sfondo: nero trasparente al 45%.
- Font: 16 px, testo bianco.
- Messaggi visibili: 60 secondi.
- Massimo 100 messaggi in memoria.
- Avvio automatico con Windows: disattivato.

---

## 7. Decisioni e assunzioni

Decisioni prese in Fase 1, sulla base delle raccomandazioni:

- Si leggono solo le live dei canali dell'utente.
- Una live per piattaforma alla volta.
- YouTube in Personal mode.
- TikTok con account gratuito Euler Stream.
- Uso personale sul PC dell'utente; nessuna distribuzione pubblica in v1.
- Nome: "StreamChat Overlay" per file/installer; "Chat Unificata" nell'interfaccia.

Queste decisioni sono modificabili prima della Fase 2.

---

## 8. Fonti principali

- Twitch EventSub WebSocket: <https://dev.twitch.tv/docs/eventsub/handling-websocket-events/>
- Twitch Device Code Flow: <https://dev.twitch.tv/docs/authentication/getting-tokens-oauth/>
- Twitch refresh token: <https://dev.twitch.tv/docs/authentication/refresh-tokens/>
- Twitch EventSub reference: <https://dev.twitch.tv/docs/eventsub/reference/>
- YouTube `liveChatMessages.streamList`: <https://developers.google.com/youtube/data/reference/rest/v3/liveChatMessages/streamList>
- YouTube quota: <https://developers.google.com/youtube/v3/determine_quota_cost>
- Google Personal mode: <https://support.google.com/cloud/answer/15549945>
- TikTok Live Connector: <https://github.com/zerodytrash/TikTok-Live-Connector>
- Euler Stream limiti: <https://www.eulerstream.com/api/docs/md/api/rate-limits>
- Euler Stream prezzi: <https://www.eulerstream.com/pricing>
- Electron BrowserWindow: <https://www.electronjs.org/docs/latest/api/browser-window>
- Electron safeStorage: <https://www.electronjs.org/docs/latest/api/safe-storage>
- electron-builder NSIS: <https://www.electron.build/nsis>
