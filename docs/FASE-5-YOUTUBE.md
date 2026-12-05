# Fase 5 — YouTube

## Obiettivo

Mostrare nell’overlay la chat pubblica di una **diretta YouTube** usando soltanto il
**nome del canale**, senza login Google, senza chiave API personale e senza account.
La chat viene letta in modo **anonimo e in sola lettura**.

> YouTube non offre un modo ufficiale per leggere la chat pubblica con il solo nome del
> canale. Questa fase usa la stessa pagina web pubblica di YouTube e l’endpoint che il
> sito usa per aggiornare la chat. Funziona senza credenziali, ma è un sistema **non
> ufficiale**: YouTube può cambiarlo o limitarlo. In quel caso l’app mostrerà un errore
> e la funzione potrà richiedere un aggiornamento.

## Come funziona

### 1. Ricerca della diretta

L’app apre la pagina:

```text
https://www.youtube.com/@iltuocanale/live?hl=en
```

Sono accettati anche:

- il nome semplice: `iltuocanale`;
- l’indirizzo completo: `https://www.youtube.com/@iltuocanale/live`;
- un identificatore di canale: `UC...` oppure `https://www.youtube.com/channel/UC...`;
- gli indirizzi `/c/nome` e `/user/nome`.

Dalla pagina l’app legge:

- `ytInitialPlayerResponse`, per sapere se c’è una diretta e quale video è;
- `ytInitialData`, per trovare la chat della diretta;
- `INNERTUBE_API_KEY` e `INNERTUBE_CLIENT_VERSION`, usati dal sito web di YouTube.

La diretta è riconosciuta da `videoDetails.isLive` oppure da
`microformat.playerMicroformatRenderer.liveBroadcastDetails.isLiveNow`.

### 2. Lettura della chat

Dalla pagina viene estratto il token della chat:

```text
ytInitialData → contents → twoColumnWatchNextResults → conversationBar
              → liveChatRenderer → continuations → reloadContinuationData → continuation
```

Poi l’app invia il token a:

```text
https://www.youtube.com/youtubei/v1/live_chat/get_live_chat?key=...
```

La risposta contiene:

- `actions`: i nuovi messaggi e le cancellazioni;
- `continuations`: il token per la richiesta successiva e il tempo consigliato.

L’intervallo tra una richiesta e la successiva è compreso tra 2 e 15 secondi, in base a
quanto indicato da YouTube (di solito 10 secondi).

### 3. Messaggi, emoji e badge

Ogni messaggio contiene:

- nome dell’autore (spesso con `@`);
- colore del nome, se YouTube lo fornisce;
- badge: **AUTORE**, **MOD**, **VIP**, **VERIFICATO**, **SUB**, **FONDATORE**, **MEMBRO**;
- testo ed emoji Unicode;
- orario.

Le emoji Unicode vengono mostrate con l’immagine ufficiale di Google:

```text
https://fonts.gstatic.com/s/e/notoemoji/...
```

Le emoji personalizzate del canale non sono esposte da YouTube: si possono mostrare solo
le emoji Unicode.

### 4. Cancellazioni

| Azione YouTube | Effetto nell’overlay |
| --- | --- |
| `markChatItemAsDeletedAction` | rimuove un messaggio |
| `removeChatItemAction` | rimuove un messaggio |
| `markChatItemsByAuthorAsDeletedAction` | rimuove tutti i messaggi di un autore |
| `removeChatItemByAuthorAction` | rimuove tutti i messaggi di un autore |

### 5. Live/Offline e riconnessione

- Ogni circa 60 secondi l’app ricontrolla la pagina del canale.
- Se il canale è **offline**, l’app resta collegata e attende l’inizio della diretta.
- Quando la diretta parte, l’app apre automaticamente la chat.
- Se la diretta finisce, l’app svuota la chat di YouTube e torna ad attendere.
- Se la chat si interrompe, l’app riprova con attese crescenti (1–60 secondi).
- Se il token della chat scade, l’app riapre la pagina della diretta e ne ottiene uno nuovo.
- Se il canale non esiste, l’app mostra un errore chiaro e non continua a riprovare.

## Interfaccia

- Scheda **YouTube** nelle impostazioni:
  - campo **Canale YouTube**;
  - pulsante **Connetti** / **Riprova** / **Riconnetti**;
  - pulsante **Scollega YouTube**;
  - stato: `Nessun canale`, `Connessione…`, `nome · Live/Offline`, errore;
  - guida **Come funziona**.
