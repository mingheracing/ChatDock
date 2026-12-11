# Ondata 3 — Identità, grafica, distribuzione (versione 0.10.0)

L’Ondata 3 è divisa in quattro parti: **3.1** nome e logo, **3.2** grafica e sezioni delle
impostazioni, **3.3** guida al primo avvio, **3.4** aggiornamenti da Internet e firma del codice.
Questo documento raccoglie le scelte fatte e i test eseguiti per ogni parte.

## 3.1 Nome e logo

### Cosa è stato chiesto

- Proporre **3 nomi** e **3 direzioni** per il logo, con una breve descrizione, e lasciare la scelta.
- Controllare online che il nome non sia già un marchio o un’app molto nota e che non somigli a
  Twitch, YouTube o TikTok.
- Creare logo e icone in tutte le dimensioni necessarie (barra delle icone, finestra, installer) e
  aggiornare il nome ovunque: app, installer, titoli, README.

### Nomi proposti e verifica online

| Nome | Esito della ricerca | Scelta |
| --- | --- | --- |
| **Spiraglio** | Nessun software con questo nome; parola comune italiana. | Proposto, scartato dall’utente |
| **ControLuce** | Nessun software con questo nome; parola comune italiana. | Proposto, scartato dall’utente |
| **Feritoia** | Nessun software con questo nome; parola comune italiana. | Proposto, scartato dall’utente |
| **ChatDock** | Nome già usato: **chatdock.app** è un multichat per streamer quasi identico al nostro; esistono anche chatdock.io, chatdock.online e chatdock.0n3sec.com (chatbot per creator). | **Scelto dall’utente** |

**Rischio accettato consapevolmente.** L’utente è stato informato che *ChatDock* è già il nome di
un servizio molto simile e che quindi possono nascere confusione nelle ricerche e problemi di
marchio. Ha comunque scelto questo nome. Per ridurre l’ambiguità il nome esteso mostrato
nell’interfaccia è **ChatDock - MultiChat Overlay** e il nome dell’installer è
`ChatDock-<versione>-Setup.exe`. Se in futuro servisse un nome libero, la sostituzione è
centralizzata in `src/shared/constants.ts`.

### Direzioni di logo proposte

1. **Fessura di luce** — quadrato scuro con una sottile lama diagonale di luce calda. Scelta.
2. **Due chat che si incontrano** — due fumetti che si toccano, uno per piattaforma. Scartata.
3. **Dock** — una barra orizzontale con tre tacche colorate. Scartata.

### Logo scelto: Fessura di luce

- **Forma:** quadrato nero `#0B0B0C` con bordo `#232326` e angoli arrotondati.
- **Segno:** fessura diagonale di luce ambra, da `#BE7A33` a `#F4CD89`, con un filo centrale
  `#FFE9CC`; la luce si dissolve alle due estremità, senza bagliori esterni.
- **Stile:** piatto, nessun gradiente di sfondo, nessuna ombra. Il colore d’accento dell’interfaccia
  (`#E3A857`) è derivato da questa luce.
- **Generazione:** `scripts/generate-icon.ps1` disegna il logo da zero a ogni dimensione (non
  ridimensiona un’immagine grande), così a 16 px la fessura resta leggibile.

File prodotti:

| File | Uso |
| --- | --- |
| `build/icon.ico` | Icona dell’installer e del collegamento (16, 24, 32, 48, 64, 128, 256 px) |
| `build/icon-{16,24,32,48,64,128,256}.png` | Icone singole per controlli e documentazione |
| `build/icon.png` | Icona 512 px usata da `electron-builder` |
| `resources/icon.png` | Icona della finestra delle impostazioni |
| `resources/tray.png` | Icona 32 px della tray |
| `resources/logo.png`, `resources/logo.svg` | Logo per README e documentazione |

### Nome aggiornato ovunque

- `src/shared/constants.ts`: `APP_NAME = 'ChatDock'`, `APP_FULL_NAME = 'ChatDock - MultiChat Overlay'`,
  `APP_VERSION = '0.10.0'` e `LEGACY_APP_NAMES = ['Chat Unificata']`.
- `src/main/index.ts`: `app.setName('ChatDock')`, titolo delle finestre e **migrazione della cartella
  dati** da `%APPDATA%\Chat Unificata` a `%APPDATA%\ChatDock` (copia di `config.json` al primo avvio,
  una sola volta; disattivata durante il test automatico).
