# Ondata 2.1 — Chat separate in più overlay (versione 0.8.0)

Requisito di `MODIFICHE.md` (punto 2.1): poter mostrare le chat **insieme** oppure **separate in gruppi**, in modo che ogni gruppo abbia la propria finestra.

## Come si usa

1. Aprire **Impostazioni** con `Ctrl+Alt+S` o dalla tray.
2. Nella scheda **Twitch**, **YouTube** o **TikTok** trovare il menu **Mostra in**.
3. Scegliere **Overlay 1**, **Overlay 2** oppure **Overlay 3**.

La finestra dell'overlay scelto compare subito. Se un overlay non ha nessuna chat assegnata, la sua finestra **non viene creata**: non restano finestre vuote sullo schermo.

Nella scheda **Finestre della chat** si vede l'elenco:

- nome dell'overlay e chat assegnate;
- interruttore **Finestra nera** (modalità con bordo, pulsanti e maniglie);
- pulsante **Mostra/Nascondi** per quella sola finestra;
- pulsante **Ripristina posizione**;
- dimensione attuale e descrizione della modalità.

La scheda **Aspetto** ha una linguetta per ogni overlay attivo: opacità, dimensione del testo e durata dei messaggi si regolano separatamente per ciascuna finestra.

## Scorciatoie

| Scorciatoia | Effetto |
| --- | --- |
| `Ctrl+Alt+E` | Se almeno un overlay è in finestra nera li rende tutti trasparenti; altrimenti li rende tutti finestra nera (e li mostra). |
| `Ctrl+Alt+H` | Mostra o nasconde **tutti** gli overlay. |
| `Ctrl+Alt+1` | Mostra o nasconde solo **Overlay 1**. |
| `Ctrl+Alt+2` | Mostra o nasconde solo **Overlay 2**. |
| `Ctrl+Alt+3` | Mostra o nasconde solo **Overlay 3**. |
| `Ctrl+Alt+S` | Apre le impostazioni. |

La tray riporta la stessa struttura: **Mostra/Nascondi tutti gli overlay**, l'elenco degli overlay attivi con la spunta di visibilità, **Finestra nera (tutti)**, cattura schermo, demo, impostazioni ed esci.

## Cosa viene ricordato

Per ogni overlay, in `config.json`:

- le piattaforme assegnate;
- la modalità (`transparent` oppure `window`);
- posizione e dimensione;
- opacità dello sfondo, dimensione del testo e durata dei messaggi.

Al riavvio l'app ricrea solo le finestre degli overlay che hanno almeno una chat e ripristina i valori salvati.

## Come è fatto

- **Dati:** `AppSettings.overlays` è una lista di tre `OverlaySlot` (`id` 1–3, `platforms`, `mode`, `bounds`, `appearance`). Una piattaforma può stare in un solo overlay: assegnandola altrove viene tolta dal precedente.
- **Migrazione:** se il file di configurazione è della versione precedente (una sola finestra con `overlayMode`, `appearance`, `overlayBounds`), all'avvio viene convertito in Overlay 1 con tutte le chat e gli stessi valori; le vecchie chiavi spariscono e il file viene riscritto una sola volta.
- **Finestre:** `WindowManager` tiene una mappa `id → BrowserWindow`. `syncOverlays()` crea le finestre mancanti, distrugge quelle degli overlay vuoti e aggiorna modalità, click-through, esclusione cattura e posizione.
- **Renderer:** ogni finestra riceve `?overlay=<id>` nell'URL, conosce il proprio slot e filtra i messaggi per le piattaforme assegnate. Il titolo diventa `Chat Unificata 2` o `Chat Unificata 3` quando ci sono più overlay attivi.
- **Stato condiviso:** `SettingsChangedPayload` porta `overlayStates: { id, visible }[]`; le impostazioni e le scorciatoie usano lo stesso elenco.
- **IPC:** `setPlatformOverlay`, `setOverlayMode`, `updateAppearance` e `resetOverlayPosition` ricevono l'identificativo dell'overlay; `toggleOverlay`, `showOverlay`, `hideOverlay` e `isOverlayVisible` accettano un id opzionale (senza id = tutti).

## Verifiche eseguite

Test automatico (`npm.cmd run smoke`, risultato `ok: true`):

- spostando TikTok nell'Overlay 2 compare una **seconda finestra**, l'Overlay 1 mostra solo messaggi Twitch e YouTube e l'Overlay 2 solo TikTok;
- riportando TikTok nell'Overlay 1 la seconda finestra **si chiude** e le piattaforme tornano tutte nell'Overlay 1;
- `Ctrl+Alt+1` con invio tasti reale nasconde **solo** l'Overlay 1 lasciando visibile l'Overlay 2, e un secondo invio lo riapre;
- nelle impostazioni ci sono **tre righe** overlay e **due linguette** di aspetto; l'interruttore **Finestra nera Overlay 2** passa da trasparente a finestra e torna indietro;
- la dimensione del testo impostata sull'Overlay 2 (**40 px**) non cambia quella dell'Overlay 1 (**16 px**);
- tutte le prove dell'Ondata 1 continuano a passare: modalità trasparente e finestra nera con pixel alfa reale, occhio, X, click-through, maniglie, `Ctrl+Alt+E`, `Ctrl+Alt+H`, `Ctrl+Alt+S`, testo a 56 px, icone della chat condivisa e demo.

Migrazione verificata con una configurazione artificiale della versione precedente: `overlayMode: window`, opacità 70%, testo 30 px, 120 secondi, posizione 120×160 e dimensione 500×700 sono diventati l'Overlay 1, con Overlay 2 e 3 vuoti e trasparenti.

## Limiti

- Ogni piattaforma può stare in **un solo overlay** alla volta: non si può mostrare la stessa chat in due finestre.
- Gli overlay disponibili sono **3**.
- Il numero di messaggi per overlay resta limitato a 100 e i messaggi restano solo in memoria.
