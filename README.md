# Chat Unificata

App per Windows 11 che unisce in una sola finestra sovrapposta le chat live di **Twitch**, **YouTube** e **TikTok**.

## Stato

**Fase 4 implementata, in attesa di prova reale e approvazione.** L’overlay è trasparente, sempre sopra le altre finestre, spostabile, ridimensionabile, personalizzabile e lascia passare i clic quando non è in modalità modifica. Twitch si collega con il **solo nome del canale**, senza login, token o Client ID.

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
  - basta il **nome del canale**: nessun login, nessun token, nessun Client ID;
  - chat pubblica letta in modo **anonimo e in sola lettura**;
  - cancellazioni di messaggi e utenti;
  - badge, colore dell’autore ed **emote native di Twitch**;
  - stato **Live/Offline** del canale;
  - **riconnessione automatica** con attese crescenti.
- **Installer** per-utente, senza richiesta di amministratore.

## Installazione

L’ultima versione installabile è la **0.3.0**, con Twitch collegabile tramite il nome del canale.

1. Aprire la cartella `release`.
2. Fare doppio clic su `StreamChat-Overlay-0.3.0-Setup.exe`.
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
  1. aprire **Impostazioni → Twitch**;
  2. scrivere il **nome del canale** (per esempio `iltuocanale`) o incollare l’indirizzo completo;
  3. premere **Connetti**: la chat pubblica compare nell’overlay, anche se il canale non è tuo.
- **Scollegare Twitch:** **Impostazioni → Twitch → Scollega Twitch**. Il canale resta salvato per la prossima volta.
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
- Twitch — connessione IRC anonima reale al canale `pgl`: 25 messaggi ricevuti in 20 secondi.
- Twitch — conversione di messaggi reali: autore, colore, orario, badge e testo corretti.
- Twitch — conversione di un messaggio di esempio con emote: due emote riconosciute.
- Twitch — controllo canale inesistente: errore chiaro mostrato nell’app.
- Twitch — stato Live/Offline tramite endpoint pubblico: verificato.
- Twitch — URL emote ufficiale: `200 image/png`.

Dettagli completi in `docs/FASE-4-TWITCH.md` e `docs/FASE-3-INTERATTIVO.md`.

**Da verificare:** la prova nell’app installata con il canale scelto dall’utente.

## Limiti attuali

- Twitch: un solo canale alla volta e chat in **sola lettura** (non si possono inviare messaggi).
- Twitch: solo emote native; 7TV/BTTV/FFZ arriveranno con la chat unificata.
- Twitch: lo stato Live/Offline dipende da un endpoint pubblico di Twitch e può richiedere fino a un minuto.
- YouTube e TikTok non sono ancora collegati: per ora solo messaggi demo.
- L'esclusione dalla cattura può non funzionare con alcuni giochi o programmi di registrazione.
- L'overlay non è garantito sopra giochi in fullscreen esclusivo o con anti-cheat.
- L'installer non è firmato, quindi SmartScreen mostrerà un avviso.

## Documenti

- `docs/FASE-1-PIANO.md` — piano completo, verifiche, rischi e limiti.
- `docs/FASE-2-BASE.md` — base dell'app e overlay demo.
- `docs/FASE-3-INTERATTIVO.md` — overlay interattivo e personalizzazione.
- `docs/FASE-4-TWITCH.md` — Twitch: chat anonima con il nome del canale, emote e riconnessione.
- `AGENTS.md` — decisioni tecniche e stato del progetto.

## Prossimo passo

**Prova reale di Twitch:** installare la 0.3.0, scrivere il nome del canale in **Impostazioni → Twitch** e premere **Connetti**. Dopo l’approvazione della Fase 4 si passerà a YouTube.
