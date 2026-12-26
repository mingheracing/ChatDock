# Ondata 5 — Finestra normale, Edit Mode e niente quadrati (versione 1.2.0)

## Richiesta

- Togliere i quattro quadrati visibili (le maniglie) quando l’overlay è in modifica.
- Rendere il bordo della modifica un po’ più spesso e visibile; bordi e angoli devono restare trascinabili (anche se invisibili) per ridimensionare.
- Rinominare la vecchia **Finestra nera** in **Edit Mode**.
- Creare una nuova **Finestra** normale, in stile chat popup di YouTube Studio, con il frame nativo di Windows/macOS (riduci a icona, ridimensiona, tutto schermo, X).
- La **Finestra** si comanda con un tasto separato, `Ctrl+Alt+W` (modificabile in **Scorciatoie**).

## Cosa è cambiato

### Edit Mode

- La modalità che prima si chiamava **Finestra nera** ora si chiama **Edit Mode** in tutta l’interfaccia: impostazioni, tray, guida al primo avvio, descrizioni e diagnostica.
- I pulsanti/etichette dell’interfaccia usano **Edit Mode**; nella tray c’è **Edit Mode (tutto)**.
- I quattro quadrati visibili sono stati rimossi: restano solo le zone invisibili lungo i bordi e gli angoli (14 px agli angoli, 6 px sui lati) con il cursore di ridimensionamento.
- Il bordo dell’Edit Mode è passato da 1 px trasparente a **2 px `#494949`**, così si vede senza disturbare la lettura.
- `Ctrl+Alt+E` resta il tasto per entrare/uscire dall’Edit Mode su tutte le chat e sul feed attività. La modalità scelta viene ancora ricordata al riavvio.

### Finestra normale

- Nuova finestra indipendente per ogni overlay attivo (chat) e per ogni finestra del feed attività attiva.
- Frame **nativo** di Windows/macOS: didascalia, riduci a icona, ingrandisci, tutto schermo, bordo ridimensionabile e X di sistema.
- Non sta sempre sopra le altre applicazioni e compare nella barra delle applicazioni: è una normale finestra di Windows, in stile chat popup di YouTube Studio.
- Dentro c’è solo la chat o il feed, con sfondo nero pieno: niente intestazione finta, niente toolbar finta, niente maniglie finte.
- La **X** nativa chiude **solo quella Finestra**: ChatDock resta attivo nella tray e la Finestra si riapre con `Ctrl+Alt+W` o dalle impostazioni.
- Posizione e dimensione della Finestra sono salvate a parte per ogni overlay e per ogni feed (`popupBounds` in `config.json`); i limiti sono 280–3840 × 220–2160 px. I valori predefiniti sono 420×640 per le chat e 380×440 per il feed.
- La Finestra parte **chiusa**: i vecchi salvataggi con `mode: 'window'` restano in **Edit Mode** e non aprono Finestre da soli.
- Il feed attività ha anch’esso la sua Finestra normale, con gli eventi in diretta e la stessa X che chiude solo quella finestra.

### Tasto separato

- Nuova scorciatoia predefinita `Ctrl+Alt+W`, etichetta **Mostra/nascondi la Finestra**, modificabile in **Impostazioni → Scorciatoie**.
- Se non c’è nessuna Finestra aperta, apre tutte le Finestre attive; se ce n’è almeno una aperta, le nasconde tutte senza chiuderle.
- `Ctrl+Alt+E` resta solo per trasparente ↔ Edit Mode; non apre più la Finestra.
- Nuova voce nella tray: **Finestra (`Ctrl+Alt+W`)** con spunta.

### Impostazioni

- In **Chat → Finestre della chat** e in **Feed attività → Finestre del feed** ogni riga ha:
  - interruttore **Edit Mode** (al posto di **Finestra nera**);
  - pulsante **Apri Finestra** / **Chiudi Finestra**;
  - stato **Finestra aperta / chiusa** nella nota sotto i pulsanti;
  - i pulsanti **Mostra/Nascondi** e **Ripristina posizione** restano per l’overlay/feed trasparente o in Edit Mode.
- La nota di **Overlay trasparenti all’avvio** ora parla di **Edit Mode**.
- La guida al primo avvio cita **Edit Mode** e `Ctrl+Alt+W`, con i tasti sovrapposti disposti in colonna per non accavallarsi.

## File toccati