- `src/main/windows.ts`, `src/main/tray.ts`: titoli, tooltip e icona 32 px.
- `src/main/twitch/emotes.ts`: User-Agent `ChatDock/0.10.0` verso 7TV, BetterTTV e FrankerFaceZ.
- `src/renderer/index.html`, `OverlayApp.tsx`, `ActivityApp.tsx`, `SettingsApp.tsx`: titoli e testi.
- `package.json` (`name: chatdock`, `version: 0.10.0`), `electron-builder.yml`
  (`productName: ChatDock`, `artifactName: ChatDock-${version}-Setup.${ext}`, `shortcutName: ChatDock`).
- `appId` resta **`com.streamchat.overlay`**: cambiarlo avrebbe fatto convivere due installazioni e
  avrebbe rotto gli aggiornamenti automatici.

### Test eseguiti

- `npm.cmd run typecheck` e `npm.cmd run build`: superati.
- `npm.cmd run smoke`: **`ok: true`** con il nuovo controllo `identityOk`:
  - nome dell’app **ChatDock**;
  - icona della finestra **512×512**, icona della tray **32×32**;
  - titolo dell’overlay che contiene **ChatDock**;
  - nome esteso **ChatDock - MultiChat Overlay** visibile nelle impostazioni.
- Controllo visivo dello screenshot `%TEMP%\streamchat-smoke-settings.png`: intestazione
  `CHATDOCK - MULTICHAT OVERLAY` e versione `v0.10.0`.
- Controllo visivo delle icone 512, 32 e 16 px: la fessura resta riconoscibile a tutte le dimensioni.

### Installer

- `npm.cmd run dist` produce `release/ChatDock-0.10.0-Setup.exe`.
- Poiché cambia il nome del prodotto, la nuova versione si installa in una cartella diversa dalla
  0.9.0: la vecchia **StreamChat Overlay** va disinstallata a mano dalle impostazioni di Windows.
  I dati non si perdono: al primo avvio la configurazione viene copiata nella nuova cartella.

## 3.2 Grafica e sezioni delle impostazioni

### Ricerca: cosa rende un’interfaccia “fatta dall’IA”

Prima di toccare il codice sono state lette indicazioni pubbliche sui difetti tipici delle
interfacce generate automaticamente e sulle buone pratiche delle app desktop:

| Fonte | Cosa dice | Come è stata applicata |
| --- | --- | --- |
| Microsoft Learn, *Guidelines for app settings* | Le impostazioni vanno raggruppate per argomento, con etichette brevi, spiegazioni sotto il controllo e nessuna opzione rara in primo piano. | Ogni controllo ha titolo e nota; le opzioni rare stanno sotto “Come funziona”; 7 sezioni con barra laterale. |
| Microsoft Learn, *NavigationView* | In una finestra desktop la navigazione principale sta a sinistra, con voce selezionata evidente e contenuto in una sola area che scorre. | Barra laterale fissa da 232 px, voce attiva con fondo e icona d’accento, contenuto centrato e scorrevole. |
| Nielsen Norman Group, articoli su *settings* e *information architecture* | Troppe schermate annidate confondono: meglio poche sezioni, una sola colonna di contenuti, testi che spiegano il perché. | Sette sezioni piatte, nessuna scheda dentro una scheda, note in italiano semplice. |
| Paralect, *Signs of AI slop* (2025) | I segni tipici sono: gradiente viola/blu, testi generici, card dentro card, emoji come icone, spaziature casuali, ombre ovunque, troppe cose che brillano. | Eliminati viola, gradienti, ombre e card annidate; un solo set di icone a tratto; scala di spaziature fissa. |
| Tech Arion, riassunto delle linee guida Anthropic sul design | Contrasto leggibile, gerarchia chiara, superfici piatte, un solo accento, tipografia sobria. | Un solo carattere (Segoe UI Variable), un solo accento ambra, contrasto verificato in entrambi i temi. |

Riassunto operativo: **poche sezioni, una sola colonna, un solo accento, un solo carattere, un solo
set di icone, spaziature regolari, testi concreti in italiano, stati vuoti che spiegano il passo
successivo.**

### Tabella “prima / dopo”

