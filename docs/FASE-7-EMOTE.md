# Fase 7 — Chat unificata ed emote

## Obiettivo

Riunire in un’unica timeline i messaggi di **Twitch**, **YouTube** e **TikTok**, senza
duplicati e con la scomparsa automatica già prevista, e mostrare nella chat Twitch anche le
**emote di 7TV, BetterTTV e FrankerFaceZ**. In questa fase è stata inoltre corretta la
lettura di YouTube quando un canale ha **più dirette contemporanee**.

## 1. Timeline unificata

- Tutti i messaggi finiscono nella stessa lista dell’overlay, nell’ordine di arrivo.
- Ogni messaggio ha un identificatore con il prefisso della piattaforma:
  `twitch-…`, `youtube-…`, `tiktok-…`. La deduplica avviene su questo identificatore, quindi
  lo stesso messaggio non viene mostrato due volte.
- Un messaggio scompare dopo il tempo scelto nelle impostazioni (10–300 secondi).
- I messaggi sono tenuti solo in memoria: nessuno storico su disco.
- Le cancellazioni continuano a funzionare per piattaforma:
  - `chat:message-removed` rimuove un singolo messaggio;
  - la cancellazione di un utente rimuove i suoi messaggi della piattaforma;
  - su YouTube la cancellazione di un utente vale **solo per la diretta in cui è avvenuta**,
    così una moderazione in una live non tocca l’altra.
- Le prestazioni sono protette da:
  - massimo 100 messaggi conservati nel processo principale;
  - un limite analogo nel renderer;
  - componente `MessageItem` avvolto in `memo`, così i messaggi già mostrati non vengono
    ridisegnati a ogni nuovo arrivo.

## 2. Emote di terze parti su Twitch

### Sorgenti

| Servizio | Emote globali | Emote del canale |
| --- | --- | --- |
| BetterTTV | `api.betterttv.net/3/cached/emotes/global` | `api.betterttv.net/3/cached/users/twitch/<id>` |
| FrankerFaceZ | `api.frankerfacez.com/v1/set/global` | `api.frankerfacez.com/v1/room/id/<id>` |
| 7TV | `7tv.io/v3/emote-sets/global` | `7tv.io/v3/users/twitch/<id>` |

- Le emote del canale hanno la precedenza su quelle globali con lo stesso nome.
- Le emote native di Twitch restano invariate: la sostituzione avviene solo sulle parti di
  testo e solo su parole intere separate da spazi.
- L’identificatore numerico del canale è ricavato dalla stessa query pubblica già usata per
  lo stato Live/Offline (`TwitchChannelInfo.id`).

### Affidabilità

- Ogni richiesta ha un timeout di **8 secondi**.
- I tre servizi vengono interrogati in parallelo: se uno non risponde, gli altri continuano.
- I risultati restano in memoria per **30 minuti** (globali e per canale).
- All’avvio della chat l’app attende le emote al massimo **1,5 secondi**, poi mostra comunque
  i messaggi; le emote vengono applicate ai messaggi successivi.
- In caso di errore la chat funziona normalmente, semplicemente senza emote di terze parti.
- Le richieste avvengono **solo nel processo principale**; nessun token o account è richiesto.

### Sicurezza

La CSP delle immagini è stata estesa a:

- `https://cdn.7tv.app`
- `https://cdn.betterttv.net`
- `https://cdn.frankerfacez.com`

## 3. YouTube: tutte le dirette di un canale

### Problema

Un canale può avere **più dirette contemporanee** (per esempio una orizzontale e una
verticale). La pagina `/live` ne apre una sola e, in alcuni casi, non contiene il token
della chat: il risultato era una diretta senza chat o la diretta sbagliata.

### Soluzione

1. Con il **solo nome del canale** l’app legge la scheda **Live** del canale
   (`/<canale>/streams`), individua tutte le dirette attive e ne collega la chat, fino a
   **4 insieme**.
2. La scheda viene ricontrollata **ogni minuto**: una nuova diretta viene aggiunta da sola,
   una diretta finita viene scollegata.
3. Si possono anche incollare **link diretti**:
   - `https://www.youtube.com/watch?v=…`;
   - `https://youtu.be/…`;
   - `https://www.youtube.com/live/…`;
   - `https://www.youtube.com/shorts/…`.
   I link vengono salvati nella forma canonica `https://www.youtube.com/watch?v=<id>`.
4. Si possono collegare **fino a 4 fonti configurate**, una per riga (o separate da virgola):
   ogni canale può espandere fino a 4 dirette. Le voci duplicate vengono eliminate.
