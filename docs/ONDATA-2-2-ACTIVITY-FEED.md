# Ondata 2.2 — Activity feed (versione 0.9.0)

## Cosa è stato chiesto

Un **activity feed** separato dalle chat, con gli eventi della diretta:

- eventi **Twitch** (per ogni piattaforma solo ciò che l’API consente davvero);
- opzioni per **durata**, **numero massimo di eventi a schermo** e **icona per tipo di evento**;
- stesse regole degli overlay: **trasparenza, click-through, posizione, stile**;
- **overlay dedicato**, non assegnabile alle chat.

## Scelte fatte

- **Finestra separata:** l’activity feed è una quarta finestra indipendente. Non occupa Overlay 1, 2 o 3 e non si può assegnare con il menu **Mostra in**.
- **Eventi supportati:** nuovi abbonamenti (`sub`), rinnovi (`resub`), abbonamenti regali singoli e multipli (`subgift`/`submysterygift`), raid (`raid`) e bit (`PRIVMSG` con tag `bits`).
- **Eventi non disponibili:** i **follow** non arrivano con la connessione anonima; YouTube e TikTok non espongono questi eventi con il solo nome del canale. L’interfaccia lo dice chiaramente.
- **Modalità:** ogni feed ha la modalità **trasparente** o **finestra nera**, ricordata al riavvio, con click-through nella modalità trasparente e esclusione dalla cattura.
- **Posizione e dimensione:** proprie del feed, salvate in `config.json`; all’avvio compare in basso a sinistra per non coprire le chat. Il ridimensionamento in modalità finestra usa le stesse otto maniglie.
- **Aspetto:** opacità, dimensione del testo (12–56 px) e durata degli eventi (5–120 s), indipendenti dalle chat.
- **Massimo eventi:** da 1 a 10, con i più recenti in basso.
- **Tipi di evento:** ogni tipo si può spegnere con un interruttore nella scheda **Activity feed**.
- **Scorciatoia:** `Ctrl+Alt+A` mostra o nasconde il feed. La voce è presente anche nella tray.
- **Demo:** quando la modalità demo è attiva, all’avvio compaiono tre eventi finti (abbonamento, rinnovo, regalo) e poi ne arriva uno circa ogni cinque messaggi, così la funzione si vede senza una diretta.

## Come funziona

### Processo principale

- `src/shared/types.ts`: `ActivityKind`, `ActivityEvent`, `ActivitySettings`, `ActivitySettingsPatch`; `AppSettings.activity`; `activityVisible` in `SettingsChangedPayload`; nuovi metodi di `ChatApi`.
- `src/shared/constants.ts`: canali IPC `activity:*` e testi `ACTIVITY_KIND_META`.
- `src/main/config.ts`: valori predefiniti di `activity`, sanitizzazione e salvataggio (`enabled`, `mode`, `bounds`, `appearance`, `maxEvents`, `events`).
- `src/main/activity-store.ts`: eventi in memoria (massimo 100, nessuno storico su disco) con deduplica per identificatore.
- `src/main/twitch/activity.ts`: converte `USERNOTICE` (sub, resub, subgift, submysterygift, raid) e `PRIVMSG` con `bits` in `ActivityEvent`; ignora tutto il resto.
- `src/main/twitch/service.ts`: legge ogni messaggio IRC e passa gli eventi al gestore dell’app.
- `src/main/demo.ts`: eventi finti per la demo.
- `src/main/windows.ts`: finestra `activity` creata e distrutta da `syncActivity()`, con `showActivity`/`hideActivity`/`toggleActivity`, `setActivityMode`, `get/setActivityBounds`, `resetActivityPosition`, `sendToActivity`.
- `src/main/shortcuts.ts`: azione `activity`, `Control+Alt+A`.
- `src/main/tray.ts`: voce **Activity feed (Ctrl+Alt+A)**.
- `src/main/ipc.ts` e `src/preload/index.ts`: impostazioni, posizione, modalità, mostra/nascondi, stato e ultimi eventi.
- `src/main/index.ts`: collega Twitch, demo, store, finestre, tray e IPC; al cambio della demo il feed viene svuotato, come per i messaggi finti.

