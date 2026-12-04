# Fase 4 — Twitch

## Obiettivo

Mostrare nell’overlay la chat reale di un canale Twitch usando **solo il nome del canale**,
senza login, token o Client ID. La chat pubblica viene letta in modo **anonimo e in sola
lettura**, come fanno molti overlay per streamer.

## Come funziona

### 1. Connessione anonima

L’app apre una connessione WebSocket a:

```text
wss://irc-ws.chat.twitch.tv:443
```

Poi invia:

```text
PASS SCHMOOPIIE
NICK justinfan12345
USER justinfan12345 0 * :justinfan12345
CAP REQ :twitch.tv/tags twitch.tv/commands
JOIN #iltuocanale
```

`justinfan` è la convenzione ufficiale di Twitch per le connessioni anonime in sola lettura.
Non serve alcun account e non viene salvato alcun token.

Con `twitch.tv/tags` Twitch allega a ogni messaggio le informazioni utili:

- identificatore del messaggio;
- nome visualizzato e identificatore dell’autore;
- colore scelto dall’autore;
- badge (AUTORE, MOD, VIP, SUB, FONDATORE, PARTNER, …);
- elenco delle emote con la posizione nel testo;
- orario del messaggio.

### 2. Messaggi e cancellazioni

| Comando IRC | Uso |
| --- | --- |
| `PRIVMSG` | nuovo messaggio in chat |
| `CLEARCHAT` | cancella tutta la chat oppure i messaggi di un utente |
| `CLEARMSG` | cancella un singolo messaggio |
| `NOTICE` | avviso di Twitch (canale sospeso, connessione rifiutata) |
| `PING` | keepalive: l’app risponde con `PONG` |
| `RECONNECT` | Twitch chiede di riaprire la connessione |

Le emote native vengono mostrate con l’immagine ufficiale:

```text
https://static-cdn.jtvnw.net/emoticons/v2/<id>/default/dark/2.0
```

### 3. Stato Live/Offline

La chat IRC non dice se il canale è in diretta. Per questo l’app interroga l’endpoint pubblico
usato dal sito di Twitch:

```text
https://gql.twitch.tv/gql
```

La query controlla se il canale esiste e se ha una diretta attiva. Viene ripetuta circa ogni
minuto. Il Client ID incluso nella richiesta è quello pubblico del sito Twitch: non è un
segreto e non appartiene all’utente.

Se questa richiesta non funziona, la chat continua comunque a funzionare: solo l’indicazione
Live/Offline può restare non aggiornata.

### 4. Riconnessione

- Se la connessione si chiude, l’app riprova dopo 1, 2, 4… secondi, fino a un massimo di 60.
- Se Twitch non invia nulla per 10 minuti, la connessione viene considerata morta e riaperta.
- Se il canale non esiste, l’app mostra un errore chiaro e non continua a riprovare.
- Se Twitch chiede una riconnessione, l’app la esegue subito.

## Interfaccia

- Scheda **Twitch** nelle impostazioni:
  - campo **Canale Twitch** (accetta anche un indirizzo completo);
  - pulsante **Connetti** / **Riprova**;
  - pulsante **Scollega Twitch**;
  - stato: Nessun canale, Connessione…, `twitch.tv/nome · Live/Offline`, errore;
  - guida **Come funziona**.
- Nell’overlay l’etichetta di stato mostra **Live**, **Twitch**, **Connessione…**, **Demo** o
  **Offline**.
- I messaggi mostrano badge, colore dell’autore, orario, testo ed emote.
- La modalità demo e Twitch non convivono: attivando la demo la connessione viene sospesa;
  disattivandola, se c’è un canale salvato, l’app si ricollega.

## File principali

| File | Contenuto |
| --- | --- |
| `src/main/twitch/irc.ts` | WebSocket IRC, parser delle righe, keepalive |
| `src/main/twitch/mapper.ts` | messaggi IRC → messaggi dell’overlay, badge ed emote |
| `src/main/twitch/live.ts` | controllo canale e stato Live/Offline |
| `src/main/twitch/service.ts` | orchestrazione, stato e riconnessione |
| `src/shared/twitch-channel.ts` | normalizzazione del nome del canale |
| `src/main/index.ts` | collegamento del servizio, demo e notifiche |
| `src/main/ipc.ts` | handler IPC di Twitch |
| `src/preload/index.ts` | API tipizzate per il renderer |
| `src/renderer/src/SettingsApp.tsx` | scheda Twitch |
| `src/renderer/src/OverlayApp.tsx` | stato Live/Demo/Offline |
| `src/renderer/src/components/MessageItem.tsx` | rendering di testo ed emote |
| `src/renderer/src/styles.css` | stili della scheda e delle emote |

## Procedura per l’utente

1. Aprire **Impostazioni → Twitch** (`Ctrl+Alt+S`).
2. Scrivere il nome del canale, per esempio `iltuocanale`.
   - Va bene anche `https://www.twitch.tv/iltuocanale`.
3. Premere **Connetti**.
4. Aprire il canale su Twitch: i nuovi messaggi compaiono nell’overlay.
5. Per fermare la lettura, premere **Scollega Twitch**. Il nome del canale resta salvato.

Non serve creare alcuna applicazione su Twitch e non viene chiesta alcuna password.

## Test eseguiti

- Controllo TypeScript (`typecheck`): superato.
- Compilazione (`build`): superata.
- Test automatico completo (`smoke`): `ok: true`.
  - scheda Twitch presente nelle impostazioni;
  - stato iniziale `disconnected`;
  - nome canale non valido rifiutato.
- **Connessione IRC reale** al canale `pgl`: connessione riuscita e **25 messaggi ricevuti in
  20 secondi**, con autore, colore e orario corretti.
- **Mapper** provato con una riga IRC di esempio: badge MOD/SUB, colore, testo e due emote
  convertiti correttamente.
- **Canale inesistente**: l’app mostra “Canale Twitch … non trovato” e non resta in attesa.
- **Canale vuoto**: l’app chiede di inserire il nome.
- **Stato Live/Offline** verificato tramite l’endpoint pubblico: canale in diretta riconosciuto
  e canale offline riconosciuto.
- **URL emote** verificato: `200 image/png`.

## Limiti

- Un solo canale Twitch alla volta.
- Chat in **sola lettura**: l’app non può inviare messaggi.
- Solo emote native di Twitch; 7TV/BTTV/FFZ arriveranno con la chat unificata.
- Il nome del canale può contenere solo lettere, numeri e trattino basso (1–25 caratteri).
- Lo stato Live/Offline può richiedere fino a un minuto e dipende da un endpoint pubblico di
  Twitch.
- Se Twitch cambia il protocollo IRC o l’endpoint pubblico, la connessione può richiedere
  aggiornamenti.
