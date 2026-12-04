# AGENTS.md — Progetto Chat Unificata

## Obiettivo

App desktop per Windows 11 (Electron + TypeScript) che mostra in una finestra sovrapposta trasparente le chat live di Twitch, YouTube e TikTok.

## Stato attuale

- **Fase 1: completata** (analisi documentazione, piano, rischi, decisioni).
- Nessun codice applicativo ancora scritto.
- Repository Git inizializzato; commit della Fase 1 presente.
- Git 2.56.1 e Node.js 26.14.0 LTS installati con winget.
- `npm` funziona come `npm.cmd` (le Execution Policy di PowerShell bloccano `npm.ps1`).

## Decisioni

- **Stack:** Electron + TypeScript + React, con Vite/electron-vite; installer con electron-builder (NSIS).
- **Installer:** `.exe` per-utente, senza privilegi di amministratore, non firmato (budget zero).
- **Twitch:** EventSub WebSocket + Device Code Flow con client pubblico; scope `user:read:chat`; rinnovo automatico del token.
- **YouTube:** OAuth desktop con PKCE e redirect loopback; scope `youtube.readonly`; `liveBroadcasts.list(mine=true)`; `liveChatMessages.streamList`; mai `search.list`.
- **YouTube:** progetto Google Cloud in **Personal mode** (solo account creatore, niente verifica, niente scadenza a 7 giorni).
- **TikTok:** `tiktok-live-connector` con solo username; firma tramite Euler Stream (piano gratuito); modulo isolato e disattivabile; licenza AGPL-3.0.
- **Sicurezza:** `safeStorage` per i token; `contextIsolation: true`; `sandbox: true`; `nodeIntegration: false`; nessuna telemetria e nessun server proprio.
- **Overlay:** trasparente, sempre sopra, click-through, modalità modifica, scorciatoie globali, esclusione cattura schermo.
- **Dati:** configurazione JSON in `userData`; messaggi solo in memoria; nessuno storico.
- **Uso:** personale sul PC dell'utente; nessuna distribuzione pubblica in v1.
- **Nome:** "StreamChat Overlay" per file/installer; "Chat Unificata" nell'interfaccia.

## Assunzioni (da confermare)

- Si leggono solo le live dei canali dell'utente.
- Una live per piattaforma alla volta.
- L'utente creerà il progetto Google Cloud in Personal mode.
- L'utente creerà un account gratuito Euler Stream per TikTok.
- Interfaccia in italiano.

## Fasi

1. **Analisi e piano** — completata.
2. **Base e overlay demo** — prossima: scaffold, finestra trasparente, tray, messaggi demo, installer.
3. **Overlay interattivo** — modifica, trascinamento, ridimensionamento, click-through, scorciatoie, persistenza, esclusione cattura, aspetto.
4. **Twitch** — login Device Code, rinnovo token, EventSub, chat, cancellazioni, badge, emote native, live on/off, riconnessione.
5. **YouTube** — wizard Google Cloud Personal, OAuth PKCE, rinnovo token, scoperta live, `streamList`, controllo quota, riconnessione.
6. **TikTok** — chiave Euler, connessione con username, chat, live on/off, riconnessione, isolamento errori.
7. **Chat unificata ed emote** — timeline unica, deduplica, scomparsa messaggi, emote Twitch/7TV/BTTV/FFZ, emoji YouTube, prestazioni.
8. **Collaudo finale** — diagnostica, log senza segreti, demo mode, sicurezza, checklist finale, installer, README, tag v1.0.0.

## Regole di lavoro

- Una fase alla volta; fermarsi e chiedere approvazione dopo ogni fase.
- Non dichiarare funzionante nulla che non sia stato provato.
- Commit a fine fase; mai token, segreti, `.env` o chiavi API nel repository.
- Aggiornare `AGENTS.md` e `README.md` a ogni fase.
- Istruzioni manuali passo-passo, in italiano semplice.
- Budget zero.

## Comandi (da completare in Fase 2)

```powershell
npm.cmd install
npm.cmd run dev
npm.cmd run build
npm.cmd run dist
```

Nota: su questo PC usare `npm.cmd`, non `npm`, perché PowerShell blocca `npm.ps1`.

## Limiti noti

- **YouTube:** quota 10.000 unità/giorno; `streamList` costa 5 unità e si chiude dopo circa 10 secondi. A 10 secondi di intervallo sono circa 5,5 ore/giorno; serve un controllo quota adattivo.
- **YouTube:** le emote personalizzate del canale non sono esposte dall'API; si possono mostrare solo le emoji Unicode.
- **TikTok:** API non ufficiale, dipendenza da Euler Stream, possibile rottura o cambio di limiti.
- **Giochi:** overlay non garantito su fullscreen esclusivo o giochi con anti-cheat.
- **Installer:** non firmato, quindi Windows SmartScreen mostrerà un avviso.

## Prossimo passo

Fase 2: scaffold Electron + TypeScript + React, finestra overlay demo, tray, messaggi finti e installer `.exe`. Attendere approvazione dell'utente.