- `src/shared/types.ts` — `popupBounds` per `OverlaySlot` e `ActivitySlot`, `PopupStates`, azione scorciatoia `window`, stati delle Finestre nel payload delle impostazioni.
- `src/shared/shortcuts.ts` — nuova azione `window` (`Control+Alt+W`) ed etichette aggiornate.
- `src/shared/constants.ts` — versione **1.2.0**, IPC `popup:toggle`, `popup:toggle-activity`, `popup:get-states`; corretti alcuni accenti doppiamente codificati.
- `src/main/config.ts` — `popupBounds` con valori predefiniti e sanitizzazione, `setOverlayPopupBounds` e `setActivityPopupBounds`, migrazione che non perde i valori esistenti.
- `src/main/windows.ts` — finestre popup con frame nativo (`createPopupWindow`, `createActivityPopupWindow`), mappe separate per chat e feed, mostra/nascondi/chiudi/toggle, salvataggio bounds tramite `getNormalBounds`, distruzione quando l’overlay/feed resta vuoto, inclusione in click-through, cattura, diffusione eventi e mittenti fidati.
- `src/main/index.ts` — wiring di `togglePopupWindow`, `toggleActivityPopup`, `toggleAllPopups`, notifiche impostazioni con stati Finestre, tray e scorciatoia `window`.
- `src/main/ipc.ts` — handler `popup:toggle`, `popup:toggle-activity`, `popup:get-states` e diagnostica aggiornata con **Edit Mode** e stato Finestra.
- `src/main/tray.ts` — voce **Finestra (`Ctrl+Alt+W`)** e voce **Edit Mode (tutto)**.
- `src/preload/index.ts` — API `togglePopupWindow`, `toggleActivityPopup`, `getPopupStates`.
- `src/renderer/src/main.tsx` — routing `?window=popup&overlay=N` e `?window=popup&activity=N`.
- `src/renderer/src/OverlayApp.tsx`, `ActivityApp.tsx` — prop `popup`, niente intestazione/toolbar/maniglie nella Finestra, titolo corretto, etichetta **Edit Mode**.
- `src/renderer/src/SettingsApp.tsx` — testi **Edit Mode**, stati Finestre, pulsanti **Apri/Chiudi Finestra**, nota aggiornata.
- `src/renderer/src/OnboardingApp.tsx` — guida aggiornata con **Edit Mode** e `Ctrl+Alt+W`.
- `src/renderer/src/styles.css` — `body.popup-window`, `.overlay-stage.popup-stage`, `.overlay-shell.is-popup`, bordo Edit Mode 2 px `#494949`, rimozione dei quadrati visibili delle maniglie, tasti della guida in colonna.
- `src/main/smoke.ts` — test aggiornati e nuovi test per Edit Mode e Finestre normali.
- `package.json`, `package-lock.json` — versione 1.2.0.

## Test automatici

- `npm.cmd run typecheck` pulito.
- `npm.cmd run smoke` → `ok: true` in sviluppo e sull’app installata.
- Nuovi controlli:
  - `editVisualOk`: etichetta **Edit Mode**, bordo 2 px `#494949`, nessun quadrato visibile (`::after` assente) ma zona angolare 14 px con cursore `nesw-resize`; il trascinamento dell’angolo ridimensiona ancora (`dragResizeApplied`).
  - `popupOk`: toggling della Finestra chat, `isAlwaysOnTop() === false`, ridimensionabile/minimizzabile/massimizzabile/tutto schermo, frame nativo Windows verificato con `GetWindowLongPtr` (didascalia, bordo ridimensionabile, riduci a icona, ingrandisci, menu di sistema), titolo `ChatDock - Chat`, URL `window=popup&overlay=1`, sfondo nero, niente intestazione/toolbar/maniglie finte, messaggi demo presenti, `getPopupStates()` coerente, bounds salvati (520×700), `Ctrl+Alt+W` nasconde e riapre, la X distrugge solo la Finestra e l’overlay resta vivo, la scorciatoia riapre una nuova Finestra.
  - `settingsPopupOk`: il pulsante **Apri Finestra** nelle impostazioni apre la Finestra, il testo diventa **Finestra aperta**, **Chiudi Finestra** la nasconde e il testo torna **Finestra chiusa**.
  - `activityPopupOk`: Finestra normale del feed attività con frame nativo, eventi demo visibili, niente comandi finti, stato in `getPopupStates()`, X che chiude solo la Finestra del feed lasciando vivo il feed.
- Screenshot: `%TEMP%\streamchat-smoke-popup.png` (Finestra chat), `%TEMP%\streamchat-smoke-edit.png` (Edit Mode con bordo 2 px e senza quadrati), `%TEMP%\streamchat-smoke-settings-chat.png` (pulsanti Finestra), `%TEMP%\streamchat-smoke-onboarding-controls.png` (tasti in colonna).

## Installer e release

- Installer `release/ChatDock-1.2.0-Setup.exe` (124.317.875 byte) e `release/latest.yml` con SHA-512 `ucvaNlizOOto+0nkv7h2ohJEd6QPtN1tAOfoui/3uca0lLodGFGEgkDt5DZy4o4YZjPyQ4xV+IRP3CCrytBXxg==`.
- Installato sopra la versione precedente con `/S`; versione del file `1.2.0.0`; smoke test sull’app installata `ok: true` con `popupOk`, `activityPopupOk`, `settingsPopupOk`, `editVisualOk`, `identityOk`, `settingsUiOk`, `neverExpires`, `diagnosticsOk`, `updateSectionOk`, `onboardingOk`, `guideSectionOk`, `startTransparentOk`, avvio con Windows attivato e ripristinato.
- Release GitHub **`v1.2.0`** con installer e `latest.yml`; tag `v1.2.0`.

## Limiti

- La Finestra non è un overlay sempre sopra le altre: è una finestra normale, quindi può finire dietro ad altre applicazioni.
- La Finestra non si trasparenta e non è click-through: i clic restano sulla Finestra, utili per leggere e selezionare il testo.
- Il ridimensionamento invisibile in Edit Mode funziona sui bordi e sugli angoli della finestra, non sui bordi dello schermo.
- Le scorciatoie dipendono da Windows: se un’altra applicazione occupa `Ctrl+Alt+W`, ChatDock lo segnala in **Scorciatoie** e si può cambiare.
