# Restyle Apple con Liquid Glass (versione 1.3.0)

## Richiesta

«Applica uno stile Apple, cerca online per le skill utili e installale.
Utilizza la tipica UI/UX di Apple, con Liquid Glass, bordi stondati esattamente
come dice Apple: deve sembrare fatta da Apple.»

## Ricerca e skill installate

Prima di toccare il codice sono state cercate online e installate due skill per
OpenCode, fuori dal repository, in `%USERPROFILE%\.config\opencode\skills\`:

| Skill | Origine | Autore | Licenza |
| --- | --- | --- | --- |
| `apple-design` | https://github.com/dickwu/apple-design-skill | Peilin Wu, © 2026 | MIT |
| `apple-ux-writing` | https://github.com/rshankras/claude-code-apple-skills | Ravishankar, © 2025 | MIT |

- `apple-design` contiene i token Apple per web (tema chiaro e scuro), il
  foglio `apple-style.css`, le regole **Liquid Glass** e i materiali dalle
  Apple HIG, oltre a indicazioni per Electron.
- `apple-ux-writing` raccoglie i criteri di scrittura dell'interfaccia (Title
  Case, frasi brevi, testi di allerta, nomi delle funzioni).

Le skill sono strumenti di lavoro: non fanno parte del repository. Le fonti e
le licenze sono ricordate in `DESIGN-LICENSE.md`.

## Cosa è cambiato

### Due livelli

1. **Contenuti opachi.** Pannelli, righe delle impostazioni, messaggi della
   chat, eventi del feed e righe della guida stanno su superfici piene
   (`--bg-cell`/`--bg-grouped`). Niente vetro dietro il testo.
2. **Livello funzionale in Liquid Glass.** Solo barra laterale, barra del
   titolo flottante (`.page-head`), testate e piede della guida e toolbar
   dell'Edit Mode usano
   `backdrop-filter: blur(24px) saturate(180%)`, bordo hairline, riflesso
   superiore e ombra minima.

### Colori e temi

- Nuovi token semantici Apple in `src/renderer/src/styles.css`: superfici,
  etichette, riempimenti, separatori, colori di sistema.
- Tema scuro predefinito: sfondo `#000000`, celle `#1c1c1e`, accento
  `#0a84ff`, interruttore acceso verde `#30d158`.
- Tema chiaro: sfondo raggruppato `#f2f2f7`, celle bianche, accento `#007aff`.
- Sostituito l'oro Lamborghini `#FFC000` con il blu di sistema Apple ovunque
  (pulsanti primari, focus, slider, voce attiva, anello dei segmenti).
- Restano invariati i colori delle piattaforme (Twitch, YouTube, TikTok), i
  badge e il logo “Fessura di luce”.

### Tipografia e forma

- Rimossi tutti i `text-transform: uppercase` e le spaziature larghe:
  titoli, etichette, voci del menu e pulsanti sono in stile Apple.
- Font di sistema (`-apple-system`, `Segoe UI Variable Text`, `Segoe UI`,
  Roboto, Helvetica Neue, Arial); nessun font Apple scaricato.
- Raggi 10 / 14 / 22 px e pillola; spaziature su scala 4-8-12-16-20-24-32 px.
- Movimento con curva Apple `cubic-bezier(0.32, 0.72, 0, 1)`, 0,35 s base e
  0,15 s per hover/pressione.

### Componenti

- **Pulsanti** arrotondati (14 px): primario blu con testo bianco peso 600,
  secondario grigio riempito, distruttivo rosso; pressione `scale(0.97)`.
- **Interruttore** Apple 51×31 px con manopola bianca da 27 px e spostamento
  di 20 px; spento grigio, acceso verde.
- **Segmenti** con binario arrotondato (9 px) e segmento attivo bianco
  (chiaro) o grigio (scuro) con ombra leggera.
- **Campi** con riempimento grigio e fuoco blu; **select** con freccia.
- **Slider** con binario sottile e manopola bianca tonda con ombra minima.
- **Liste raggruppate** con card da 22 px, righe da almeno 44 px e filetti da
  0,5 px.
- **Focus visibile** blu da 3 px con offset 2 px su pulsanti, campi, select.

### Accessibilità

