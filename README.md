# Chat Unificata

App per Windows 11 che unisce in una sola finestra sovrapposta le chat live di **Twitch**, **YouTube** e **TikTok**.

## Stato

**Fase 3 completata** (in attesa di approvazione): l'overlay è trasparente, sempre sopra le altre finestre, spostabile, ridimensionabile, personalizzabile e lascia passare i clic quando non è in modalità modifica.

Le connessioni reali alle tre piattaforme arriveranno nelle fasi successive.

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
- **Installer** per-utente, senza richiesta di amministratore.

## Installazione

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

Dettagli completi in `docs/FASE-3-INTERATTIVO.md`.

## Limiti attuali

- Solo messaggi demo: nessun account reale collegato.
- L'esclusione dalla cattura può non funzionare con alcuni giochi o programmi di registrazione.
- L'overlay non è garantito sopra giochi in fullscreen esclusivo o con anti-cheat.
- L'installer non è firmato, quindi SmartScreen mostrerà un avviso.

## Documenti

- `docs/FASE-1-PIANO.md` — piano completo, verifiche, rischi e limiti.
- `docs/FASE-2-BASE.md` — base dell'app e overlay demo.
- `docs/FASE-3-INTERATTIVO.md` — overlay interattivo e personalizzazione.
- `AGENTS.md` — decisioni tecniche e stato del progetto.

## Prossimo passo

**Fase 4:** collegare Twitch con Device Code Flow, EventSub WebSocket e chat reale, con rinnovo automatico del token e riconnessione.
