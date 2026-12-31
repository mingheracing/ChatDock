# Design di ChatDock — Apple HIG e Liquid Glass

Questo documento descrive il design system usato da ChatDock dalla versione
**1.3.0**, aggiornato nella **1.5.0**. Segue le **Apple Human Interface
Guidelines** (colori semantici, tipografia di sistema, controlli familiari) e
il linguaggio **Liquid Glass** delle skill `apple-design` e
`claude-liquid-glass`, adattato a un'app desktop Windows/Electron (dove non
esistono le API native iOS, il vetro è CSS con fallback opaco).

Dalla 1.4.0 l'unico accento cromatico torna l'**oro** `#FFC000` (tema chiaro:
oro scuro `#917300`), non il blu; il vetro copre tutta l'app (impostazioni,
guida, avviso di aggiornamento) ma **non** le Finestre normali né gli overlay
di chat e feed, che restano scuri e opachi.

Fonti e licenze sono in `DESIGN-LICENSE.md`. Il design precedente (Lamborghini,
versione 1.1.0) è documentato in `docs/ONDATA-4-DESIGN-LAMBORGHINI.md` e resta
nella cronologia Git.

## 1. Principi

- **Due livelli.** I contenuti (pannelli, righe, messaggi, elenchi) stanno su
  superfici **opache** (`--bg-cell`, `--bg-grouped`). Il **Liquid Glass** vive
  solo sul livello funzionale: barra laterale, barra del titolo flottante,
  testate, toolbar, piede della guida. Il vetro non sta mai dietro testo lungo.
- **Colori semantici, non fissi.** Si usano token (`--label`, `--accent`,
  `--separator`) che cambiano da soli tra tema scuro e chiaro.
- **Gerarchia con peso e dimensione.** Niente MAIUSCOLO spaziato: titoli,
  etichette e pulsanti sono in stile Apple (Title Case o frase normale).
- **Angoli generosi e coerenti.** 10 / 14 / 22 px e pillola; i controlli hanno
  forme riconoscibili (switch a pillola, segmenti, campi arrotondati).
- **Movimento breve e naturale.** `cubic-bezier(0.32, 0.72, 0, 1)`, 0,35 s per
  le transizioni di base e 0,15 s per hover/pressione; comparse di messaggi,
  eventi e pannelli fra 0,28 e 0,32 s, scorrimento automatico fra 140 e 240 ms.
  Dalla 1.5.0 le animazioni restano attive anche con `prefers-reduced-motion`
  (su questo PC Windows ha gli effetti di animazione spenti): sono brevi e
  leggere, solo `opacity` e `transform`. Restano attivi
  `prefers-reduced-transparency` e `prefers-contrast`.
- **Niente marchi Apple.** Nessun logo, font proprietario o trademark Apple:
  si usa il font di sistema e il logo “Fessura di luce” di ChatDock.

## 2. Colori

Token in `src/renderer/src/styles.css`. Il tema scuro è il predefinito
(`:root`, `color-scheme: dark`); il chiaro è `:root[data-theme="light"]`.

| Token | Scuro | Chiaro | Uso |
| --- | --- | --- | --- |
| `--bg` | `#000000` | `#ffffff` | sfondo base |
| `--bg-grouped` | `#000000` | `#f2f2f7` | sfondo raggruppato (impostazioni) |
| `--bg-cell` | `#1c1c1e` | `#ffffff` | pannelli e righe |
| `--bg-elevated` | `#1c1c1e` | `#f2f2f7` | fallback senza vetro |
| `--label` | `#ffffff` | `#000000` | testo principale |
| `--label-2` | `rgba(235,235,245,0.6)` | `rgba(60,60,67,0.73)` | testo secondario |
| `--label-3` | `rgba(235,235,245,0.3)` | `rgba(60,60,67,0.3)` | testo tenue |
| `--separator` | `rgba(84,84,88,0.6)` | `rgba(60,60,67,0.29)` | filetti 0,5 px |
| `--fill` / `--fill-2` | grigio 120… al 36% / 24% | grigio 120… al 20% / 12% | riempimenti |
| `--switch-off` | `#39393d` | `#e9e9eb` | interruttore spento |
| `--segment-track` | `rgba(118,118,128,0.24)` | `rgba(118,118,128,0.12)` | binario segmenti |
| `--segment-selected` | `#636366` | `#ffffff` | segmento attivo |
| `--accent` | `#ffc000` | `#917300` | accento oro (focus, slider, evidenza) |
| `--accent-fill` | `#ffc000` | `#e0a800` | riempimento oro di pulsanti primari e numeri attivi |
| `--accent-text` | `#ffd166` | `#7a5600` | testo oro su sfondo scuro/chiaro |
| `--red` / `--red-fill` | `#ff453a` / `#d83b31` | `#ff3b30` / `#de332a` | eliminazione |
| `--green` | `#30d158` | `#34c759` | interruttore acceso, stato ok |
| `--orange` | `#ff9f0a` | `#ff9500` | attenzione |
| `--gray` | `#8e8e93` | `#8e8e93` | stato neutro |