### Interfaccia

- `src/renderer/src/ActivityApp.tsx`: feed con icona per tipo di evento, orario, logo Twitch, nome del tipo e testo già pronto in italiano. In modalità finestra mostra intestazione, toolbar con dimensione testo e maniglie.
- `src/renderer/src/main.tsx`: con `?window=activity` apre il feed.
- `src/renderer/src/SettingsApp.tsx`: scheda **Activity feed** con interruttore generale, tipi di evento, finestra nera, mostra/nascondi, ripristina posizione, massimo eventi, opacità, testo, durata e ripristina aspetto.
- `src/renderer/src/styles.css` e `components/Icons.tsx`: stili e icone (stella, rinnovo, regalo, raid, bit).

## Risultato dei test

- Controllo TypeScript e compilazione: superati.
- Parser deterministico con righe IRC di esempio: sub, rinnovo con mesi, regalo multiplo con quantità, raid con spettatori, bit con quantità; **follow** e messaggi normali scartati.
- Test automatico completo: `ok: true` con:
  - finestra dell’activity creata solo quando attiva;
  - tre eventi demo mostrati subito;
  - filtro dei tipi (spegnendo i nuovi abbonamenti spariscono solo quelli);
  - massimo eventi rispettato (2 eventi con impostazione a 2);
  - modalità finestra nera con pixel alfa **255** e clic trattenuti;
  - ritorno trasparente con click-through reale;
  - `Ctrl+Alt+A` nasconde e riapre il feed;
  - chiusura della finestra quando il feed viene spento;
  - testi della scheda impostazioni presenti.
- Screenshot: `%TEMP%\streamchat-smoke-activity.png`.
- Verifica sulla versione **installata**: smoke test `ok: true`, activity feed con 3 eventi demo, filtro, finestra nera, trasparenza e `Ctrl+Alt+A`; avvio con Windows attivato e ripristinato.

## Prove reali sugli eventi Twitch

Prima di implementare è stata verificata la connessione anonima al canale `kaicenat`:

- gli `USERNOTICE` arrivano davvero: osservati eventi **sub** e **resub** reali;
- i bit arrivano nei `PRIVMSG` con il tag `bits`;
- raid e regali usano lo stesso canale `USERNOTICE`;
- i follow **non** arrivano via IRC.

Gli eventi sono rari (in 120 secondi è stato osservato un solo `resub`), quindi i test automatici usano righe IRC di esempio deterministiche.

## Limiti

- Solo **Twitch**: YouTube e TikTok non espongono sub, regali, raid e bit con il solo nome del canale.
- I **follow** non sono disponibili.
- Gli eventi non hanno uno storico su disco: alla chiusura dell’app spariscono.
- La finestra dell’activity feed è separata e non può essere mostrata dentro Overlay 1–3.
- Il feed non è incluso nell’interruttore **Finestra nera (tutti)** e in `Ctrl+Alt+E`: ha la sua modalità, controllabile dalla scheda **Activity feed** o dal proprio pulsante occhio.

## Installazione

La versione **0.9.0** si installa con `release/StreamChat-Overlay-0.9.0-Setup.exe`.

1. Aprire `release`.
2. Doppio clic su `StreamChat-Overlay-0.9.0-Setup.exe`.
3. Se compare SmartScreen: **Ulteriori informazioni** → **Esegui comunque**.
4. Completare l’installazione; l’app resta nella tray.

## Prova consigliata

1. Aprire le impostazioni e attivare **Activity feed**.
2. Con la demo attiva devono comparire subito tre eventi finti.
3. Provare **Finestra nera**, spostare e ridimensionare il feed.
4. Spegnere un tipo di evento e verificare che scompaia.
5. Premere `Ctrl+Alt+A` per nascondere e riaprire il feed.
6. Con un canale Twitch reale in diretta, attendere un abbonamento, un regalo, un raid o un messaggio con bit.
