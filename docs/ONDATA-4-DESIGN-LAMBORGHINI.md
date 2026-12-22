# Ondata 4 — Design Lamborghini (versione 1.1.0)

Richiesta dell’utente: installare **https://github.com/voltagent/awesome-design-md** e applicare
all’app uno dei design, scegliendo quello **cromaticamente più vicino** ai colori attuali di ChatDock
(fondo quasi nero `#0B0B0C`, bordi `#232326`, accento ambra `#E3A857`).

## Cosa è stato “installato”

`voltagent/awesome-design-md` non è un programma da installare: è una raccolta di file `DESIGN.md`
(uno per marchio) con palette, tipografia e regole dei componenti. Il design scelto è stato salvato
nella radice del progetto come **`DESIGN.md`** (copia di `design-md/lamborghini/DESIGN.md`), con la
licenza originale MIT in **`DESIGN-LICENSE.md`**.

## Perché il design Lamborghini

Confronto delle palette dei candidati scuri:

| Design | Fondo | Superfici | Accento | Vicinanza ai colori ChatDock |
| --- | --- | --- | --- | --- |
| **Lamborghini** | `#000000` | `#181818`, `#202020` | **Oro `#FFC000`** (unico accento) | **Massima:** nero + oro caldo, come nero + ambra attuale |
| Bugatti | `#000000` | `#0d0d0d`, `#141414`, `#1f1f1f` | Nessun accento (solo `#d4a017` come avviso) | Vicino, ma monocromo senza accento |
| Palantir | `#1E2124` | grigi freddi | Verde | Lontano (verde) |
| Suno | `#101012` | `#19191B`, `#252529` | Rosa `#FD429C` / arancio | Lontano (rosa) |
| Vercel | `#171717` | bianco | Blu `#0070F3` | Lontano (blu) |
| VoltAgent | `#101010` | `#1A1A1A` | Verde `#00D992` | Lontano (verde) |
| OpenAI | `#000000` | bianco | Blu `#3B82F6` | Lontano (blu) |

Il design **Lamborghini** è l’unico con un solo accento caldo oro su tela nera assoluta e superfici
in scala di grigi: è la stessa famiglia cromatica di ChatDock (nero + ambra), quindi l’identità
“Fessura di luce” resta coerente.

## Cosa è cambiato nell’interfaccia

### Colori (tema scuro)

| Ruolo | Prima | Ora (Lamborghini) |
| --- | --- | --- |
| Tela (`--bg`) | `#0b0b0c` | `#000000` (Absolute Black) |
| Barra laterale (`--bg-panel`) | `#131315` | `#181818` (Dark Iron) |
| Pannelli (`--surface`) | `#141416` | `#202020` (Charcoal) |
| Controlli (`--surface-2`) | `#1b1b1e` | `#2a2a2a` |
| Bordi | `#232326` / `#33333a` | `#2a2a2a` / `#494949` (Graphite) |
| Testo | `#e8e8e8` | `#ffffff` |
| Testo secondario | `#9a9aa4` | `#969696` (Steel), `#7d7d7d` (Ash) |
| Accento | `#e3a857` | `#ffc000` (Lamborghini Gold) |
| Accento premuto | `#f4cd89` | `#917300` (Dark Gold) |
| Testo su accento | `#1a1206` | `#000000` |

I grigi sono ora **acromatici** (niente tinte viola/blu), come richiede il design. I colori delle
piattaforme (Twitch, YouTube, TikTok), i badge della chat e gli avatar restano invariati perché
sono funzionali alla lettura della chat.

Anche lo sfondo iniziale delle finestre in `src/main/windows.ts` è stato allineato: nero `#000000`
per overlay, guida e avviso aggiornamento, `#000000`/`#f8f8f8` per le impostazioni scuro/chiaro.

### Tipografia e forma

- **Titoli e etichette in maiuscolo** con spaziatura ampia: titolo di sezione (26 px, peso 400,
  `letter-spacing: 0.08em`), titoli dei pannelli, etichette dei campi, voci della barra laterale,
  etichette dei gruppi, pulsanti e segmenti.
- **LamboType non è disponibile** (font proprietario Lamborghini, non incluso e senza licenza):
  si usa il fallback indicato dal design con priorità ai font di Windows:
  `Segoe UI Variable Display, Segoe UI, Roboto, Helvetica Neue, Arial`.