I colori delle piattaforme restano invariati per i loghi: Twitch `#9146ff`,
YouTube `#d92d20`, TikTok `#14c8c2`. Il logo “Fessura di luce” resta l'ambra
originale.

### Liquid Glass

```css
background: var(--glass-bg);
-webkit-backdrop-filter: blur(24px) saturate(180%);
backdrop-filter: blur(24px) saturate(180%);
border: 0.5px solid var(--glass-border);
box-shadow: inset 0 1px 0 var(--glass-highlight);
```

| Token | Scuro | Chiaro |
| --- | --- | --- |
| `--glass-bg` | `rgba(30,30,32,0.55)` | `rgba(255,255,255,0.55)` |
| `--glass-border` | `rgba(255,255,255,0.12)` | `rgba(255,255,255,0.6)` |
| `--glass-highlight` | `rgba(255,255,255,0.12)` | `rgba(255,255,255,0.7)` |

Dove si usa il vetro (livello funzionale, mai dietro testi lunghi):
`.sidebar`, `.page-head`, `.onboarding-head`, `.onboarding-steps`,
`.onboarding-foot`, `.update-prompt`, `.button` (secondario, primario oro e
distruttivo), `.segmented`, `.text-input`, `.select-input`, `.status-pill`.
Il vetro è **escluso** da Finestre normali (`.overlay-shell.is-popup`,
`body.popup-window`) e dagli overlay di chat e feed (`.overlay-shell`,
`.overlay-header` in Edit Mode, `.edit-toolbar`, messaggi ed eventi): lì
restano superfici nere piene. Con `prefers-reduced-transparency: reduce` il
filtro si spegne e i controlli tornano superfici piene (su questo PC Windows ha
gli effetti di trasparenza disattivati, quindi il fallback è quello attivo).

## 3. Tipografia

Font di sistema, nessun font scaricato:

```
-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI Variable Text",
"Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif
```

| Ruolo | Dimensione | Peso |
| --- | --- | --- |
| Titolo pagina (`.page-head h1`) | 22 px | 700 |
| Titolo pannello | 17 px | 600 |
| Corpo / righe | 13–14 px | 400–500 |
| Etichetta gruppo, sottotitolo | 13 px | 600, secondario |
| Nota / didascalia | 12–12,5 px | 400, secondario |
| Titolo guida | 28 px | 700 |

I numeri usano `font-variant-numeric: tabular-nums` dove servono (orari,
valori degli slider, versioni).

## 4. Forma, spazio, movimento

- Raggi: `--radius-sm: 10px`, `--radius-md: 14px`, `--radius-lg: 22px`,
  `--radius-pill: 999px`.
- Spaziature: 4 / 8 / 12 / 16 / 20 / 24 / 32 px.
- Movimento: `--ease-sheet: cubic-bezier(0.32, 0.72, 0, 1)`, `--dur-base: 0.35s`,
  `--dur-fast: 0.15s`.
- Pressione: i pulsanti e i segmenti si riducono a `scale(0.97)`, i pulsanti
  icona a `scale(0.9)`, le voci laterali a `scale(0.985)`, la manopola degli
  interruttori a `scale(0.92)`; i cursori ingrandiscono la manopola a 1,08.
