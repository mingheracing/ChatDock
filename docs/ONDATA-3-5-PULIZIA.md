# Ondata 3.5 — Impostazioni minimali e messaggi sempre visibili

Versione **0.12.1**. Modifiche richieste dall'utente dopo la prova della 0.12.0.

## Richieste e risposte

| Richiesta | Cosa è stato fatto |
| --- | --- |
| Eliminare il tasto **Come funziona** e scriverlo su GitHub | Rimosso il riquadro espandibile da Twitch, YouTube e TikTok. Le stesse spiegazioni sono nel README, sezione **Come funziona**, e restano in questo documento. |
| **Connetti** e **Scollega** mai affiancati | In ogni scheda c'è **un solo pulsante**: **Connetti** quando la piattaforma è scollegata, **Scollega** (rosso) quando è collegata o in connessione. |
| YouTube su una riga sola, non 4 | Il campo **Canale o link YouTube** è un `<input>` a una riga. Più dirette si separano con una virgola (es. `@canale1, https://www.youtube.com/watch?v=…`). Anche il campo della guida al primo avvio è a una riga. |
| Eliminare le descrizioni inutili | Rimossi i sottotitoli di sezione (`description`), le note ridondanti di Chat, Aspetto, Feed attività, Scorciatoie, Generali e Informazioni. Restano solo le note che spiegano un'azione (avvio con Windows, cattura, aggiornamenti, dimensioni della finestra, stato del collegamento). |
| Possibilità di non far scomparire i messaggi | Nuovo interruttore **Messaggi sempre visibili** in **Aspetto** (uno per overlay) e **Eventi sempre visibili** nel **Feed attività**. Tecnicamente la durata va a `0`: il renderer non applica più alcun taglio temporale. |
| Inglese | Rimandato, come richiesto. La lingua resta in **Generali** con il solo **Italiano**. |
| Togliere “Il canale non è in diretta. La chat inizierà quando parte la diretta.” | Rimosso l'avviso sotto i campi di YouTube (anche con più dirette) e TikTok. Lo stato resta visibile nella pillola **Offline** accanto al nome del canale. |

## Come funziona la durata zero

- `AppSettings.overlays[].appearance.messageDurationSeconds` accetta ora `0` (prima minimo 10). `sanitizeAppearance` in `src/main/config.ts` limita a `0–300`.
- In `OverlayApp.tsx` e `ActivityApp.tsx` c'è `cutoffFor(durationSeconds)`: con durata positiva restituisce `Date.now() - durata`, con `0` restituisce `0`, quindi nessun messaggio è mai "vecchio".
- Il timer che elimina i messaggi scaduti non fa nulla quando la durata è `0`.
- Nell'interfaccia il cursore **Durata dei messaggi** / **Durata degli eventi** sparisce quando l'interruttore è acceso; spegnendolo la durata torna a 60 s (chat) o 20 s (feed).

## Impostazioni: cosa è stato tolto

- Riquadri **Come funziona** (tre).
- Sottotitolo di ogni sezione sotto il titolo.
- Paragrafi introduttivi di Chat, Aspetto, Feed attività, Scorciatoie, Generali, Informazioni.
- Note "Scegli in quale finestra far comparire questa chat", descrizione dell'icona del canale, note sul tema, sulla durata del feed, sulla lingua e sulla demo.
- L'elenco dei limiti del feed attività (resta nel README).
- CSS ormai inutile: `.help-details`, `.text-area`.

## Test

- Rifinitura 3.5.1: `OFFLINE_MESSAGE` tolto da `src/main/youtube/reader.ts`, `src/main/youtube/service.ts` e `src/main/tiktok/service.ts`; `message` resta `null`. `typecheck` e smoke test `ok: true`; installer `ChatDock-0.12.2-Setup.exe` installato sul PC e release `v0.12.2`.

- `npm.cmd run typecheck` superato.
- `npm.cmd run smoke` → `ok: true`, con:
  - `neverExpires: true` — con durata `0` il messaggio più recente è ancora presente dopo 12 secondi;
  - `expiry` — con durata 10 s i messaggi vecchi spariscono ancora;
  - `settingsAllText` contiene **Messaggi sempre visibili** (sezione Aspetto);
  - restano verdi `onboardingOk`, `guideSectionOk`, `identityOk`, `settingsUiOk`, `updateOk`.
- Controllo dal vivo con il debugger di Chromium (`--remote-debugging-port`), su una cartella dati separata:
  - il campo YouTube è `INPUT` (una riga);
  - con Twitch collegato nel pannello c'è solo **Scollega**;
  - dopo **Scollega** c'è solo **Connetti**;
  - l'interruttore **Messaggi sempre visibili** porta la durata a `0`, `aria-checked="true"` e il cursore **Durata dei messaggi** sparisce.
- Screenshot: `%TEMP%\streamchat-smoke-settings.png` (Collegamenti con un solo pulsante per riga),
  `%TEMP%\streamchat-smoke-settings-aspetto.png` (interruttore e durata).

## Limiti

- Con **Messaggi sempre visibili** la lista cresce fino a 100 messaggi disegnati (limite del renderer) e i più vecchi escono dalla finestra: non c'è ancora uno scorrimento manuale nella modalità trasparente.
- La durata `0` vale **per overlay**: ogni finestra può avere la sua scelta.
- Le spiegazioni rimosse dalle impostazioni vivono solo nel README e in questo documento; nell'app resta la guida al primo avvio con i punti essenziali.
