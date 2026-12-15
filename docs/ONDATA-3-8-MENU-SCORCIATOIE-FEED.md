# Ondata 3.8 — Menu più corto, scorciatoie personalizzabili, feed attività in più finestre

Versione **0.15.0** (include anche l’Ondata 3.7).

## Cosa cambia

### 1. Menu più corto

La sezione **Aspetto** non esiste più. L’anteprima dal vivo e **Aspetto della chat** (opacità,
dimensione del testo, durata, **Messaggi sempre visibili**, linguette per overlay) stanno dentro
**Chat**, sotto le finestre, come già succedeva per il feed attività. Il **Tema dell’app** è in
**Generali**.

Le sezioni delle impostazioni sono **sei**:

| Gruppo | Sezioni |
| --- | --- |
| Area operativa | **Collegamenti**, **Chat**, **Feed attività** |
| Personalizzazione | **Scorciatoie** |
| Sistema | **Generali**, **Informazioni** |

### 2. Scorciatoie personalizzabili

In **Impostazioni → Scorciatoie** ogni comando ha il suo pulsante **Cambia**:

- premi **Cambia**, poi la combinazione che vuoi (Ctrl, Alt o Shift più un tasto);
- **Esc** annulla la cattura;
- se la combinazione è già usata da ChatDock o da un altro programma, compare un messaggio e
  resta attiva quella di prima;
- **Ripristina predefinite** rimette tutte le scorciatoie iniziali.

Scorciatoie predefinite: `Ctrl+Alt+E` (finestra nera/trasparente per chat e feed), `Ctrl+Alt+H`
(mostra/nascondi tutto), `Ctrl+Alt+1/2/3` (singolo overlay), `Ctrl+Alt+A` (finestre del feed),
`Ctrl+Alt+S` (impostazioni). La guida al primo avvio e la tray mostrano i tasti scelti.

### 3. Feed attività in 2 o 3 finestre indipendenti

Come per le chat, il feed attività ha ora **tre slot** (`Feed 1`, `Feed 2`, `Feed 3`):

- in **Impostazioni → Feed attività** la **Disposizione** è **Tutte insieme** oppure
  **Una per finestra**;
- i menu **Feed 1**, **Feed 2**, **Feed 3** assegnano ogni piattaforma a una finestra; una
  piattaforma sta in una sola finestra e quelle senza piattaforme non vengono create;
- in **Finestre del feed** ogni riga ha **Finestra nera**, **Mostra/Nascondi** e
  **Ripristina posizione**;
- in **Eventi e aspetto** le linguette scelgono la finestra e ogni finestra ha tipi di evento,
  massimo eventi, opacità, testo e durata propri;
- `Ctrl+Alt+E` cambia modalità a tutte le chat e a tutte le finestre del feed; la tray elenca le
  finestre del feed attive.

## Migrazione

La vecchia configurazione con una sola finestra (`activity` con `mode`, `bounds`, `appearance`,
`maxEvents`, `events`) viene convertita in **Feed 1** con tutte le piattaforme e gli stessi
valori; i Feed 2 e 3 partono vuoti. Le scorciatoie mancanti prendono i valori predefiniti.

## Dove sono le modifiche nel codice

- `src/shared/types.ts`: `ActivitySlot`, `ActivityRuntimeState`, `ActivitySettings { enabled,
  activities }`, `ShortcutMap`, nuove firme in `ChatApi`.
- `src/shared/shortcuts.ts` (nuovo): `DEFAULT_SHORTCUTS`, etichette, normalizzazione degli
  acceleratori e confronto dei doppioni.
- `src/main/config.ts`: `sanitizeActivities` con migrazione, `setActivityPlatform`,
  `updateActivity(id, patch)`, `setActivityMode(id)`, `setAllActivityModes`, `setActivityBounds`,
  `setShortcuts`, `startTransparent`.
- `src/main/shortcuts.ts`: `ShortcutManager` configurabile con registrazione di prova, rifiuto dei
  doppioni e ripristino.
- `src/main/windows.ts`: `Map<number, BrowserWindow>` per il feed, `syncActivities`,
  `getActivityStates`, `sendToActivities`, finestre caricate con `?activity=<id>`.
- `src/main/index.ts` / `src/main/tray.ts`: azioni e voci per ogni finestra del feed, azioni
  `setShortcut`/`resetShortcuts`, payload con `activityStates`.
- `src/main/ipc.ts` / `src/preload/index.ts`: IPC per feed per slot, scorciatoie e
  `startTransparent`.
- `src/renderer/src/SettingsApp.tsx`: sei sezioni, aspetto chat in **Chat**, disposizione feed,
  finestre del feed, editor delle scorciatoie.
- `src/renderer/src/ActivityApp.tsx`: filtro per slot (`?activity=<id>`), titolo `Feed attività N`.
- `src/renderer/src/OnboardingApp.tsx`: tasti mostrati in base alle scorciatoie scelte.

## Test

- `npm.cmd run typecheck`: pulito.
- `npm.cmd run smoke`: `ok: true` con `settingsNavCount = 6`, `settingsUiOk`, `activitySplitOk`,
  `activitySplitFilterOk`, `activityMaxOk`, `activityWindowModeOk`, `activityEditOnOk`,
  `activitySettingsUiOk`, `activityCustomShortcutOk`, `activityDuplicateShortcutRejected`,
  `activityShortcutResetOk`, `activityHiddenByShortcut`, `activityShownByShortcut`.
- Prova dal vivo con il debugger di Chromium: cattura di `Ctrl+Alt+U` su **Apri impostazioni** e
  ripristino a `Ctrl+Alt+S`; screenshot `%TEMP%\opencode\v015-chat-appearance.png`,
  `v015-activity.png`, `v015-shortcuts.png`.
- Migrazione della configurazione reale 0.14.0 verificata: Feed 1 con tutte le piattaforme e gli
  stessi valori, Feed 2 e 3 vuoti, scorciatoie predefinite.