- Nell’overlay l’etichetta di stato mostra **Live**, **Online**, **Connessione…**, **Demo**
  o **Offline**.
- I messaggi YouTube hanno il logo rosso di YouTube, il nome dell’autore, i badge,
  l’orario e il testo con le emoji.

## File principali

| File | Contenuto |
| --- | --- |
| `src/shared/youtube-channel.ts` | normalizzazione del nome o dell’indirizzo del canale |
| `src/main/youtube/parse.ts` | lettura dei JSON nella pagina e ricerca delle proprietà |
| `src/main/youtube/live.ts` | pagina `/live`, diretta, token della chat |
| `src/main/youtube/chat.ts` | richiesta dei nuovi messaggi e del token successivo |
| `src/main/youtube/mapper.ts` | messaggi, badge, emoji e cancellazioni |
| `src/main/youtube/service.ts` | orchestrazione, stato, Live/Offline e riconnessione |
| `src/main/index.ts` | collegamento del servizio, demo e notifiche |
| `src/main/ipc.ts` | handler IPC di YouTube |
| `src/preload/index.ts` | API tipizzate per il renderer |
| `src/renderer/src/SettingsApp.tsx` | scheda YouTube |
| `src/renderer/src/OverlayApp.tsx` | stato Live/Online/Demo/Offline |
| `src/renderer/src/styles.css` | stili della scheda YouTube |

## Procedura per l’utente

1. Aprire **Impostazioni → YouTube** (`Ctrl+Alt+S`).
2. Scrivere il nome del canale:
   - `@iltuocanale`;
   - `iltuocanale`;
   - oppure incollare `https://www.youtube.com/@iltuocanale`.
3. Premere **Connetti**.
4. Se il canale è in diretta, i nuovi messaggi compaiono nell’overlay.
5. Se il canale è offline, l’app attende e si collega quando la diretta parte.
6. Per fermare la lettura, premere **Scollega YouTube**. Il nome del canale resta salvato.

Non serve creare un progetto Google Cloud, non serve una chiave API e non viene chiesta
alcuna password.

## Test eseguiti

- Controllo TypeScript (`typecheck`): superato.
- Compilazione (`build`): superata.
- Test automatico completo (`smoke`): `ok: true`.
  - scheda YouTube presente nelle impostazioni;
  - stato iniziale `disconnected`;
  - nome canale non valido rifiutato;
  - loghi delle tre piattaforme presenti.
- **Diretta reale `@SkyNews`**: 17 messaggi ricevuti e convertiti.
- **Diretta reale `@LofiGirl`**: 59 messaggi ricevuti; emoji Unicode riconosciute e
  mostrate con l’immagine ufficiale.
- **Badge**: conversione verificata con un messaggio di esempio (MEMBRO, MOD, AUTORE).
- **Cancellazioni**: conversione verificata con azioni di esempio (messaggio e autore).
- **Canale offline `@MrBeast`**: stato `connected`, `live: false`, messaggio di attesa.
- **Canale inesistente `@zzzznotexist12345`**: stato `error` con messaggio chiaro.
- **App completa**: avvio reale, collegamento a `@LofiGirl`, messaggi comparsi
  nell’overlay, stato **Live**, loghi YouTube, scheda impostazioni con **LofiGirl · Live**
  e pulsante **Scollega YouTube**.
- **Scollegamento**: stato restituito a `disconnected`.

## Limiti

- YouTube non espone la chat pubblica con un’API ufficiale basata sul solo nome del
  canale: l’app usa la pagina web pubblica e un endpoint non ufficiale. Può smettere di
  funzionare se YouTube cambia il sito.
- La chat esiste solo durante una diretta.
- Alcune dirette possono richiedere l’accesso a un account (per esempio per limiti di
  età, chat riservata agli iscritti o restrizioni geografiche): in questi casi la chat
  non è disponibile.
- Un solo canale YouTube alla volta.
- Chat in **sola lettura**: l’app non può inviare messaggi.
- Solo emoji Unicode; le emoji personalizzate del canale non sono disponibili.
- Lo stato Live/Offline può richiedere fino a un minuto.
- L’app non salva alcun token e non accede all’account Google.
