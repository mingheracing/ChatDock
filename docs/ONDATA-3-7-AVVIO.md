# Ondata 3.7 — Controllo aggiornamenti all’avvio e overlay trasparenti

Versione **0.14.0** (inclusa nella 0.15.0).

## Cosa cambia

1. **Controllo aggiornamenti automatico all’apertura.** Prima bisognava andare in
   **Impostazioni → Informazioni** e premere **Cerca aggiornamenti**. Ora, appena apri ChatDock,
   l’app controlla da sola se su GitHub c’è una versione nuova, **prima di mostrare qualsiasi
   finestra**.
2. **Popup al centro dello schermo.** Se c’è un aggiornamento compare solo una finestrella al
   centro con **Aggiornamento disponibile**, la versione nuova, le novità principali e due
   pulsanti: **Installa** e **Non ora**. L’app resta ferma finché non rispondi:
   - **Installa**: parte il download con la barra di avanzamento; a fine download l’app si chiude,
     installa la nuova versione e riparte da sola. Impostazioni e canali restano.
   - **Non ora** (o **Esc**/**X**): il popup si chiude e ChatDock parte normalmente.
   - Se il controllo non trova nulla, o Internet è lento (dopo 6 secondi), l’app parte subito.
3. **Overlay trasparenti all’avvio.** In **Impostazioni → Generali** c’è il nuovo interruttore
   **Overlay trasparenti all’avvio**, attivo per predefinito. All’apertura chat e feed partono
   trasparenti anche se l’ultima volta erano in finestra nera. La modalità scelta viene applicata
   solo in memoria all’avvio: il file `config.json` non viene riscritto finché non cambi modalità.

## Come si usa

1. Apri ChatDock come sempre. Se c’è una versione nuova vedrai solo il popup al centro.
2. Premi **Installa** per aggiornare subito, oppure **Non ora** per usare la versione attuale.
3. Per far partire gli overlay in finestra nera come prima: **Impostazioni → Generali** e spegni
   **Overlay trasparenti all’avvio**.

## Privacy

- L’unica richiesta è HTTPS al repository pubblico `mingheracing/ChatDock` per leggere `latest.yml`.
- Il download parte **solo** dopo il clic su **Installa** (nessun download automatico).
- Il download differenziale è disattivato: nessun identificativo casuale, nessuna telemetria.

## Dove sono le modifiche nel codice

- `src/main/updater.ts`: `autoDownload = false`; nuovo `checkAtStartup(6000)` che aspetta il
  controllo (o il timeout di 6 secondi) e restituisce lo stato; `download()` e `install()`
  (`quitAndInstall(true, true)`).
- `src/main/index.ts`: `startupUpdate()` esegue `updater.checkAtStartup(6000)`; se lo stato è
  `available` mostra `windows.showUpdatePrompt()` e non chiama `finishStartup()` finché l’utente
  non risponde. `finishStartup()` applica `config.applyStartupTransparency()` se
  `startTransparent` è attivo, poi crea overlay/feed e avvia le connessioni.
- `src/main/windows.ts`: `showUpdatePrompt()` crea la finestra senza bordo di 480×350 px al centro
  dello schermo, sempre sopra le altre; `hideUpdatePrompt()`, `hasUpdatePrompt()`,
  `onUpdatePromptClosed` fanno ripartire l’avvio quando il popup si chiude.
- `src/renderer/src/UpdatePromptApp.tsx`: popup con stati controllo, disponibile, download,
  installazione ed errore; pulsanti **Installa**, **Non ora**, **Riprova**.
- `src/main/config.ts`: `startTransparent` (predefinito `true`) e `applyStartupTransparency()`.
- `src/renderer/src/SettingsApp.tsx`: interruttore **Overlay trasparenti all’avvio** in **Generali**.

## Test

- Smoke test in sviluppo: `ok: true` con `startTransparentOk`.
- Prova completa con un finto server locale (`CHATDOCK_UPDATE_URL`): comparsa del popup centrato
  con **Installa**/**Non ora**, download con avanzamento, installazione silenziosa e riapertura.
- Avvio con `startTransparent` acceso e `mode: window` salvato: overlay trasparente e file non
  riscritto; con l’opzione spenta: finestra nera salvata.