| Prima (0.10.0) | Dopo (3.2) |
| --- | --- |
| Scheda unica con linguette in alto per piattaforma, aspetto e activity feed | Barra laterale a gruppi con **Collegamenti**, **Chat**, **Feed attività**, **Aspetto**, **Scorciatoie**, **Generali**, **Informazioni** |
| Accento viola di Twitch usato per tutta l’interfaccia | Accento ambra `#E3A857` derivato dal logo; i colori delle piattaforme restano solo sui loro loghi |
| Card dentro card, con bordi e sfondi ripetuti | Un solo livello di pannelli, righe separate da una linea sottile |
| Icone miste (glifi Unicode, emoji, SVG diversi) | Un solo set di icone a tratto in `components/Icons.tsx` |
| Scorciatoie in una tabella con etichette lunghe | Elenco a tre colonne: azione, tasti, stato |
| Nessuna anteprima dell’aspetto | Anteprima dal vivo della chat mentre si muovono i cursori |
| Solo tema scuro | Tema **Scuro / Chiaro / Come Windows**, predefinito scuro |

### Struttura delle sezioni

La barra laterale è divisa in tre gruppi: **Area operativa** (Collegamenti, Chat, Feed attività),
**Personalizzazione** (Aspetto, Scorciatoie) e **Sistema** (Generali, Informazioni), con *Sistema*
ancorato in fondo e separato da una linea.

- **Collegamenti** — Twitch, YouTube e TikTok con il solo campo del canale, lo stato e i pulsanti
  **Connetti** e **Scollega** (rosso, visibile solo quando la chat è collegata). Le note lunghe sono
  state tolte; i dettagli restano sotto “Come funziona”.
- **Chat** — disposizione rapida (*Tutte insieme* / *Una per finestra*), riga **Mostra in** per ogni
  piattaforma, interruttore **Icona del canale di origine** nella chat condivisa di Twitch e riquadro
  **Finestre della chat** con modalità, mostra/nascondi e ripristina posizione.
- **Feed attività** — interruttore generale, cinque tipi di evento, finestra nera, mostra/nascondi,
  posizione, massimo eventi, opacità, testo, durata.
- **Aspetto** — anteprima dal vivo, tema dell’app, aspetto della chat per l’overlay scelto (opacità,
  testo 12–56 px, durata) e ripristino.
- **Scorciatoie** — elenco delle scorciatoie globali con stato reale di registrazione.
- **Generali** — avvio con Windows, nascondi dalla cattura schermo, modalità demo e **Lingua**
  dell’interfaccia (per ora solo italiano).
- **Informazioni** — nome esteso, versione, Electron/Chrome/Node, cartella dati, privacy, esci.

Correzioni richieste e applicate dopo la proposta iniziale: **Mostra in** sta in *Chat* (non in
*Collegamenti*), **modalità demo** e **esclusione dalla cattura** stanno in *Generali* (non in
*Aspetto*), l’**icona della chat condivisa** sta in *Chat* (non in *Collegamenti*), la dicitura
**Activity feed** è diventata **Feed attività** in tutta l’app.

### Tema chiaro e scuro

- `AppTheme = 'dark' | 'light' | 'system'` salvato in `config.json` come `theme`, predefinito
  `dark`; il valore passa da `settings:set-theme` a `ConfigStore.setTheme` con validazione.
- Il renderer applica `document.documentElement.dataset.theme`; con *Come Windows* segue
  `prefers-color-scheme` e si aggiorna al volo se Windows cambia tema.
- `:root` contiene i colori scuri; `:root[data-theme="light"]` li ridefinisce con lo stesso nome
  semantico (`--bg`, `--surface`, `--text`, `--muted`, `--border`, `--accent`…), quindi non serve
  duplicare nessun componente.
- La finestra delle impostazioni nasce già con il colore di sfondo giusto (`nativeTheme` +
  configurazione), così non lampeggia bianca o nera all’apertura.
- **L’overlay e il feed attività restano sempre scuri:** non devono schiarirsi sopra il gioco.

### Interfaccia

- Griglia `232 px | resto`: barra laterale con marchio, tre gruppi di voci (Area operativa,
  Personalizzazione, Sistema) e versione in basso; contenuto largo al massimo 760 px, centrato.
- `.panel` unico livello, senza card annidate; `.setting-row` allinea titolo, nota e controllo.
- `.status-pill` con pallino per *Connesso*, *Connessione…*, *Errore*: lo stato si legge anche senza
  leggere il testo.
- `.segmented` per scelte esclusive (tema, disposizione, overlay da modificare).
- `.preview-*` per l’anteprima: uno sfondo a scacchi simula il desktop, la bolla usa opacità e
  dimensione testo reali e tre messaggi mostrano logo, autore, badge e testo.
- Testi vuoti in italiano: per esempio, se non c’è nessuna chat assegnata, la sezione *Chat* spiega
  di usare **Mostra in**.
- Icone aggiunte al set unico: collegamento, chat, tavolozza, tastiera, cursori, informazioni, sole,
  luna, monitor.
