# Fluidità di interfaccia e feed attività (versione 1.5.0)

## Richiesta dell'utente

Dopo aver verificato che tutto funziona, aggiungere **smoothness** (fluidità)
all'interfaccia e a tutto, controllando **soprattutto l'activity feed**.

## 1. Verifica di partenza

Prima di toccare il codice sono stati eseguiti i controlli completi sulla
versione 1.4.0:

- nessun processo ChatDock rimasto aperto, repository pulito sul commit
  `a6ba497`;
- `npm.cmd run typecheck`: pulito;
- `npm.cmd run smoke`: `ok: true`, con tutti i controlli su chat, feed,
  riquadri, vetro, guide, Finestre normali e aggiornamenti già verdi.

## 2. Attività del feed (punto principale)

- **Componente dedicato e memoizzato:** il rendering di ogni evento è stato
  spostato in `src/renderer/src/components/ActivityItem.tsx`, avvolto in
  `memo`: quando arriva un evento nuovo, gli altri non vengono ridisegnati.
- **Orario formattato una volta:** un unico `Intl.DateTimeFormat('it-IT')` al
  posto di `toLocaleTimeString` per ogni evento a ogni disegno.
- **Filtro calcolato solo quando serve:** `visibleEvents` ora è dentro un
  `useMemo` con dipendenze semplici (piattaforme, tipi accesi, massimo eventi,
  durata): niente filtro, ordinamento e taglio a ogni cambiamento di stato
  dell'app.
- **Scorrimento morbido con blocco in fondo:** quando arriva un evento il feed
  scende in fondo con un'animazione breve (140–240 ms, cubic ease-out) solo se
  l'utente era già in fondo; chi scorre a mano verso l'alto non viene
  trascinato giù. Al primo caricamento salta subito in fondo, senza animare.
  Scorrimento con una rotella, tocco o clic interrompe subito l'animazione
  automatica, così non litiga con la mano dell'utente.
