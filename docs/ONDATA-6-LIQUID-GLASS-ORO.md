# Oro, Liquid Glass esteso e riquadri dei messaggi (versione 1.4.0)

## Richieste dell'utente

1. Aggiungere un'impostazione, nella chat e nel feed attività, per mostrare o
   nascondere i **riquadri stondati** dietro ogni messaggio o evento.
2. Correggere il colore: mantenere la linea cromatica concordata (oro/giallo),
   non il blu introdotto dal restyle Apple 1.3.0.
3. Installare e applicare la skill
   https://github.com/zakisheriff/Claude-Liquid-Glass-Skill per il **Liquid
   Glass in tutta l'app**, esclusi **Finestre normali** e **overlay di chat e
   feed**.

## 1. Skill `claude-liquid-glass`

La skill è stata scaricata, copiata e installata fuori dal repository, come le
altre, in `%USERPROFILE%\.config\opencode\skills\claude-liquid-glass\`
(`SKILL.md`, `references/liquid-glass-reference.md`, `README.md`). Autore Zaki
Sheriff, licenza MIT dichiarata nel README.

La skill è nata per iOS 26 nativo (SwiftUI, UIKit, React Native/Expo): impone
di usare solo i componenti nativi del sistema e mai un vetro fatto a mano, di
mettere il vetro sul livello di navigazione/controlli e non sui contenuti, di
tingere solo per significato e di verificare con Riduci trasparenza, Aumenta
contrasto e Riduci movimento. Su Electron/Windows non esistono quelle API
native, quindi sono stati applicati i principi al CSS:

- **Vetro sul livello funzionale:** barra laterale, barra del titolo
  flottante, testate/piede della guida, avviso di aggiornamento e controlli
  (pulsanti, segmenti, campi, select, pillole di stato).
- **Contenuti opachi:** pannelli, righe delle impostazioni, elenchi, messaggi
  ed eventi restano su superfici piene, senza vetro dietro testi lunghi.
- **Tinta semantica:** oro per selezione/primario, rosso per eliminare, verde
  per gli stati positivi; nessuna decorazione.
- **Esclusioni richieste:** Finestre normali (popup) e overlay di chat e feed
  restano neri pieni e opachi; il vetro è stato tolto anche da intestazione e
  toolbar dell'Edit Mode, che fanno parte dell'overlay.
- **Fallback:** con `prefers-reduced-transparency: reduce` il filtro si spegne e
  i controlli tornano superfici piene; restano `prefers-reduced-motion` e
  `prefers-contrast: more`. Su questo PC Windows ha gli effetti di trasparenza
  spenti, quindi gli screenshot mostrano il fallback opaco; il CSS del vetro è
  verificato dallo smoke test leggendo il foglio di stile.

## 2. Colore oro

Il blu Apple è stato sostituito dall'oro già concordato, mantenendo forme,
raggi e controlli Apple.

| Token | Scuro | Chiaro |
| --- | --- | --- |
| `--accent` | `#ffc000` | `#917300` |
| `--accent-fill` | `#ffc000` | `#e0a800` |
| `--accent-text` | `#ffd166` | `#7a5600` |
| `--ambient-1` / `--ambient-2` | oro/ambra tenui | oro/ambra tenui |

- Pulsanti primari e numeri dei passaggi attivi: oro con **testo nero**.
- Gradienti ambientali di impostazioni, guida, avviso di aggiornamento e
  anteprima: da blu/viola a oro/ambra.
- Badge verificato e icona Raid: da azzurro a oro.
- Invariati: colori delle piattaforme (`#9146ff`, `#d92d20`, `#14c8c2`), logo
  “Fessura di luce”, badge, verde degli interruttori, rosso di eliminazione.

## 3. Riquadri dei messaggi e degli eventi

- Nuovo campo `OverlayAppearance.showMessageBackground: boolean` (predefinito
  `true`) in `src/shared/types.ts`, usato sia dalle tre chat sia dalle tre
  finestre del feed.
- `DEFAULT_APPEARANCE` e `DEFAULT_ACTIVITY_APPEARANCE` in `src/main/config.ts`
  e `sanitizeAppearance` lo normalizzano; i vecchi salvataggi senza il campo lo
  ricevono a `true`.
- IPC `settings:update-appearance` e `activity:update-settings` accettano il
  booleano (`parseAppearancePatch` in `src/main/ipc.ts`).
- Renderer: `OverlayApp` e `ActivityApp` aggiungono la classe `is-plain` alla
  shell quando è spento; in CSS `.overlay-shell.is-plain .message` e
  `.activity-item` (anche al passaggio del mouse) hanno sfondo trasparente.
- Impostazioni:
  - **Chat › Aspetto della chat › Riquadri dei messaggi** (per ogni overlay);
  - **Feed attività › Eventi e aspetto › Riquadri degli eventi** (per ogni
    finestra);
  - l'anteprima della chat mostra subito i messaggi senza riquadro.
- Il pulsante **Ripristina l’aspetto** riporta il valore a acceso.

## 4. Verifiche

- `npm.cmd run typecheck`: pulito.
- `npm.cmd run smoke`: `ok: true`, con i nuovi controlli
  `messageBackgroundOk` e `activityBackgroundOk` (riquadro presente
  `rgba(255, 255, 255, 0.07)`, spento trasparente, riacceso) e `appleStyleOk`
  aggiornato (accento `#ffc000` scuro / `#917300` chiaro, vetro su sidebar,
  barra del titolo, pulsanti e avviso di aggiornamento, **nessun** vetro su
  intestazione/toolbar dell'Edit Mode). Restano verdi `editVisualOk`,
  `popupOk`, `activityPopupOk`, `settingsUiOk`, `activitySettingsUiOk`,
  `onboardingOk`, `guideSectionOk`.
- Screenshot rivisti: impostazioni scure e chiare, chat, feed attività, guida,
  Edit Mode e popup. I popup e gli overlay restano neri pieni; i riquadri dei
  messaggi sono ancora presenti negli screenshot di default.
- Installer: `release/ChatDock-1.4.0-Setup.exe`, installato sopra la 1.3.0 e
  verificato con lo smoke test sull'app installata.

## 5. File toccati

| File | Modifica |
| --- | --- |
| `src/shared/types.ts` | campo `showMessageBackground` |
| `src/main/config.ts` | default e sanitizzazione del campo |
| `src/main/ipc.ts` | validazione del campo nei patch di aspetto |
| `src/renderer/src/OverlayApp.tsx`, `ActivityApp.tsx` | classe `is-plain` sulla shell |
| `src/renderer/src/SettingsApp.tsx` | interruttori chat/feed, anteprima e default |
| `src/renderer/src/styles.css` | oro, vetro esteso, esclusioni, messaggi senza riquadro e fallback |
| `src/main/smoke.ts` | `messageBackgroundOk`, `activityBackgroundOk`, `appleStyleOk` aggiornato |
| `src/shared/constants.ts`, `package.json`, `package-lock.json` | versione 1.4.0 |
| `DESIGN.md`, `DESIGN-LICENSE.md`, `README.md`, `AGENTS.md` | documentazione |
