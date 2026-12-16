# Collaudo finale — versione 1.0.0

Ultima fase del progetto: diagnostica, log senza segreti, demo, sicurezza, checklist, installer
finale, README/AGENTS e tag `v1.0.0`.

## Cosa è stato aggiunto in questa fase

### Log locale

- File: `%APPDATA%\ChatDock\logs\chatdock.log` (in sviluppo e nei test la cartella è quella
  dell’app in uso).
- Ogni avvio scrive un’intestazione con nome, versione e data/ora.
- `console.log`, `console.warn` e `console.error` finiscono anche nel file.
- Il file resta **solo sul PC dell’utente**: nessun invio, nessun server, nessuna telemetria.
- Quando supera **1 MB** viene ruotato in `chatdock-old.log` (si tiene solo il file precedente).
- `sanitizeLogText` sostituisce con `[omesso]` eventuali valori di `key=`, `token=`,
  `access_token=`, `auth=`, `authorization=`, `cookie=`, `signature=`, `sig=`, intestazioni
  `Bearer …` e `Cookie: …`. Le normali richieste dell’app non scrivono comunque questi valori.

### Diagnostica nelle impostazioni

In **Impostazioni → Informazioni** c’è il nuovo riquadro **Diagnostica**:

- **File di log**: percorso completo e nota su privacy e rotazione.
- **Apri cartella log**: apre Esplora file selezionando `chatdock.log`.
- **Copia diagnostica**: copia negli appunti un riepilogo con:
  - nome e versione di ChatDock, Electron, Chrome, Node.js e sistema;
  - installazione confezionata sì/no, cartella dati, file di log e dimensione;
  - demo attiva/spenta, tema, lingua, **Overlay trasparenti all’avvio**;
  - elenco di overlay e feed con piattaforme assegnate e modalità;
  - stato (senza nomi dei canali) di Twitch, YouTube e TikTok;
  - scorciatoie con tasto e stato di registrazione;
  - fase degli aggiornamenti;
  - ultime 60 righe del log.
- Il riepilogo viene ripulito con `sanitizeLogText` e **non contiene nomi dei canali, password,
  token o chiavi**.

## Revisione di sicurezza

| Controllo | Esito |
| --- | --- |
| File sensibili (`.env`, `.pem`, `.pfx`, `.key`, chiavi, token) tracciati da Git | Nessuno |
| Scansione di `src`, `package.json`, `electron-builder.yml` per token GitHub, chiavi Google, chiavi private, `client_secret` | Nessun valore trovato |
| `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`, `webSecurity: true`, `allowRunningInsecureContent: false` | Presenti in tutte le finestre (overlay, feed, impostazioni, guida, avviso aggiornamento) |
| CSP nell’app installata | Attiva; `connect-src 'none'`, script solo da `'self'`, immagini solo da `'self'`, `data:` e dalle CDN di emote/emoji |
| Permessi (fotocamera, microfono, notifiche web, ecc.) | Negati |
| Apertura di nuove finestre, navigazione esterna, webview | Bloccate |
| Mittente IPC | Ogni handler verifica che il messaggio arrivi da una finestra dell’app |
| Log e diagnostica | Solo locali; chiavi e token rimossi; nessun nome canale nella diagnostica |
| Dati salvati | Solo `config.json` con impostazioni e nomi dei canali scelti; messaggi ed eventi solo in memoria |
| Telemetria o server propri | Nessuno |

Host di rete usati dall’app: Twitch (IRC WebSocket, GQL pubblico, CDN emote, 7TV/BetterTTV/
FrankerFaceZ), YouTube (pagine pubbliche e endpoint chat interno), TikTok (tramite
`tiktok-live-connector` ed Euler Stream), GitHub Releases per gli aggiornamenti (`latest.yml` e
installer), nient’altro.

## Demo mode

Con **Impostazioni → Generali → Modalità demo** attiva (o già attiva nella configurazione):

- i messaggi finti di Twitch, YouTube e TikTok compaiono nella timeline; due messaggi Twitch
  mostrano l’icona del canale condiviso;
- il feed attività emette subito un evento per piattaforma e poi altri a rotazione;
- le connessioni reali restano in pausa senza dimenticare i canali salvati;
- spegnendo la demo ripartono le connessioni vere.

Verificato dallo smoke test (`activityItems`, `demoSharedIcons`, `activitySplitOk`).

## Checklist finale

- [x] TypeScript (`npm.cmd run typecheck`) senza errori.
- [x] Test automatico in sviluppo (`npm.cmd run smoke`) → `ok: true`.
- [x] `diagnosticsOk = true`: intestazione di avvio nel log, `[omesso]` al posto di
      `key=SUPERSECRETO123 token=ALTROSEGRETO456`, appunti con versioni/stato/scorciatoie/log e
      senza il segreto.
- [x] Interfaccia **Diagnostica** visibile in **Informazioni** (screenshot
      `%TEMP%\streamchat-smoke-settings-diagnostics.png`).
- [x] Installer `release/ChatDock-1.0.0-Setup.exe` creato con `npm.cmd run dist`.
- [x] Installer installato sul PC e smoke test sull’app installata → `ok: true`
      (`identityOk`, `onboardingOk`, `guideSectionOk`, `updateOk`, `diagnosticsOk`,
      `activitySplitOk`, `startTransparentOk`, `loginItemEnabled`, `loginItemRestored`).
- [x] `latest.yml` e release GitHub **v1.0.0** pubblicati con installer.
- [x] README, AGENTS e documentazione aggiornati alla 1.0.0.
- [x] Tag Git `v1.0.0`.

## Limiti noti (invariati)

- YouTube e TikTok usano sistemi non ufficiali e possono smettere di funzionare se cambiano.
- Le emote di 7TV, BetterTTV e FrankerFaceZ dipendono da servizi esterni.
- Gli aggiornamenti funzionano solo nell’app installata e richiedono Internet.
- L’installer non è firmato: Windows SmartScreen mostra un avviso.
- Il log e la diagnostica sono strumenti locali: se l’utente condivide **Copia diagnostica** lo fa
  di sua scelta.
