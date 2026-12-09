# Ondata 1 — Overlay a due modalità, testo grande e chat condivisa Twitch

Questa ondata applica le richieste del file `MODIFICHE.md` (v2) e la scelta fatta
con l'utente:

- overlay **trasparente** oppure overlay **in finestra con sfondo nero**;
- testo fino a **56 px** (scelta confermata dall'utente per un monitor da 34");
- **X** per chiudere l'overlay;
- **icona del canale** nei messaggi della chat condivisa Twitch.

## 1. Due modalità dell'overlay

### Trasparente (predefinita)

- La finestra è trasparente, senza bordi e senza decorazioni.
- I clic passano alle applicazioni sotto (click-through).
- Lo sfondo usa l'opacità scelta nelle impostazioni.
- Non è visibile nella barra delle applicazioni.

### Finestra nera

- Sfondo nero pieno, bordo visibile e intestazione con titolo e pulsanti.
- I clic restano sull'overlay: si possono usare i pulsanti, trascinare
  l'intestazione e ridimensionare con le otto maniglie.
- È visibile nella barra delle applicazioni.
- La modalità viene **salvata** e viene ricordata al riavvio.

### Pulsanti e scorciatoia

- Il pulsante con l'**occhio barrato** non nasconde più l'overlay: riporta alla
  modalità trasparente.
- La **X** in alto a destra chiude solo l'overlay. L'app resta nella barra delle
  icone (tray) e si può riaprire con `Ctrl+Alt+H` o dalla tray.
- `Ctrl+Alt+E` fa la stessa cosa dell'occhio: passa da trasparente a finestra e
  viceversa. Pulsante e scorciatoia mostrano sempre lo stesso stato.

## 2. Testo più grande

- La dimensione del testo nelle impostazioni va da **12 a 56 px** (prima il
  massimo era 24 px).
- Il valore predefinito resta 16 px.
- A 56 px i messaggi vanno a capo e non vengono tagliati; l'orario può scendere
  su una riga separata. Il test automatico controlla che non ci siano
  scorrimenti orizzontali nascosti.

## 3. Icona del canale nella chat condivisa Twitch

### Come viene riconosciuta

La documentazione ufficiale di Twitch (IRC Concepts, sezione **Shared Chat** e
tabella **PRIVMSG Tags**) indica questi campi:

- `source-room-id`: identificatore della stanza (canale) da cui è stato scritto
  il messaggio;
- `source-id`: identificatore del messaggio originale;
- `source-badges` e `source-badge-info`: badge del canale di origine;
- `source-only`: messaggio inviato solo al canale di origine.

L'app usa `source-room-id`: se il campo è presente, il messaggio arriva da una
sessione di **chat condivisa**. Se manca, non viene mostrata alcuna icona.

Documentazione:
<https://dev.twitch.tv/docs/chat/irc/#shared-chat>

### Come viene ottenuta la foto

IRC fornisce solo l'identificatore numerico della stanza. Per la foto profilo
l'app interroga la pagina pubblica di Twitch (`https://gql.twitch.tv/gql`, query
`user(id:)` con `profileImageURL`). Non serve un account, un token o un permesso
speciale. I profili sono tenuti in memoria per 30 minuti; i profili non trovati
per 1 minuto.

Il messaggio compare subito. La foto viene aggiunta dopo pochi istanti con un
aggiornamento dello stesso messaggio, quindi la chat non rallenta.

### Interruttore

Nelle impostazioni, scheda Twitch, c'è **Icona del canale** (attivo per
predefinito). Se lo disattivi, l'icona sparisce subito anche dai messaggi già a
schermo e non vengono fatte richieste per le foto.

### Come provarla

1. **Senza essere live:** apri l'app in modalità demo. Due messaggi finti di chat
   condivisa arrivano subito (`Canale di Giulia` e `LucaTTV`) e altri ne arrivano
   circa ogni 6 messaggi, così è facile vederli. Hanno una piccola icona tonda
   diversa tra il logo Twitch e il nome. Se disattivi **Icona del canale**, le
   icone spariscono.
2. **Con una live condivisa vera:** avvia una live con chat condivisa su Twitch
   con almeno un altro canale. I messaggi devono mostrare la foto del canale da
   cui sono stati scritti. Questa prova richiede una sessione reale: non è
   possibile simularla senza una live condivisa.
3. Il test automatico controlla la conversione del tag `source-room-id` e la
   presenza delle due icone demo nell'overlay.

### Limite

La foto dipende dalla pagina pubblica di Twitch. Se Twitch cambia la query o non
risponde, il messaggio resta visibile ma senza icona; la chat continua a
funzionare.

## File modificati

- `src/shared/types.ts`, `src/shared/constants.ts`
- `src/main/config.ts`, `src/main/windows.ts`, `src/main/ipc.ts`, `src/main/index.ts`
- `src/main/tray.ts`, `src/main/chat-store.ts`, `src/main/demo.ts`
- `src/main/twitch/mapper.ts`, `src/main/twitch/service.ts`,
  `src/main/twitch/profiles.ts` (nuovo)
- `src/preload/index.ts`
- `src/renderer/src/OverlayApp.tsx`, `src/renderer/src/SettingsApp.tsx`,
  `src/renderer/src/styles.css`
- `src/renderer/src/components/MessageItem.tsx`,
  `src/renderer/src/components/Icons.tsx`
- `src/main/smoke.ts`

## Test automatici aggiunti

Lo smoke test controlla:

- lo sfondo nero reale nella modalità finestra (pixel alfa 255) e il ritorno
  alla trasparenza (pixel alfa 0);
- il click-through prima, durante e dopo la modalità finestra;
- la X che nasconde l'overlay e il pulsante dell'occhio che lo rende
  trasparente;
- il salvataggio della modalità (`overlayMode`) nella configurazione;
- il testo a 56 px senza scorrimento orizzontale nascosto;
- la conversione del tag `source-room-id` e l'assenza dell'icona fuori dalla
  chat condivisa;
- le due icone demo nell'overlay.