5. Ogni diretta ha un lettore indipendente: chat, stato Live/Offline e riconnessione separati.
6. Per trovare il token della chat l’app prova, nell’ordine:
   1. la pagina aperta (canale `/live` oppure video `watch`);
   2. la pagina `watch?v=<video>` se la prima non contiene la chat;
   3. la **chat popout** `live_chat?is_popout=1&v=<video>`, più leggera e più stabile.
7. I messaggi portano anche la fonte (`source`, cioè il video della diretta), usata per la
   cancellazione corretta e per i test automatici.
8. Se la scheda Live non elenca nulla, l’app prova comunque `/live` una volta: alcune dirette
   particolari non compaiono nella scheda.

### Interfaccia

- Il campo si chiama **Canale o link YouTube** ed è una casella multiriga.
- Con `@nomecanale` l’app collega automaticamente tutte le dirette attive del canale.
- La scheda spiega il comportamento e il limite di 4 dirette.
- Con più fonti lo stato mostra `N dirette · Live/Offline`.
- `Invio` va a capo (per più link); `Ctrl+Invio` avvia il collegamento.

## 4. File principali

- `src/main/twitch/emotes.ts` — caricamento e cache delle emote di terze parti.
- `src/main/twitch/live.ts` — identificatore del canale per le emote.
- `src/main/twitch/mapper.ts` — `applyThirdPartyEmotes` e mapping dei messaggi.
- `src/main/twitch/service.ts` — attesa massima iniziale e aggiornamento in background.
- `src/main/security.ts` — CSP per le immagini delle emote.
- `src/renderer/src/components/MessageItem.tsx` — componente memorizzato.
- `src/shared/youtube-channel.ts` — normalizzazione di canali, link e più fonti.
- `src/main/youtube/live.ts` — pagina del canale o del video, fallback e token chat.
- `src/main/youtube/discover.ts` — elenco delle dirette attive nella scheda Live del canale.
- `src/main/youtube/reader.ts` — lettore di una diretta e lettore di un canale con più dirette.
- `src/main/youtube/service.ts` — gestione di più lettori YouTube.
- `src/main/chat-store.ts` — deduplica e cancellazione per autore e fonte.
- `src/main/smoke.ts` — test automatici anche per emote e fonti YouTube multiple.

## 5. Verifiche eseguite

- TypeScript e compilazione: superati.
- Emote reali:
  - `pgl` (id `21681549`): **368 emote**;
  - `montanablack88` (id `45044816`): **819 emote**.
- URL emote reali: risposta `200 image/webp`.
- Chat IRC reale su `montanablack88`: 8 messaggi, **6 con emote di terze parti**.
- Test automatico: `emoteMapping.ok: true`, `twitchEmotesTest.count: 819`.
- Test automatico con diretta reale: emote 7TV (`cdn.7tv.app`) mostrata nell’overlay.
- YouTube — link diretti:
  - `https://www.youtube.com/watch?v=4t4AQ15yj1M`: chat letta, 65 messaggi nella prima pagina;
  - `https://www.youtube.com/live/4t4AQ15yj1M` e `https://youtu.be/…`: normalizzati allo stesso video.
- YouTube — normalizzazione multipla: canale + due link → 3 fonti, duplicati rimossi.
- YouTube — canale con più dirette: `@LofiGirl` ha restituito **4 dirette attive**,
  `@ChillhopMusic` 3 e `@NASA` 2; la chat ha ricevuto messaggi da più dirette insieme con la
  fonte corretta.
- YouTube — canale offline `@MrBeast`: nessuna diretta attiva, attesa senza errori.
- YouTube — canale inesistente: risposta `exists: false`.
- YouTube — fallback della chat: con una pagina principale senza token, l’app ha recuperato
  correttamente il token dalla chat popout (prova controllata con pagine reali salvate).
- Smoke test completo: `ok: true`.

## 6. Limiti

- 7TV, BetterTTV e FrankerFaceZ sono servizi **non ufficiali**: possono cambiare formato o
  non essere raggiungibili. In quel caso mancano solo le emote di terze parti.
- Le emote vengono abbinate a parole intere: non vengono riconosciute dentro altre parole.
- Su YouTube restano disponibili solo le **emoji Unicode**; le emoji personalizzate del canale
  non sono esposte dalla pagina pubblica.
- Il solo nome di un canale con più dirette ora le collega tutte (fino a 4); oltre 4 si
  possono incollare i link delle dirette desiderate.
- Ogni diretta aggiuntiva comporta una richiesta periodica in più: il limite di 4 mantiene
  il consumo contenuto.