- `prefers-reduced-motion: reduce`: transizioni quasi istantanee.
- `prefers-reduced-transparency: reduce`: il vetro si spegne e resta una
  superficie piena `--bg-elevated` (sfondo del vetro disattivato, nessun
  `backdrop-filter`).
- `prefers-contrast: more`: testi secondari e filetti più marcati e contorno
  attorno ai pannelli.

> **Nota su questo PC.** Windows ha gli **effetti di trasparenza** disattivati
> (`EnableTransparency = 0`), quindi Chromium segnala trasparenza ridotta e
> l'app mostra automaticamente il fallback opaco. Per vedere il vetro sfocato
> basta attivare **Impostazioni di Windows › Personalizzazione › Colori ›
> Effetti di trasparenza**. Il CSS del vetro è comunque presente e verificato
> dal test automatico.

### Cosa NON è cambiato

- Overlay trasparente/Edit Mode, bordo 2 px `#494949`, maniglie invisibili,
  Finestra normale con frame nativo, scorciatoie, tray, feed attività,
  aggiornamenti, guida, diagnostica e log restano come nella 1.2.0.
- Le funzionalità e i testi dell'interfaccia sono gli stessi: i test dello
  smoke test continuano a passare.

## File toccati

| File | Modifica |
| --- | --- |
| `src/renderer/src/styles.css` | riscrittura completa con token Apple, Liquid Glass, componenti e accessibilità |
| `src/main/windows.ts` | sfondo iniziale del popup chat `#000000`; tema chiaro impostazioni `#f2f2f7`; corretti 4 mojibake `â€”` → `—` nei log |
| `src/main/smoke.ts` | nuovo controllo `appleStyleOk`; verifica accenti e sfondi esatti nei due temi |
| `src/shared/constants.ts`, `package.json`, `package-lock.json` | versione 1.3.0 |
| `DESIGN.md`, `DESIGN-LICENSE.md` | design system Apple/Liquid Glass e licenze delle skill |
| `README.md`, `AGENTS.md`, questo documento | aggiornati |

## Verifiche

- `npm.cmd run typecheck` pulito.
- `npm.cmd run smoke` → `ok: true` con il nuovo `appleStyleOk: true`:
  - `--accent` scuro `#0a84ff`, chiaro `#007aff`;
  - sfondo impostazioni chiaro `rgb(242, 242, 247)`, scuro `rgb(0, 0, 0)`;
  - regola CSS del vetro su `.sidebar` e `.page-head`:
    `blur(24px) saturate(180%)`;
  - con trasparenza ridotta: `backdrop-filter: none` e sidebar
    `rgb(28, 28, 30)`;
  - pannelli e barra del titolo raggio 22 px, pulsanti 14 px, segmenti
    9/7 px, select 10 px, switch 51×31 px;
  - `h1` senza maiuscolo forzato (`text-transform: none`);
  - font di sistema con `-apple-system` e `Segoe UI`.
- Istantanee riviste in `%TEMP%\streamchat-smoke-*.png`: impostazioni (tutte le
  sezioni), tema chiaro, chat, Edit Mode, overlay trasparente, testo 56 px,
  feed attività, Finestra normale della chat e del feed, guida al primo avvio,
  diagnostica.

## Installer e pubblicazione

- `npm.cmd run dist` → `release/ChatDock-1.3.0-Setup.exe` (124.320.088 byte) e
  `release/latest.yml` (SHA-512
  `Uk2eL5J368Iqa+RISH5JJTBhFLHxTo9R4S56Sq5bcNFTmUCq0zc2C1HcmGUXGfSwngNKZ5g4r6oXQOldRxW4eQ==`).
- Installato sopra la 1.2.0 con `/S`; versione file `1.3.0`.
- Smoke test sull'app installata → `ok: true` con `appleStyleOk: true`,
  `identityOk`, `settingsUiOk`, `editVisualOk`, `popupOk`, `activityPopupOk`,
  `settingsPopupOk`, `updateOk`, `onboardingOk`, `diagnosticsOk`,
  `loginItemEnabled` e `loginItemRestored`.
- Istantanee dell'app installata riviste: `%TEMP%\streamchat-smoke-settings.png`
  e `%TEMP%\streamchat-smoke-settings-light.png` (v1.3.0, “App installata”).
- Release GitHub `v1.3.0` e tag `v1.3.0`.