- Comparse: `message-in` (0,28 s, opacità + 6 px), `activity-in` (0,32 s,
  opacità + 10 px + scala 0,98→1), `panel-in` (0,3 s, opacità + 6 px) per
  pannelli delle impostazioni e passaggi della guida.
- Scorrimento: chat e feed si portano in fondo con `requestAnimationFrame`
  (140–240 ms, ease-out cubico) solo se si era già in fondo; rotella, tocco o
  clic interrompono subito l'animazione. Vedi `src/renderer/src/lib/smoothScroll.ts`.

## 5. Componenti

- **Pannelli e liste raggruppate:** card `--bg-cell`, raggio 22 px, righe con
  minimo 44 px, filetto 0,5 px `--separator`.
- **Pulsanti:** raggio 14 px, minimo 38 px in altezza (28 px il minimo desktop
  delle HIG, 44 px il minimo touch), in vetro; primario oro `--accent-fill`
  con **testo nero** e peso 600; secondario in vetro; distruttivo rosso con
  tinta semantica.
- **Segmenti:** binario in vetro, raggio 9 px, padding 2 px; segmento raggio
  7 px, minimo 32 px; attivo in vetro selezionato con ombra leggera.
- **Interruttore:** 51×31 px, pillola, spento `--switch-off`, acceso `--green`,
  manopola bianca da 27 px spostata di 20 px.
- **Campi:** in vetro, raggio 14 px (select 10 px), fuoco oro
  `2px solid var(--accent)`.
- **Cursori:** binario da 4 px, manopola bianca tonda da 22 px con ombra minima.
- **Focus:** contorno da 3 px `var(--accent)` con offset 2 px.
- **Overlay:** trasparente con angoli da 22 px e bordo appena visibile; in
  **Edit Mode** bordo nero-2 px `#494949`, angoli 18 px, sfondo nero pieno.
- **Finestra normale (popup):** frame nativo Windows, sfondo nero pieno, niente
  intestazione finta; nessun vetro.
- **Riquadri di messaggi ed eventi:** ogni overlay di chat (**Riquadri dei
  messaggi**) e ogni finestra del feed (**Riquadri degli eventi**) può tenere o
  spegnere il riquadro stondato dietro ogni riga; spento, resta solo il testo.
  L'impostazione è salvata in `appearance.showMessageBackground` (predefinita
  attiva) e si riflette anche nell'anteprima.

## 6. Accessibilità

- Contrasto: testo nero su `--accent-fill` oro ≥ 4,5:1 in entrambi i temi.
- Movimento: le animazioni restano attive anche con `prefers-reduced-motion`
  perché la fluidità è stata chiesta per questo PC (che segnala movimento
  ridotto); sono tutte sotto 0,35 s e non usano proprietà di layout.
- `prefers-reduced-transparency`: vetro spento, superfici piene.
- `prefers-contrast: more`: testi secondari e filetti più marcati, contorno sui
  pannelli.

## 7. Implementazione

| File | Ruolo |
| --- | --- |
| `src/renderer/src/styles.css` | token, temi, vetro, componenti, animazioni, adattamenti |
| `src/renderer/src/lib/smoothScroll.ts` | scorrimento morbido condiviso di chat e feed |
| `src/renderer/src/components/ActivityItem.tsx` | evento del feed memoizzato |
| `src/main/windows.ts` | sfondi iniziali delle finestre (`#000000` scuro, `#f2f2f7` chiaro) |
| `src/main/smoke.ts` | controlli `appleStyleOk` (vetro, raggi, oro, switch, font), `messageBackgroundOk`, `activityBackgroundOk`, `smoothnessOk` |
| `docs/RESTYLE-APPLE.md` | resoconto del restyle 1.3.0 e verifiche |
| `docs/ONDATA-6-LIQUID-GLASS-ORO.md` | oro, vetro esteso, riquadri dei messaggi/eventi e verifiche 1.4.0 |
| `docs/ONDATA-7-FLUIDITA.md` | scorrimento morbido, comparsa, ottimizzazioni del feed e verifiche 1.5.0 |