- **Comparsa degli eventi:** ogni evento entra con `activity-in` (0,32 s:
  opacità, spostamento di 10 px verso l'alto e scala da 0,98 a 1).
- **Nessun ricalcolo inutile:** la potatura degli eventi scaduti continua ogni
  secondo e restituisce lo stesso array quando non cambia nulla.

## 3. Chat (overlay e Finestre normali)

- Lo scorrimento in fondo usa lo stesso motore del feed
  (`src/renderer/src/lib/smoothScroll.ts`): anima solo `scrollTop` con
  `requestAnimationFrame`, senza forzare il layout e senza bloccare
  l'interfaccia.
- Al primo caricamento la chat salta in fondo; dai messaggi successivi in poi
  accompagna i nuovi messaggi con un movimento breve.
- Blocco in fondo e interruzione manuale (rotella, tocco, trascinamento)
  funzionano come nel feed.
- Aggiornamento dello stato delle piattaforme senza sostituire l'array dei
  messaggi quando nulla è cambiato (meno ridisegni inutili).
- Ogni messaggio entra con `message-in` (0,28 s: opacità e 6 px verso l'alto).

## 4. Impostazioni e guida

- **Cursore «Massimo eventi a schermo»:** prima ogni passo del cursore inviava
  un IPC e faceva ridisegnare tutte le finestre; ora aggiorna subito
  l'anteprima locale e invia il valore una sola volta, 160 ms dopo la fine del
  movimento (come gli altri cursori dell'aspetto), con una mappa per finestra.
- **Cambio sezione:** la pagina torna in cima e i pannelli entrano con
  `panel-in` (0,3 s, opacità e 6 px verso l'alto).
- **Guida al primo avvio:** il contenuto del passaggio entra con `panel-in`
  a ogni cambio di passaggio.
- **Feedback dei controlli:** pressione breve (`:active`) su pulsanti icona,
  voci della barra laterale, segmenti e manopola degli interruttori; alone
  dello slider quando si trascina; bordo più chiaro al passaggio del mouse su
  campi di testo e menu a tendina; contorno di focus oro per tastiera su
  pulsanti icona, voci laterali, segmenti e interruttori.

## 5. Scelta sul movimento ridotto

Su questo PC Windows ha **gli effetti di animazione spenti**
(`SPI_GETCLIENTAREAANIMATION = False`), quindi Chromium segnala
`prefers-reduced-motion: reduce`. La regola CSS che azzerava tutte le
animazioni e transizioni avrebbe reso invisibili proprio le novità chieste.
Poiché la fluidità è stata richiesta esplicitamente, la regola è stata
sostituita con una nota nel foglio di stile e le animazioni restano attive:
sono tutte brevi (al massimo 0,32 s) e leggere (solo `opacity` e `transform`).
Restano invece attivi i fallback per trasparenza ridotta e contrasto elevato.

## 6. Verifiche

- `npm.cmd run typecheck`: pulito.
- `npm.cmd run smoke`: `ok: true`, con il nuovo controllo `smoothnessOk`
  (`smoothness` nel JSON): il feed viene rimpicciolito a 380×200, riceve cinque
  eventi di prova, e il test verifica che compaiano, che la lista sia
  scorsa fino in fondo (`atBottom: true`, `scrollTop` 147 su 318−171), che
  l'ultimo evento abbia l'animazione `activity-in` con durata reale `0.32s`
  (non azzerata dal sistema), che un messaggio della chat abbia `message-in` e
  un pannello delle impostazioni `panel-in`. Restano verdi tutti i controlli
  esistenti: `messageBackgroundOk`, `activityBackgroundOk`, `activityMaxOk`,
  `activitySplitOk`, `activitySplitFilterOk`, `activityPopupOk`,
  `activitySettingsUiOk`, `settingsUiOk`, `appleStyleOk`, `editVisualOk`,
  `popupOk`, `onboardingOk`, `updateOk`, `diagnosticsOk`.
- Screenshot rivisti: feed attività e impostazioni del feed (stessi colori,
  stessi riquadri, nessun difetto di impaginazione).
- Installer: `release/ChatDock-1.5.0-Setup.exe` (124.322.586 byte, SHA-512
  `OXcLp9CjLgtH/YCK54/VcmrqHgduWtTBfXjyBGiLwdzea3MgesOf/qqhFQOeNrO3P7NJbD6acxsqZs7HHb9IAw==`),
  installato sopra la 1.4.0 (versione file 1.5.0) e verificato con lo smoke
  test sull'app installata: `ok: true` con `smoothnessOk: true`
  (`activity`: 5 eventi, `atBottom: true`, `scrollTop` 147, `activity-in`
  `0.32s`; `messageAnimation: message-in`; `panelAnimation: panel-in`),
  `activityBackgroundOk`, `activityMaxOk`, `activitySettingsUiOk`,
  `activityPopupOk`, `activitySplitOk`, `activitySplitFilterOk`,
  `appleStyleOk`, `messageBackgroundOk`, `editVisualOk`, `popupOk`,
  `onboardingOk`, `updateOk`, `loginItemEnabled`, `loginItemRestored`.

## 7. File toccati

| File | Modifica |
| --- | --- |
| `src/renderer/src/lib/smoothScroll.ts` | nuovo: scorrimento animato leggero con `requestAnimationFrame` |
| `src/renderer/src/components/ActivityItem.tsx` | nuovo: evento del feed memoizzato con orario formattato una volta |
| `src/renderer/src/ActivityApp.tsx` | filtro con `useMemo`, scorrimento morbido con blocco in fondo, interruzione manuale |
| `src/renderer/src/OverlayApp.tsx` | scorrimento morbido condiviso, blocco in fondo, interruzione manuale, meno ridisegni |
| `src/renderer/src/SettingsApp.tsx` | cursore massimo eventi con aggiornamento ottimistico e debounce 160 ms, ritorno in cima al cambio sezione |
| `src/renderer/src/OnboardingApp.tsx` | animazione del contenuto a ogni passaggio |
| `src/renderer/src/styles.css` | `message-in`, `activity-in`, `panel-in`, `:active`, hover, focus, nota su movimento ridotto |
| `src/main/smoke.ts` | controllo `smoothnessOk` |
| `src/shared/constants.ts`, `package.json`, `package-lock.json` | versione 1.5.0 |
| `DESIGN.md`, `README.md`, `AGENTS.md` | documentazione |
