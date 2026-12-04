# Fase 2 — Base dell'app e overlay demo

Data: 4 dicembre 2026

## Obiettivo della fase

Creare la prima versione avviabile dell'app: finestra sovrapposta trasparente, messaggi demo delle tre piattaforme, icona nella tray, impostazioni minime e installer `.exe` per Windows.

## Cosa è stato realizzato

### Applicazione

- **Electron + TypeScript + React**, compilata con electron-vite e Vite.
- **Overlay trasparente** senza cornice, sempre sopra le altre finestre, nascosto dalla barra delle applicazioni.
- **Trascinamento** dell'overlay afferrando l'intestazione; la posizione viene salvata.
- **Messaggi demo** di Twitch, YouTube e TikTok, generati automaticamente ogni 2–4 secondi.
- **Aspetto**: pannello scuro semitrasparente con angoli arrotondati, barra colorata per piattaforma, badge MOD/SUB/AUTORE, orario e conteggio messaggi per piattaforma.
- **Tray**: clic per mostrare/nascondere l'overlay; menu con modalità demo, impostazioni ed esci.
- **Finestra impostazioni**: modalità demo, mostra/nascondi overlay, reimposta posizione, avvio con Windows, apertura cartella dati, informazioni tecniche e uscita.
- **Configurazione** salvata in `config.json` nella cartella dati dell'utente (`%APPDATA%\Chat Unificata`).
- **Messaggi solo in memoria**, massimo 100, nessuno storico su disco.

### Sicurezza

- `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`.
- Preload con API esplicite; nessun accesso diretto a Node dal renderer.
- Navigazione e finestre esterne bloccate; webview disattivate.
- Content Security Policy applicata nella versione installata.
- Permessi web negati per impostazione predefinita.
- Nessuna telemetria e nessun server dell'app.

### Installer

- **electron-builder + NSIS**, installazione per-utente senza privilegi di amministratore.
- Scelta della cartella di installazione, scorciatoia sul desktop e nel menu Start.
- Disinstallazione che non cancella la configurazione dell'utente.
- Icona dell'app e icona della tray generate dallo script `scripts/generate-icon.ps1`.

## Struttura dei file principali

```text
src/
  main/
    index.ts        avvio, ciclo di vita, tray, servizio demo
    windows.ts      finestra overlay e finestra impostazioni
    config.ts       lettura/scrittura config.json
    chat-store.ts   messaggi in memoria e deduplica
    demo.ts         generatore di messaggi finti
    ipc.ts          canali IPC con controllo del mittente
    security.ts     CSP, permessi, blocco navigazione
    smoke.ts        test automatico di avvio
    tray.ts         menu della tray
  preload/
    index.ts        API esposte al renderer
  renderer/
    src/OverlayApp.tsx
    src/SettingsApp.tsx
    src/components/
    src/styles.css
  shared/
    types.ts
    constants.ts
```

## Test eseguiti realmente

1. **Controllo TypeScript** (`npm.cmd run typecheck`): superato senza errori.
2. **Compilazione** (`npm.cmd run build`): main, preload e renderer compilati.
3. **Avvio in sviluppo** (`npm.cmd run dev`): server Vite su `localhost:5173`, finestra Electron "Chat Unificata" creata.
4. **Test automatico in sviluppo** (`npm.cmd run smoke`): `ok: true`.
   - Overlay caricato con testi di Twitch, YouTube e TikTok.
   - API preload disponibile (`typeof window.api === 'object'`).
   - Pulsante "Nascondi overlay" funzionante.
   - Rivisualizzazione dell'overlay funzionante.
5. **Test automatico dell'app pacchettizzata**: `ok: true`, con risorse lette da `app.asar`.
6. **Test dell'app installata**: `ok: true`.
   - Attivazione e disattivazione reale dell'avvio con Windows verificata.
7. **Installer NSIS**: installazione silenziosa riuscita, app avviata, disinstallazione riuscita e cartella rimossa.
8. **Trasparenza**: pixel degli angoli dello screenshot con canale alfa quasi zero (sfondo realmente trasparente).

## Dati dell'installer

- File: `release/StreamChat-Overlay-0.1.0-Setup.exe`
- Dimensione: 122.391.224 byte (circa 116,7 MB)
- SHA-256: `6F16D90E2389AF7EAA77DBFDAF4E4313ACA7E80B076F793F1E2EE42C40199C66`
- Firma: **non firmata** (atteso, budget zero). Windows SmartScreen mostrerà un avviso.

## Limiti di questa fase

- Sono presenti solo **messaggi demo**: nessun collegamento reale a Twitch, YouTube o TikTok.
- **Click-through**, modalità modifica, ridimensionamento, scorciatoie globali, esclusione dalla cattura schermo e personalizzazione grafica arrivano nella Fase 3.
- L'overlay non è garantito sopra giochi in fullscreen esclusivo o con anti-cheat.
- L'installer non è firmato.

## Come provare a mano

1. Aprire la cartella `release`.
2. Doppio clic su `StreamChat-Overlay-0.1.0-Setup.exe`.
3. Se compare SmartScreen: **Ulteriori informazioni** → **Esegui comunque**.
4. Scegliere la cartella e completare l'installazione.
5. L'overlay appare in alto a destra e compare l'icona nella tray.
6. Trascinare l'intestazione per spostare l'overlay.
7. Fare clic sull'ingranaggio per aprire le impostazioni.
8. Provare a disattivare e riattivare la modalità demo.
9. Chiudere le impostazioni con la X: l'app resta nella tray.
10. Tasto destro sull'icona della tray → **Esci** per chiudere tutto.