- **Angoli netti (0 px)** su pannelli, pulsanti, campi, segmenti, voci della barra laterale, righe
  overlay, riquadri, anteprima, onboarding. Restano arrotondati solo gli elementi previsti dal
  design (interruttori a pillola) e gli elementi circolari funzionali (puntino di stato, avatar).
- **Badge e pillole** con raggio 2 px, come le “tiny metallic pills” del design.
- **Pulsanti:** secondari “ghost” trasparenti con bordo bianco al 50% e testo maiuscolo; primari
  rettangolari pieni oro `#ffc000` con testo nero; hover del primario oro scuro `#917300`. Le
  animazioni sono solo di colore (rimosso il vecchio spostamento `translateY`).
- **Campi di testo e menu** neri con bordo Graphite `#494949`; focus oro con contorno netto.
- **Cursori:** binario sottile netto e maniglia quadrata oro.
- **Interruttori:** unica eccezione a pillola, come da design (bordo `#494949`, acceso oro con
  maniglia nera).
- **Overlay e feed:** il titolo in maiuscolo, il riquadro di modifica con bordo `#202020`, toolbar
  `#181818`, etichetta oro, maniglie `#494949` e oro al passaggio del mouse; testo messaggi
  `#f5f5f5`; angoli netti. Il logo “Fessura di luce” nella barra laterale resta invariato.
- **Guida al primo avvio e avviso aggiornamento:** tela nera, step con bordo sinistro oro quando
  attivi, numeri quadrati, pulsanti nello stesso stile.
- **Tema chiaro:** adattato alla stessa struttura (fondo `#f8f8f8`, pannelli bianchi, oro scuro
  leggibile `#917300` per bordi e accenti, pulsanti primari oro con testo nero).

Non sono stati aggiunti gradienti, ombre o animazioni: il design li vieta e l’app era già piatta.

## Test automatici

Il design mostra titoli, etichette e pulsanti in maiuscolo tramite CSS, quindi
`document.body.innerText` restituisce il testo trasformato. In `src/main/smoke.ts` i confronti sui
testi dell’interfaccia ora usano `containsText` (confronto senza distinzione tra maiuscole e
minuscole): le verifiche restano le stesse e controllano gli stessi contenuti.

Risultato: `npm.cmd run typecheck` pulito; `npm.cmd run smoke` → `ok: true` con `settingsUiOk`,
`activitySettingsUiOk`, `guideSectionOk`, `diagnosticsOk`, `identityOk`, `startTransparentOk`.

## Screenshot della prova

- `%TEMP%\streamchat-smoke-settings.png` — Collegamenti
- `%TEMP%\streamchat-smoke-settings-chat.png` — Chat e finestre
- `%TEMP%\streamchat-smoke-settings-activity-split.png` — Feed attività diviso
- `%TEMP%\streamchat-smoke-settings-scorciatoie.png` — Scorciatoie
- `%TEMP%\streamchat-smoke-settings-diagnostics.png` — Diagnostica
- `%TEMP%\streamchat-smoke-settings-light.png` — tema chiaro
- `%TEMP%\streamchat-smoke-onboarding.png` — guida al primo avvio
- `%TEMP%\streamchat-smoke-edit.png` — overlay in modifica

## File toccati

- `DESIGN.md`, `DESIGN-LICENSE.md` (nuovi)
- `src/renderer/src/styles.css` — token e stili di tutta l’interfaccia
- `src/renderer/src/SettingsApp.tsx` — sfondo dell’anteprima allineato al nero
- `src/main/windows.ts` — sfondi iniziali delle finestre
- `src/main/smoke.ts` — confronti testuali senza distinzione di maiuscole
- `package.json`, `package-lock.json`, `src/shared/constants.ts` — versione 1.1.0
- `README.md`, `AGENTS.md`, questo documento

## Limiti

- **LamboType** non è incluso (font proprietario): si usa il fallback di sistema.
- Il logo e l’icona dell’app non sono stati ridisegnati: resta “Fessura di luce” con l’ambra
  originale; l’accento dell’interfaccia è ora l’oro Lamborghini `#FFC000`.
- Il design Lamborghini non prevede un tema chiaro: quello di ChatDock è un adattamento coerente
  per rispettare l’impostazione esistente.