- Finestra impostazioni più comoda: 900×780 px, minimo 720×560.

### Test eseguiti

- `npm.cmd run typecheck` e `npm.cmd run smoke`: superati, **`ok: true`**.
- Nuovi controlli dello smoke test:
  - `settingsNavCount = 7` e le sette voci nell’ordine previsto;
  - `settingsUiOk` con tema iniziale `dark`, passaggio a `light` (sfondo `rgb(245, 244, 241)`),
    ritorno a `dark` (sfondo `rgb(11, 11, 12)`);
  - anteprima dal vivo: portando Overlay 2 a 40 px il testo dell’anteprima diventa `40px`, mentre
    Overlay 1 resta a 16 px;
  - raccolta del testo di tutte le sezioni (`settingsAllText`) per verificare che i contenuti
    principali siano presenti in qualunque sezione sia aperta.
- Screenshot salvati in `%TEMP%`: `streamchat-smoke-settings.png` (Collegamenti),
  `-chat.png`, `-aspetto.png`, `-activity.png`, `-scorciatoie.png`, `-generali.png`,
  `-light.png` (tema chiaro) e `-split.png` (due overlay).
- Controllo visivo: leggibilità dei testi secondari in entrambi i temi, allineamento delle righe,
  nessun viola residuo, icone coerenti.

### 3.2.1 Rifinitura dopo la prova dell’utente

Dopo la prima prova sono stati chiesti ritocchi precisi. Sono tutti applicati e testati.

- **Modalità finestra pulita e colorata:** via i bordi viola da maniglie e barra degli strumenti.
  L’overlay in modalità finestra ha bordo `#232326`, intestazione `#0b0b0c`, barra strumenti a tutta
  larghezza `#131315` con etichetta ambra `#e3a857` e valori chiari. Le maniglie sono invisibili,
  tranne una piccola presa grigia `#33333a` ai quattro angoli, che diventa ambra al passaggio del
  mouse. Rimosso il pulsante “Torna trasparente” con la spunta: la stessa cosa si fa con l’occhio o
  con `Ctrl+Alt+E`.
- **`Ctrl+Alt+E` vale anche per il feed attività:** `WindowManager.setAllOverlayModes` imposta il
  modo su chat e feed, e `getOverlayMode()` considera il feed quando è acceso. La voce della tray
  recita **Finestra nera (tutto)**.
- **Barra laterale a gruppi:** *Area operativa* (Collegamenti, Chat, Feed attività),
  *Personalizzazione* (Aspetto, Scorciatoie), *Sistema* (Generali, Informazioni) ancorato in basso
  con una linea di separazione.
- **“Feed attività” al posto di “Activity feed”** nella barra laterale, nel titolo della finestra,
  nella tray, nelle scorciatoie e nei testi.
- **Lingua in Generali:** riga **Lingua dell’interfaccia** con scelta *Italiano*, salvata in
  configurazione (`language: 'it'`); la nota dice che per ora l’app è solo in italiano.
- **Collegamenti snelliti:** tolti i testi introduttivi, l’etichetta sopra il campo e le note lunghe;
  resta il campo con il suggerimento, **Connetti** e **Scollega** in rosso accanto quando la chat è
  collegata. La parola “Riconnetti” non esiste più: in caso di errore si usa di nuovo **Connetti**.
- **Icona del canale nella chat condivisa spostata in Chat**, nel riquadro “Chat condivisa di
  Twitch”, perché riguarda le chat e non il collegamento.
- **Novità nel test automatico:** `activityEditOnOk` e `activityEditOffOk` verificano che
  `Ctrl+Alt+E` porti il feed in modalità finestra e lo riporti trasparente; il testo delle
  impostazioni controlla la presenza di **Lingua dell’interfaccia** e **Italiano**.
- **Test sull’app installata:** lo smoke test apriva l’interruttore **Avvio con Windows** senza
  aprire prima *Generali*, quindi nell’app confezionata (dove si vede una sola sezione alla volta)
  il pulsante non esisteva e il test si fermava con “Script failed to execute”. Ora il test apre
  *Generali* e controlla che il pulsante ci sia; sull’app installata il risultato è **`ok: true`**
  con avvio con Windows attivato e ripristinato.
- Screenshot aggiornati: `%TEMP%\streamchat-smoke-edit.png` (modalità finestra senza viola) e
  `%TEMP%\streamchat-smoke-activity.png` (feed in modalità finestra).
- **Installer:** `release/ChatDock-0.10.0-Setup.exe` ricreato e installato sul PC; l’app installata
  riparte con i dati già presenti.
