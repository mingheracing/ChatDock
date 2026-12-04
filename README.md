# Chat Unificata

App per Windows 11 che unisce in una sola finestra sovrapposta le chat live di **Twitch**, **YouTube** e **TikTok**.

## Stato

**Fase 4 implementata, in attesa di prova reale e approvazione.** L’overlay è trasparente, sempre sopra le altre finestre, spostabile, ridimensionabile, personalizzabile e lascia passare i clic quando non è in modalità modifica. La connessione a Twitch è pronta: manca solo la prova con il Client ID dell’utente.

YouTube e TikTok arriveranno nelle fasi successive.

## Cosa c'è in questa versione

- Overlay **trasparente** senza cornice, sempre sopra le altre applicazioni.
- **Grafica essenziale**: solo i messaggi, senza effetti, bagliori o decorazioni.
- **Loghi reali** di Twitch, YouTube e TikTok accanto al nome dell'autore.
- **Click-through**: in modalità normale i clic passano al gioco o al programma sotto.
- **Modalità modifica** con `Ctrl+Alt+E`: bordo viola, toolbar e maniglie per spostare e ridimensionare.
- **Scorciatoie globali**:
  - `Ctrl+Alt+E` — modalità modifica;
  - `Ctrl+Alt+H` — mostra/nascondi overlay;
  - `Ctrl+Alt+S` — impostazioni.
- **Aspetto personalizzabile**: opacità dello sfondo, dimensione del testo e durata dei messaggi.
- **Esclusione dalla cattura schermo** attivabile nelle impostazioni.
- **Icona nella tray**: clic per mostrare/nascondere; menu con modifica, cattura, demo, impostazioni ed esci.
- **Messaggi demo** di Twitch, YouTube e TikTok con badge, colori e orario.
- **Twitch reale**:
  - collegamento con **Device Code Flow** e Client ID pubblico (nessun Client Secret);
  - token salvato **cifrato** con Windows;
  - chat via **EventSub WebSocket**;
  - cancellazioni di messaggi e utenti;
  - badge, colore dell’autore ed **emote native di Twitch**;
  - stato **Live/Offline** del canale;
  - **rinnovo automatico** del token e **riconnessione**.
- **Installer** per-utente, senza richiesta di amministratore.

## Installazione

L’ultima versione installabile è la **0.2.1** (senza Twitch reale). L’installer **0.3.0** verrà
creato dopo la prova reale di Twitch e l’approvazione della Fase 4.

1. Aprire la cartella `release`.
2. Fare doppio clic su `StreamChat-Overlay-0.2.1-Setup.exe`.
3. Se Windows mostra l'avviso SmartScreen: cliccare **Ulteriori informazioni** e poi **Esegui comunque** (l'installer non è firmato).
4. Scegliere la cartella di installazione e completare.
5. Al termine l'overlay appare in alto a destra e l'icona compare nella tray.

L'installazione è solo per l'utente corrente e non richiede la password di amministratore.

## Uso quotidiano

- **Clic attraverso l'overlay:** è il comportamento normale; non serve fare nulla.
- **Modificare l'overlay:** `Ctrl+Alt+E`, oppure tray → **Modalità modifica**.
- **Spostare:** in modalità modifica, trascinare l'intestazione "Chat Unificata".
- **Ridimensionare:** in modalità modifica, trascinare un bordo o un angolo.
- **Uscire dalla modifica:** `Ctrl+Alt+E` oppure il pulsante con la spunta.
- **Nascondere/riaprire:** `Ctrl+Alt+H` oppure clic sull'icona della tray.
- **Impostazioni:** `Ctrl+Alt+S`, ingranaggio nell'overlay in modalità modifica, oppure tray → **Impostazioni…**.
- **Collegare Twitch:**
  1. creare un’app pubblica su <https://dev.twitch.tv/console/apps> con redirect `http://localhost`;
  2. copiare il **Client ID** in **Impostazioni → Twitch** e premere **Salva**;
  3. premere **Collega Twitch**, inserire il codice su Twitch e confermare;
  4. avviare una diretta sul proprio canale: la chat compare nell’overlay.
- **Scollegare Twitch:** **Impostazioni → Twitch → Scollega Twitch**. Il token cifrato viene eliminato.
- **Uscire dall'app:** tasto destro sull'icona della tray → **Esci**. Chiudere le finestre non chiude l'app.

## Comandi per lo sviluppo

Su questo PC usare sempre `npm.cmd`, non `npm`.

```powershell
npm.cmd install      # installa le dipendenze
npm.cmd run dev      # avvia l'app in sviluppo
npm.cmd run build    # controlla e compila
npm.cmd run smoke    # test automatico completo
npm.cmd run dist     # crea l'installer in release/
```

## Test eseguiti

- Controllo TypeScript e compilazione: superati.
- Avvio in sviluppo: riuscito.
- Test automatico in sviluppo, pacchettizzato e installato: `ok: true`.
- Click-through reale, modalità modifica, maniglie e ridimensionamento: verificati.
- Scorciatoie `Ctrl+Alt+E`, `Ctrl+Alt+H` e `Ctrl+Alt+S`: verificate con invio tasti reale.
- Aspetto e scadenza messaggi: verificati.
- Esclusione cattura: stato dell'API verificato.
- Installazione e disinstallazione NSIS: riuscite.
- Avvio con Windows: attivazione e disattivazione verificate sull'app installata.
- Twitch — controllo TypeScript, compilazione e test automatico: superati.
- Twitch — handshake EventSub reale: ricevuto `session_welcome`, nessun errore.
- Twitch — conversione evento di esempio: badge, colore, testo ed emote corretti.
- Twitch — endpoint OAuth: risposta `invalid client` gestita correttamente.
- Twitch — URL emote ufficiale: `200 image/png`.

Dettagli completi in `docs/FASE-4-TWITCH.md` e `docs/FASE-3-INTERATTIVO.md`.

**Da verificare:** il collegamento reale con il Client ID dell'utente e l'arrivo dei messaggi in chat.

## Limiti attuali

- Twitch: solo la chat del **proprio canale** e una live alla volta.
- Twitch: solo emote native; 7TV/BTTV/FFZ arriveranno con la chat unificata.
- Twitch: dopo 30 giorni di inattività il refresh token scade e serve ricollegare l'account.
- YouTube e TikTok non sono ancora collegati: per ora solo messaggi demo.
- L'esclusione dalla cattura può non funzionare con alcuni giochi o programmi di registrazione.
- L'overlay non è garantito sopra giochi in fullscreen esclusivo o con anti-cheat.
- L'installer non è firmato, quindi SmartScreen mostrerà un avviso.

## Documenti

- `docs/FASE-1-PIANO.md` — piano completo, verifiche, rischi e limiti.
- `docs/FASE-2-BASE.md` — base dell'app e overlay demo.
- `docs/FASE-3-INTERATTIVO.md` — overlay interattivo e personalizzazione.
- `docs/FASE-4-TWITCH.md` — Twitch: login, token, EventSub, chat, emote e riconnessione.
- `AGENTS.md` — decisioni tecniche e stato del progetto.

## Prossimo passo

**Prova reale di Twitch:** creare l’app Twitch pubblica, inserire il Client ID, collegare l’account e verificare la chat nell’overlay. Dopo l’approvazione della Fase 4 si creerà l’installer 0.3.0 e si passerà a YouTube.
