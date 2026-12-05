# Fase 6 — TikTok

## Obiettivo

Mostrare nell’overlay la chat pubblica di una **diretta TikTok** usando soltanto lo
**username**, senza login, senza account TikTok e senza chiavi personali. La chat viene
letta in modo **anonimo e in sola lettura**.

> TikTok non offre un modo ufficiale per leggere la chat pubblica con il solo username.
> Questa fase usa la libreria `tiktok-live-connector`, che si collega al servizio Webcast
> di TikTok e usa un servizio esterno di firma (**Euler Stream**). Funziona senza
> credenziali nell’uso normale, ma è un sistema **non ufficiale**: TikTok può cambiarlo o
> limitarlo. In quel caso l’app mostrerà un errore e la funzione potrà richiedere un
> aggiornamento.

## Come funziona

### 1. Username accettati

L’app accetta:

- lo username con o senza chiocciola: `@nomeutente`, `nomeutente`;
- l’indirizzo completo: `https://www.tiktok.com/@nomeutente`,
  `https://www.tiktok.com/@nomeutente/live`, `https://m.tiktok.com/@nomeutente`;
- lettere, numeri, punto e trattino basso, da 1 a 30 caratteri.

Vengono rifiutati i link brevi (`vm.tiktok.com`, `tiktok.com/t/...`) e i collegamenti a
video o foto, perché non contengono lo username.

### 2. Collegamento alla diretta

L’app crea una connessione con:

- `TikTokLiveConnection(username, { processInitialData: false, enableExtendedGiftInfo: false })`;
- controllo dello stato con `fetchIsLive()`;
- eventi `WebcastEvent.CHAT`, `WebcastEvent.IM_DELETE`, `WebcastEvent.STREAM_END`,
  `ControlEvent.CONNECTED`, `ControlEvent.DISCONNECTED`, `ControlEvent.ERROR`.

Se il canale è offline, l’app non apre la connessione e ricontrolla circa ogni minuto. Se
invece è in diretta, apre la chat e riceve i messaggi.

### 3. Messaggi e badge

I dati reali del proto v3 forniscono:

- `data.content` → testo del messaggio;
- `data.user.displayId` / `data.user.nickname` → autore (mostrato come `@nome`);
- `data.user.id` → identificatore dell’autore, usato per le cancellazioni;
- `data.common.createTime` → orario, convertito in millisecondi;
- `data.common.msgId` → identificatore del messaggio.

Badge riconosciuti:

| Dato TikTok | Badge |
| --- | --- |
| `userIdentity.isModeratorOfAnchor` | MOD |
| `userIdentity.isAnchor` | AUTORE |
| `user.verified` | VERIFICATO |
| `userIdentity.isSubscriberOfAnchor` oppure `user.subscribeInfo.isSubscribe` | SUB |
| `user.fansClub.data.clubName` | FAN |

Sono mostrati al massimo tre badge per messaggio. Il colore del nome viene scelto in modo
stabile dall’identificatore dell’autore, perché TikTok non lo fornisce.

### 4. Cancellazioni

`WebcastEvent.IM_DELETE` contiene:

- `deleteMsgIds` → rimuove i singoli messaggi;
- `deleteUserIds` → rimuove tutti i messaggi dell’autore.

### 5. Live/Offline e riconnessione

- Ogni circa 60 secondi l’app ricontrolla lo stato del canale mentre è offline.
- Quando la diretta parte, l’app apre automaticamente la chat.
- Se la diretta finisce (`STREAM_END`), l’app svuota la chat TikTok e torna ad attendere.
- Se la connessione cade, l’app riprova con attese crescenti (1–60 secondi).
- Se il canale non è raggiungibile per tre controlli consecutivi, l’app mostra un errore
  chiaro e smette di riprovare.
- I messaggi più vecchi di 2 minuti ricevuti all’apertura vengono scartati.

## Interfaccia

- Scheda **TikTok** nelle impostazioni:
  - campo **Username TikTok**;
  - pulsante **Connetti** / **Riprova** / **Riconnetti**;
  - pulsante **Scollega TikTok**;
  - stato: `Nessun canale`, `Connessione…`, `@nome · Live/Offline`, errore;
  - guida **Come funziona**.
- Nell’overlay l’etichetta di stato tiene conto anche di TikTok: **Live**, **Online**,
  **Connessione…**, **Demo** o **Offline**.
- I messaggi TikTok hanno il logo ciano di TikTok, il nome dell’autore, i badge, l’orario e
  il testo.

## File principali

| File | Contenuto |
| --- | --- |
| `src/shared/tiktok-username.ts` | normalizzazione dello username o dell’indirizzo |
| `src/main/tiktok/mapper.ts` | messaggi, badge e cancellazioni |
| `src/main/tiktok/service.ts` | connessione, stato, attesa Live, riconnessione, demo |
| `src/shared/types.ts` | `tiktokUsername`, `TikTokStatus`, API |
| `src/shared/constants.ts` | canali IPC TikTok |
| `src/main/config.ts` | salvataggio dello username in `config.json` |
| `src/main/ipc.ts` | validazione e comandi TikTok |
| `src/main/index.ts` | collegamento del servizio a overlay e impostazioni |
| `src/preload/index.ts` | API TikTok per il renderer |
| `src/renderer/src/SettingsApp.tsx` | scheda TikTok |
| `src/renderer/src/OverlayApp.tsx` | stato TikTok nell’overlay |
| `src/main/smoke.ts` | controlli automatici TikTok |

## Dipendenza

- `tiktok-live-connector` **2.5.0**, licenza **AGPL-3.0-only**.
- La libreria è **ESM-only**; Electron 45 la carica dal processo principale senza problemi.
- Non sono salvati token, cookie o credenziali TikTok.
- Euler Stream viene contattato solo per la firma delle richieste; nell’uso normale non
  serve una chiave personale. Un uso molto intenso può richiedere una chiave gratuita.

## Test eseguiti

- Controllo TypeScript e compilazione: superati.
- Test automatico completo: `ok: true`.
- Normalizzazione username e indirizzi: 8 casi verificati.
- Conversione di un messaggio reale: autore, testo, badge, cancellazione e orario corretti.
- Connessione reale al canale `tv_asahi_news`:
  - `fetchIsLive()` → `true`, ripetuto tre volte sulla stessa istanza;
  - connessione senza chiave personale;
  - messaggi ricevuti e convertiti;
  - messaggio TikTok comparso nell’overlay;
  - stato **TikTok · Live**;
  - scollegamento → `disconnected`.
- Canali offline: attesa della diretta senza errori bloccanti.
- Username non valido: rifiutato con messaggio chiaro.

## Rischi e limiti

- Sistema non ufficiale: TikTok può cambiare il protocollo o limitare Euler Stream.
- La chat esiste solo durante una diretta.
- Un solo canale TikTok alla volta.
- Solo testo: le emote personalizzate TikTok non sono mostrate.
- I badge dipendono dai dati forniti da TikTok e possono variare.
- L’uso intenso può incontrare i limiti del piano gratuito di Euler Stream.
