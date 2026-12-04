# Chat Unificata

App per Windows 11 che unisce in una sola finestra sovrapposta le chat live di **Twitch**, **YouTube** e **TikTok**.

## Stato

**Fase 2 completata** (in attesa di approvazione): l'app si avvia, mostra un overlay trasparente con messaggi demo, ha un'icona nella tray, una finestra impostazioni e un installer `.exe` per-utente.

Le connessioni reali alle tre piattaforme arriveranno nelle fasi successive.

## Cosa c'è in questa versione

- Finestra sovrapposta **trasparente**, senza cornice, sempre sopra le altre applicazioni.
- Spostamento dell'overlay trascinando l'intestazione; la posizione viene ricordata.
- **Messaggi demo** di Twitch, YouTube e TikTok, con badge, colori e orario.
- **Icona nella tray**: clic per mostrare/nascondere; menu con demo, impostazioni ed esci.
- **Impostazioni**: modalità demo, mostra/nascondi overlay, reimposta posizione, avvio con Windows, cartella dati e informazioni tecniche.
- **Installer** per-utente, senza richiesta di amministratore.

## Installazione

1. Aprire la cartella `release`.
2. Fare doppio clic su `StreamChat-Overlay-0.1.0-Setup.exe`.
3. Se Windows mostra l'avviso SmartScreen: cliccare **Ulteriori informazioni** e poi **Esegui comunque** (l'installer non è firmato).
4. Scegliere la cartella di installazione e completare.
5. Al termine l'overlay appare in alto a destra e l'icona compare nella tray.

L'installazione è solo per l'utente corrente e non richiede la password di amministratore.

## Uso quotidiano

- **Spostare l'overlay:** trascinare l'intestazione "Chat Unificata".
- **Nascondere l'overlay:** clic sull'icona dell'occhio oppure clic sull'icona della tray.
- **Riaprire l'overlay:** clic sull'icona della tray.
- **Impostazioni:** ingranaggio nell'overlay, oppure tasto destro sull'icona della tray → **Impostazioni…**.
- **Uscire dall'app:** tasto destro sull'icona della tray → **Esci**. Chiudere le finestre non chiude l'app.

## Comandi per lo sviluppo

Su questo PC usare sempre `npm.cmd`, non `npm`.

```powershell
npm.cmd install      # installa le dipendenze
npm.cmd run dev      # avvia l'app in sviluppo
npm.cmd run build    # controlla e compila
npm.cmd run smoke    # test automatico di avvio
npm.cmd run dist     # crea l'installer in release/
```

## Test eseguiti

- Controllo TypeScript e compilazione: superati.
- Avvio in sviluppo: riuscito.
- Test automatico in sviluppo, pacchettizzato e installato: `ok: true`.
- Installazione e disinstallazione dell'installer NSIS: riuscite.
- Avvio con Windows: attivazione e disattivazione verificate sull'app installata.

Dettagli completi in `docs/FASE-2-BASE.md`.

## Limiti attuali

- Solo messaggi demo: nessun account reale collegato.
- Click-through, modalità modifica, ridimensionamento, scorciatoie globali, esclusione dalla cattura schermo e personalizzazione arrivano nella Fase 3.
- L'overlay non è garantito sopra giochi in fullscreen esclusivo o con anti-cheat.
- L'installer non è firmato, quindi SmartScreen mostrerà un avviso.

## Documenti

- `docs/FASE-1-PIANO.md` — piano completo, verifiche, rischi e limiti.
- `docs/FASE-2-BASE.md` — cosa è stato costruito e testato nella Fase 2.
- `AGENTS.md` — decisioni tecniche e stato del progetto.

## Prossimo passo

**Fase 3:** rendere l'overlay interattivo e personalizzabile (modalità modifica, ridimensionamento, click-through, scorciatoie globali, persistenza, esclusione dalla cattura schermo e aspetto).
