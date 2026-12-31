<img src="resources/logo.png" width="88" alt="Logo ChatDock">

# ChatDock

**ChatDock - MultiChat Overlay**: app per Windows 11 che unisce in una sola finestra sovrapposta le chat live di **Twitch**, **YouTube** e **TikTok**.

## Stato

**Fluidità (versione 1.5.0).** Chat e feed attività scorrono con un movimento breve e morbido: i nuovi messaggi ed eventi entrano con una comparsa leggera (0,28–0,32 s) e, se si è già in fondo, la lista accompagna i nuovi arrivi verso il basso senza contrastare chi risale a mano. Il feed attività è stato alleggerito (evento memoizzato, filtro ricalcolato solo quando serve, orario formattato una volta) e nelle impostazioni il cursore **Massimo eventi a schermo** aggiorna l’anteprima subito e salva una sola volta a fine movimento; cambiando sezione la pagina torna in cima e i pannelli entrano con una comparsa breve. Aggiunti anche piccoli riscontri alla pressione dei controlli, bordi al passaggio del mouse e contorno di focus oro. Le animazioni restano attive anche con gli effetti di animazione di Windows spenti (su questo PC lo sono) perché la fluidità è stata chiesta esplicitamente; sono tutte brevi e leggere. Dettagli in `docs/ONDATA-7-FLUIDITA.md`.

**Apple, Liquid Glass e oro (versione 1.4.0).** ChatDock segue le **Apple Human Interface Guidelines** con **angoli stondati** (10 / 14 / 22 px), font di sistema, interruttore 51×31, segmenti, campi e slider Apple. Il **Liquid Glass** copre tutta l’app — barra laterale, barra del titolo, guida, avviso di aggiornamento e controlli (pulsanti, segmenti, campi, select) — mentre **Finestre normali** e **overlay di chat e feed** restano neri e opachi. L’unico accento è l’**oro** `#FFC000` (tema chiaro `#917300`), non più il blu. Ci sono due nuovi interruttori: **Riquadri dei messaggi** (per ogni overlay chat) e **Riquadri degli eventi** (per ogni finestra del feed) per far sparire i riquadri stondati dietro ogni riga. Dettagli in `DESIGN.md` e `docs/ONDATA-6-LIQUID-GLASS-ORO.md`; il restyle 1.3.0 resta in `docs/RESTYLE-APPLE.md`. Le tre skill installate sono citate in `DESIGN-LICENSE.md` (MIT).

**Finestra normale ed Edit Mode (versione 1.2.0, inclusa).** Ogni overlay attivo e ogni finestra del feed attività ha una **Finestra** normale in stile chat popup di YouTube Studio: frame **nativo di Windows** (didascalia, riduci a icona, ingrandisci, tutto schermo, bordo ridimensionabile e X), non sempre sopra le altre e presente nella barra delle applicazioni. Dentro c’è solo la chat o il feed, su sfondo nero pieno. La **X** chiude solo quella Finestra e ChatDock resta nella tray. La vecchia **Finestra nera** si chiama ora **Edit Mode**: niente più quadrati visibili, bordo 2 px `#494949`, zone invisibili su bordi e angoli per ridimensionare. `Ctrl+Alt+W` (modificabile) apre o nasconde le Finestre; `Ctrl+Alt+E` resta per trasparente ↔ Edit Mode. Dettagli in `docs/ONDATA-5-FINESTRA-EDIT-MODE.md`.

**Design precedente — Lamborghini (versione 1.1.0).** Nero assoluto, pannelli `#181818`/`#202020`, oro `#FFC000`, maiuscolo spaziato e angoli netti sono stati sostituiti dallo stile Apple nella 1.3.0; il documento storico resta in `docs/ONDATA-4-DESIGN-LAMBORGHINI.md`.

Resta incluso il **Collaudo finale (1.0.0)**: **log locale** in `%APPDATA%\ChatDock\logs\chatdock.log` (resta sul tuo PC, ruota a 1 MB) e in **Impostazioni → Informazioni → Diagnostica** ci sono **Apri cartella log** e **Copia diagnostica**: copia versioni, stato di overlay/feed/connessioni, scorciatoie, aggiornamenti e ultime righe del log, senza nomi dei canali, password, token o chiavi. Tutte le verifiche sono raccolte in `docs/COLLAUDO-FINALE.md`.

Restano l’**Ondata 3.8 (0.15.0)**, l’**Ondata 3.7 (0.14.0)** e l’**Ondata 3.6 (0.13.0)**. Il **menu è più corto**: la sezione **Aspetto** non esiste più e anteprima e **Aspetto della chat** stanno dentro **Chat**, come per il feed attività. Le **scorciatoie sono personalizzabili**: in **Scorciatoie** ogni comando ha **Cambia** (premi la combinazione che vuoi), **Ripristina predefinite** e il controllo dei doppioni. Anche il **feed attività** si può dividere in **2 o 3 finestre indipendenti**, una per piattaforma, con posizione, dimensione, modalità, aspetto e numero di eventi propri, come le chat.

L’**Ondata 3.7 (0.14.0)** resta inclusa: il controllo degli aggiornamenti parte **da solo a ogni apertura** e, se c’è una versione nuova, **prima di mostrare qualsiasi finestra** compare un **popup al centro dello schermo** con **Installa** e **Non ora**: l’app resta ferma finché non rispondi. In **Generali** c’è l’impostazione **Overlay trasparenti all’avvio**, attiva per predefinito: chat e feed partono trasparenti anche se l’ultima volta erano in Edit Mode.

Resta l’**Ondata 3.6 (0.13.0)**: il **feed attività** raccoglie anche gli eventi di **YouTube** — Super Chat e Super Sticker, nuovi membri, abbonamenti regalati — e di **TikTok** — regali e abbonamenti Super Fan. Le impostazioni del feed sono raggruppate per piattaforma (Twitch, YouTube, TikTok) e ogni tipo si accende o si spegne da solo. Con la demo compaiono subito un evento Twitch, uno YouTube e uno TikTok.

Restano tutte le funzioni dell’**Ondata 3.5 (0.12.2)**: impostazioni minimali senza riquadro **Come funziona**, un solo pulsante **Connetti**/**Scollega**, campo **YouTube su una riga sola**, niente avviso “Il canale non è in diretta” (lo stato resta nella pillola **Offline**), **Messaggi sempre visibili** ed **Eventi sempre visibili**. E restano la **guida al primo avvio** in 7 passaggi (Ondata 3.3), gli **aggiornamenti su richiesta** (Ondata 3.4), la grafica con **barra laterale** a sei sezioni, il **tema chiaro o scuro**, la **lingua** e l’**anteprima dal vivo**, il nome **ChatDock** con il logo “Fessura di luce” e tutte le funzioni precedenti: chat **tutte insieme** oppure **divise in 2 o 3 overlay indipendenti**, overlay **trasparente** o **Edit Mode** (con la Finestra normale separata), testo fino a **56 px**, **foto del canale** nella chat condivisa Twitch, chat di Twitch, YouTube e TikTok con il **solo nome del canale** (senza login) ed **emote di 7TV, BetterTTV e FrankerFaceZ** su Twitch.

## Cosa c'è in questa versione

- **Finestra normale (stile chat popup di YouTube Studio):** una Finestra per ogni overlay attivo e per ogni finestra del feed attività, con frame nativo di Windows (riduci a icona, ridimensiona, tutto schermo, X), senza intestazione, toolbar o maniglie finte. Non è sempre sopra le altre ed è nella barra delle applicazioni. La X chiude solo quella Finestra; ChatDock resta nella tray. Posizione e dimensione sono salvate a parte (`popupBounds`). Dettagli in `docs/ONDATA-5-FINESTRA-EDIT-MODE.md`.
- **Edit Mode:** la vecchia **Finestra nera** cambia nome in **Edit Mode**; niente più quadrati visibili, solo bordi e angoli invisibili da trascinare per ridimensionare, con bordo 2 px `#494949`. Si attiva con `Ctrl+Alt+E`, l’occhio barrato o l’interruttore nelle impostazioni.
- **Nuova scorciatoia `Ctrl+Alt+W`:** apre o nasconde tutte le Finestre normali; modificabile in **Scorciatoie**. Voce **Finestra (`Ctrl+Alt+W`)** nella tray.
- **Design Apple, Liquid Glass e oro:** barra laterale, barra del titolo, guida, avviso di aggiornamento e controlli in vetro sfocato; contenuti su pannelli opachi con angoli da 22 px; pulsanti, campi, interruttore Apple 51×31, segmenti e slider arrotondati; accento oro (`#FFC000` scuro, `#917300` chiaro); temi scuro e chiaro; rispetto di movimento ridotto, trasparenza ridotta e contrasto maggiore. Finestre normali e overlay di chat e feed restano neri e opachi. Se Windows ha gli **effetti di trasparenza** spenti, il vetro diventa automaticamente una superficie piena. Dettagli in `DESIGN.md` e `docs/ONDATA-6-LIQUID-GLASS-ORO.md`.
- **Riquadri dei messaggi ed eventi:** in **Chat › Aspetto della chat** l’interruttore **Riquadri dei messaggi** (per ogni overlay) toglie o rimette il riquadro stondato dietro ogni messaggio; in **Feed attività › Eventi e aspetto** lo stesso si chiama **Riquadri degli eventi**. Spenti, resta solo il testo.
- **Diagnostica e log locale:** in **Impostazioni → Informazioni → Diagnostica** trovi il percorso del log, **Apri cartella log** e **Copia diagnostica**. Il log non esce dal PC; chiavi e token vengono sostituiti con `[omesso]` anche se finissero per errore in un messaggio.
- **Nome e logo nuovi:** l’app si chiama **ChatDock** e usa il logo “Fessura di luce” nell’installer, nella finestra, nella barra delle icone e nella tray.
- **Impostazioni minimali:** via il riquadro **Come funziona**, via le descrizioni ripetute; ogni collegamento ha **un solo pulsante** — **Connetti** quando il canale è scollegato, **Scollega** quando è collegato. Il campo YouTube è una **riga sola** (per più dirette separa i link con una virgola).
- **Messaggi sempre visibili:** in **Chat** l’interruttore **Messaggi sempre visibili** tiene la chat piena e non fa sparire i messaggi; spento, torna la **Durata dei messaggi**. Lo stesso interruttore, come **Eventi sempre visibili**, c’è nel **Feed attività**.
- **Guida al primo avvio:** al primo avvio si apre una finestra con sette passaggi — **Benvenuto**, **Twitch**, **YouTube**, **TikTok**, **Prova**, **Posizione**, **Fatto**. Ogni passaggio si può saltare e i campi collegano davvero i canali. Si riapre da **Impostazioni → Generali → Rivedi la guida** o dalla tray.
- **Aggiornamenti su richiesta:** l’app installata controlla **da sola a ogni apertura** e ogni 4 ore se c’è una versione nuova su GitHub Releases. All’avvio il controllo avviene **prima di mostrare overlay e impostazioni**; se c’è una versione nuova compare un **popup al centro dello schermo** con **Installa** e **Non ora** e l’app aspetta la risposta. Il download parte **solo dopo il sì**, poi l’app si chiude, installa in silenzio e riparte aggiornata. Le impostazioni e i canali restano. Nessun dato personale, nessuna telemetria.
- **Impostazioni ridisegnate:** barra laterale a gruppi — **Area operativa** (Collegamenti, Chat, Feed attività), **Personalizzazione** (Scorciatoie), **Sistema** (Generali, Informazioni) — con un solo set di icone, un solo carattere, niente viola e niente card annidate. L’aspetto della chat sta **dentro Chat**, accanto alle finestre.
- **Tema chiaro o scuro:** **Scuro**, **Chiaro** oppure **Come Windows**, in **Generali**. L’overlay resta sempre scuro per non coprire il gioco.
- **Anteprima dal vivo:** nella sezione **Chat** la chat di esempio cambia subito quando muovi opacità, dimensione del testo e durata.
- **Chat separate in più overlay:** con i menu **Mostra in** puoi assegnare Twitch, YouTube e TikTok a **Overlay 1, 2 o 3**. Ogni overlay è una finestra indipendente con la sua posizione, la sua dimensione, la sua modalità e il suo aspetto; le finestre senza chat non vengono create.
- **Feed attività in una o più finestre:** una finestra propria fuori dagli overlay delle chat, oppure **due o tre finestre** con le piattaforme divise (per esempio Twitch nel Feed 1, YouTube nel Feed 2, TikTok nel Feed 3). Ogni finestra ha posizione, dimensione, modalità e aspetto propri, massimo eventi e tipi di evento scelti da sé. Da **Twitch** arrivano **nuovi abbonamenti, rinnovi, abbonamenti regalati, raid e bit**; da **YouTube** **Super Chat**, **Super Sticker**, **nuovi membri** e **abbonamenti regalati**; da **TikTok** **regali** e **abbonamenti Super Fan**. Si apre/chiude con `Ctrl+Alt+A` o dalla tray, finestra per finestra.
- Overlay in due modalità:
  - **trasparente** (predefinita): nessun bordo, sempre sopra le altre applicazioni, con l’opacità scelta;
  - **Edit Mode**: sfondo nero pieno, bordo visibile, intestazione, pulsanti e bordi/angoli invisibili per spostare e ridimensionare.
- La modalità scelta viene **ricordata al riavvio**.
- **Grafica essenziale**: solo i messaggi, senza effetti, bagliori o decorazioni.
- **Loghi reali** di Twitch, YouTube e TikTok accanto al nome dell'autore.
- **Click-through**: in modalità trasparente i clic passano al gioco o al programma sotto.
- **Occhio barrato** e `Ctrl+Alt+E`: passano da trasparente a Edit Mode e viceversa su **tutte le chat e sul feed attività**. Il pulsante e la scorciatoia mostrano sempre lo stesso stato.
- **X**: in Edit Mode chiude solo quell’overlay; l’app resta nella tray e si riapre con `Ctrl+Alt+H` o dalla tray. Nella **Finestra** normale la X di sistema chiude solo quella Finestra.
- **Scorciatoie globali personalizzabili** (predefinite):
  - `Ctrl+Alt+E` — trasparente / Edit Mode per tutte le chat e il feed attività;
  - `Ctrl+Alt+W` — mostra/nascondi le Finestre normali;
  - `Ctrl+Alt+H` — mostra/nascondi tutti gli overlay;
  - `Ctrl+Alt+1`, `Ctrl+Alt+2`, `Ctrl+Alt+3` — mostra/nascondi un singolo overlay;
  - `Ctrl+Alt+A` — mostra/nascondi le finestre del feed attività;
  - `Ctrl+Alt+S` — impostazioni.
  - In **Impostazioni → Scorciatoie** ogni riga ha **Cambia**: premi **Cambia**, poi la combinazione (Ctrl, Alt o Shift più un tasto). **Esc** annulla. Una combinazione già usata da ChatDock o da un altro programma viene rifiutata con un messaggio. **Ripristina predefinite** rimette tutte quelle qui sopra.
- **Aspetto personalizzabile per ogni overlay**: opacità dello sfondo, dimensione del testo **da 12 a 56 px** e durata dei messaggi.
- **Esclusione dalla cattura schermo** attivabile nelle impostazioni.
- **Icona nella tray**: clic per mostrare/nascondere; menu con l’elenco degli overlay attivi, le finestre del feed attività, Finestra (`Ctrl+Alt+W`), Edit Mode, cattura, demo, impostazioni ed esci.
- **Messaggi demo** di Twitch, YouTube e TikTok con badge, colori e orario.
- **Chat unificata**: i messaggi di Twitch, YouTube e TikTok compaiono nella stessa timeline, senza duplicati, e scompaiono dopo il tempo scelto.
- **Twitch reale**:
  - basta il **nome del canale**: nessun login, nessun token, nessun Client ID;
  - chat pubblica letta in modo **anonimo e in sola lettura**;
  - cancellazioni di messaggi e utenti;
  - badge, colore dell’autore ed **emote native di Twitch**;
  - **emote di 7TV, BetterTTV e FrankerFaceZ** del canale e globali;
  - **foto del canale di origine** nei messaggi della **chat condivisa**, disattivabile nelle impostazioni; nella demo ci sono due esempi subito e altri ne arrivano a intervalli regolari;
  - stato **Live/Offline** del canale;
  - **riconnessione automatica** con attese crescenti.
- **YouTube reale**:
  - basta il **nome del canale** (`@nomecanale`, nome semplice o indirizzo completo) **oppure il link di una diretta**;
  - con il nome del canale l’app collega **tutte le dirette attive** del canale, fino a 4, e le ricontrolla ogni minuto;
  - nessun login Google e nessuna chiave API personale;
  - chat pubblica letta in modo **anonimo e in sola lettura**;
  - cancellazioni di messaggi e utenti;
  - badge, colore dell’autore ed **emoji Unicode**;
  - attesa automatica se il canale è offline e collegamento quando parte la diretta;
  - **riconnessione automatica**.
- **TikTok reale**:
  - basta lo **username** (`@nomeutente`, nome semplice o indirizzo completo del profilo);
  - nessun login e nessun account TikTok;
  - chat pubblica della diretta letta in modo **anonimo e in sola lettura**;
  - cancellazioni di messaggi e utenti;
  - badge MOD, AUTORE, VERIFICATO, SUB e FAN;
  - attesa automatica se il canale è offline e collegamento quando parte la diretta;
  - **riconnessione automatica**.
- **Installer** per-utente, senza richiesta di amministratore.

## Come funziona

Le spiegazioni che prima stavano nel riquadro **Come funziona** delle impostazioni sono qui.

**Collegamenti.** In **Impostazioni → Collegamenti** basta il nome del canale: l’app legge la chat
pubblica in modo anonimo e in sola lettura, senza account, password o token. Quando il canale è
collegato il pulsante diventa **Scollega**; quando è scollegato resta **Connetti**. I messaggi
restano solo in memoria: nessuno storico e nessuna telemetria.

**Twitch.** Si usa `wss://irc-ws.chat.twitch.tv` con un utente anonimo `justinfan`: puoi leggere la
chat di qualsiasi canale, anche non tuo. Arrivano badge, colore dell’autore, emote native e le emote
di 7TV, BetterTTV e FrankerFaceZ. Lo stato Live/Offline viene controllato circa ogni minuto. Se la
connessione cade, l’app riprova da sola con attese crescenti.

**YouTube.** Non serve un progetto Google Cloud e non serve una chiave API: l’app apre la pagina
pubblica del canale (o della diretta) e usa l’endpoint della chat che YouTube carica nella pagina.
Con il nome del canale collega tutte le dirette attive, fino a 4; i link si possono separare con una
virgola. È una via **non ufficiale**: se Google cambia la pagina, YouTube può smettere di funzionare
finché non arriva una correzione. La chat esiste solo durante una diretta e alcune dirette
richiedono un account (età, iscritti, restrizioni geografiche). Le emoji personalizzate del canale
non sono disponibili: si vedono solo quelle Unicode.

**TikTok.** TikTok non offre un modo ufficiale per leggere la chat: l’app usa la libreria
`tiktok-live-connector` e un servizio esterno di firma (Euler Stream, piano gratuito, nessuna chiave
nell’uso normale). Può smettere di funzionare se TikTok cambia il sistema. Si collega un canale alla
volta e si vedono solo testo e badge, senza emote personalizzate.

**Feed attività.** Da **Twitch** arrivano sub, rinnovi, regali, raid e bit. Da **YouTube** arrivano
Super Chat, Super Sticker, nuovi membri e abbonamenti regalati; da **TikTok** regali e abbonamenti
Super Fan. I follow non passano dalla connessione anonima di Twitch. Gli eventi compaiono solo
mentre la diretta è in corso e restano in memoria: alla chiusura dell’app spariscono.

## Installazione

L'ultima versione installabile è la **1.5.0**, scaricabile da **https://github.com/mingheracing/ChatDock/releases/latest**. Gli aggiornamenti successivi vengono proposti dall’app.

1. Aprire la pagina **Releases** del repository e scaricare `ChatDock-1.5.0-Setup.exe` (oppure usare la copia in `release`).
2. Fare doppio clic sull’installer.
3. Se Windows mostra l'avviso SmartScreen: cliccare **Ulteriori informazioni** e poi **Esegui comunque** (l'installer non è firmato).
4. Scegliere la cartella di installazione e completare.
5. Al termine l'overlay appare in alto a destra e l'icona compare nella tray.

L'installazione è solo per l'utente corrente e non richiede la password di amministratore.

**Se avevi la vecchia “StreamChat Overlay”:** il nome è cambiato, quindi la nuova versione si installa a parte. Disinstalla prima la vecchia da **Impostazioni → App → StreamChat Overlay → Disinstalla**, poi installa ChatDock. Canali, posizioni e aspetto non si perdono: al primo avvio ChatDock copia la configurazione dalla vecchia cartella dati.

## Uso quotidiano

- **Clic attraverso l'overlay:** è il comportamento della modalità **trasparente**; non serve fare nulla.
- **Impostazioni:** la finestra ha una **barra laterale** a gruppi con sei sezioni: **Collegamenti**, **Chat**, **Feed attività**, **Scorciatoie**, **Generali**, **Informazioni**. L’aspetto della chat e l’anteprima stanno dentro **Chat**.
- **Chat separate:** **Impostazioni → Chat → Mostra in** e scegli **Overlay 1**, **2** o **3**. La finestra dell’overlay scelto compare subito; se togli tutte le chat da un overlay, quella finestra si chiude.
- **Vedere e gestire gli overlay:** **Impostazioni → Chat → Finestre della chat**: ogni riga mostra le chat assegnate, l’interruttore **Edit Mode**, i pulsanti **Apri Finestra**/**Chiudi Finestra** (per la Finestra normale), **Mostra/Nascondi** e **Ripristina posizione**.
- **Finestra normale:** **Apri Finestra** in **Impostazioni → Chat** (o **Feed attività**), `Ctrl+Alt+W`, o la voce tray **Finestra (`Ctrl+Alt+W`)**. Ha il frame nativo di Windows: riduci a icona, ridimensiona, tutto schermo e X; la X chiude solo quella Finestra. Non resta sempre sopra le altre. Posizione e dimensione sono ricordate.
- **Tema chiaro o scuro:** **Impostazioni → Generali → Tema dell’app**, scegli **Scuro**, **Chiaro** oppure **Come Windows**. Vale solo per le finestre dell’app: l’overlay resta sempre scuro.
- **Diagnostica:** **Impostazioni → Informazioni → Diagnostica**: **Apri cartella log** apre `%APPDATA%\ChatDock\logs\chatdock.log`; **Copia diagnostica** copia negli appunti un riepilogo (versioni, stato di overlay/feed/connessioni, scorciatoie, aggiornamenti, ultime righe del log) da incollare se chiedi aiuto. Non contiene nomi dei canali, password, token o chiavi.
- **Passare all’Edit Mode:** `Ctrl+Alt+E` (tutte le chat e il feed), l'**occhio barrato** di una finestra, la tray → **Edit Mode (tutto)** oppure l'interruttore nelle impostazioni.
- **Tornare trasparente:** `Ctrl+Alt+E`, l'occhio barrato (che ora significa "Rendi trasparente") o l'interruttore nelle impostazioni.
- **Partire sempre trasparente:** **Impostazioni → Generali → Overlay trasparenti all’avvio** (attivo per predefinito). Spegnendolo, l’app ricorda l’ultima modalità scelta (Edit Mode o trasparente).
- **Spostare:** in Edit Mode, trascinare l'intestazione "ChatDock" (o "ChatDock 2", "ChatDock 3" con più overlay); nella Finestra normale, trascinare la barra del titolo di Windows.
- **Ridimensionare:** in Edit Mode, trascinare un bordo o un angolo (le zone sono invisibili ma funzionano); nella Finestra normale, trascinare il bordo o gli angoli della finestra.
- **Chiudere un overlay:** la **X** in alto a destra in Edit Mode (l’app resta nella tray); la **X di sistema** nella Finestra normale chiude solo quella Finestra.
- **Nascondere/riaprire:** `Ctrl+Alt+H` per tutti, `Ctrl+Alt+1/2/3` per uno solo, oppure clic sull'icona della tray.
- **Impostazioni:** `Ctrl+Alt+S`, ingranaggio nell'overlay in modalità finestra, oppure tray → **Impostazioni…**.
- **Scorciatoie:** **Impostazioni → Scorciatoie**. Premi **Cambia** sulla riga che ti interessa, poi la combinazione (per esempio `Ctrl+Alt+H`); **Esc** annulla. **Ripristina predefinite** rimette tutte le scorciatoie iniziali. Se una combinazione è già usata da ChatDock o da un altro programma, Compare un messaggio e la vecchia resta attiva.
- **Testo più grande:** **Impostazioni → Chat**, scorri fino ad **Aspetto della chat**, scegli l’overlay con le linguette sopra i cursori e regola **Dimensione del testo**, da 12 a 56 px. L’anteprima in alto mostra subito il risultato.
- **Icona del canale nella chat condivisa Twitch:** **Impostazioni → Chat → Chat condivisa di Twitch** (attiva per predefinito). In demo, i messaggi "Ciao dalla chat condivisa!" e "Anche la mia community è qui!" hanno una piccola icona tonda dopo il logo Twitch; altri esempi arrivano ogni tanto.
- **Feed attività:**
  1. aprire **Impostazioni → Feed attività** e attivare l’interruttore;
  2. scegliere la **Disposizione**: **Tutte insieme** oppure **Una per finestra** (1, 2 o 3). Con i menu **Feed 1**, **Feed 2** e **Feed 3** si assegna ogni piattaforma alla finestra che si vuole;
  3. in **Finestre del feed** ogni riga ha **Edit Mode**, **Apri Finestra**/**Chiudi Finestra**, **Mostra/Nascondi** e **Ripristina posizione**;
  4. in **Eventi e aspetto** si scelgono i tipi di evento (raggruppati in **Twitch**, **YouTube** e **TikTok**), il massimo di eventi a schermo, l’opacità, il testo e la durata della finestra selezionata con le linguette;
  5. `Ctrl+Alt+A` oppure la tray mostrano/nascondono il feed, finestra per finestra; `Ctrl+Alt+E` cambia modalità alle chat e al feed insieme. Con la demo attiva compaiono subito tre eventi finti, uno per piattaforma.
- **Collegare Twitch:**
  1. aprire **Impostazioni → Collegamenti**;
  2. scrivere il **nome del canale** (per esempio `iltuocanale`) o incollare l’indirizzo completo;
  3. premere **Connetti**: la chat pubblica compare nell’overlay, anche se il canale non è tuo.
- **Scollegare Twitch:** **Impostazioni → Collegamenti → Scollega** (rosso, accanto a Connetti). Il canale resta salvato per la prossima volta.
- **Collegare YouTube:**
  1. aprire **Impostazioni → Collegamenti**;
  2. scrivere `@iltuocanale`, il nome semplice oppure incollare l’indirizzo del canale;
  3. premere **Connetti**: l’app trova **tutte le dirette attive** del canale (fino a 4) e ne mostra le chat. Se il canale ha una diretta orizzontale e una verticale, arrivano entrambe;
  4. in alternativa puoi incollare uno o più **link di dirette**, uno per riga (max 4 fonti);
  5. se il canale è offline, l’app attende e si collega quando parte una diretta.
- **Scollegare YouTube:** **Impostazioni → Collegamenti → Scollega** (rosso, accanto a Connetti). I canali e i link restano salvati.
- **Collegare TikTok:**
  1. aprire **Impostazioni → Collegamenti**;
  2. scrivere `@nomeutente`, il nome semplice oppure incollare l’indirizzo completo del profilo;
  3. premere **Connetti**: se il canale è in diretta, la chat pubblica compare nell’overlay;
  4. se il canale è offline, l’app attende e si collega quando parte la diretta.
- **Scollegare TikTok:** **Impostazioni → Collegamenti → Scollega** (rosso, accanto a Connetti). Lo username resta salvato.
- **Modalità demo:** **Impostazioni → Generali → Modalità demo**. Mostra messaggi finti, badge ed eventi senza collegare nessun canale.
- **Aggiornamenti:** **Impostazioni → Informazioni → Aggiornamenti**. L’app controlla da sola **all’apertura**, prima di mostrare overlay e impostazioni, e ogni 4 ore; **Cerca aggiornamenti** forza il controllo. Quando c’è una versione nuova compare al centro **Aggiornamento disponibile** con **Installa** e **Non ora**; il download parte solo dopo **Installa**, poi l’app si chiude, installa in silenzio e riparte. Restano la voce **Aggiornamento X disponibile · Installa…** nella tray e il pulsante in **Informazioni**. Gli aggiornamenti usano il repository pubblico **https://github.com/mingheracing/ChatDock**.
La guida completa è in `docs/ONDATA-3-4-AGGIORNAMENTI.md`.
- **Guida al primo avvio:** al primo avvio compare **Benvenuto in ChatDock** con i passaggi **Twitch**, **YouTube**, **TikTok**, **Prova** (demo) e **Posizione** (scorciatoie). Ogni passaggio si salta con **Salta il passaggio** e la guida intera si chiude con **X**, **Esc** o **Inizia a usare ChatDock**. Per rivederla: **Impostazioni → Generali → Rivedi la guida** o tray → **Guida al primo avvio…**. La spiegazione completa è in `docs/ONDATA-3-3-ONBOARDING.md`.
- **Lingua:** **Impostazioni → Generali → Lingua dell’interfaccia**. Per ora è disponibile solo l’italiano.
- **Nascondere l’overlay da registrazioni e condivisioni:** **Impostazioni → Generali → Nascondi dalla cattura schermo**.
- **Uscire dall'app:** tasto destro sull'icona della tray → **Esci**. Chiudere le finestre non chiude l'app.

## Comandi per lo sviluppo

Su questo PC usare sempre `npm.cmd`, non `npm`.

```powershell
npm.cmd install      # installa le dipendenze
npm.cmd run dev      # avvia l'app in sviluppo
npm.cmd run build    # controlla e compila
npm.cmd run smoke    # test automatico completo
npm.cmd run dist     # crea l'installer in release/
```

## Test eseguiti

- Controllo TypeScript e compilazione: superati.
- Avvio in sviluppo: riuscito.
- Test automatico in sviluppo, pacchettizzato e installato: `ok: true`.
- Click-through reale, modalità finestra, maniglie e ridimensionamento: verificati.
- Scorciatoie `Ctrl+Alt+E`, `Ctrl+Alt+H`, `Ctrl+Alt+1/2/3` e `Ctrl+Alt+S`: verificate con invio tasti reale.
- Aspetto e scadenza messaggi: verificati.
- Esclusione cattura: stato dell'API verificato.
- Installazione e disinstallazione NSIS: riuscite.
- Avvio con Windows: attivazione e disattivazione verificate sull'app installata.
- Ondata 1 — modalità trasparente e finestra nera: verificate con lo sfondo reale (pixel alfa 255 in finestra, 0 in trasparente) e con il click-through.
- Ondata 1 — occhio barrato: rende l’overlay trasparente e salva `overlayMode = transparent`.
- Ondata 1 — X: chiude l’overlay, l’app resta attiva e l’overlay si riapre.
- Ondata 1 — testo a 56 px: nessun taglio e nessuno scorrimento orizzontale nascosto.
- Ondata 1 — chat condivisa Twitch: il tag `source-room-id` produce il canale di origine; fuori dalla chat condivisa l’icona non compare.
- Ondata 1 — icone demo: due messaggi finti con due foto di canale diverse.
- Ondata 2.1 — tre overlay nel test automatico: spostando TikTok nell’Overlay 2 compare una seconda finestra, l’Overlay 1 mostra solo Twitch e YouTube, l’Overlay 2 solo TikTok; riportando TikTok nell’Overlay 1 la seconda finestra si chiude.
- Ondata 2.1 — `Ctrl+Alt+1`: nasconde solo l’Overlay 1 lasciando visibile l’Overlay 2; un secondo invio lo riapre.
- Ondata 2.1 — impostazioni: tre righe overlay, linguette dell’aspetto, interruttore **Finestra nera** indipendente e dimensione del testo separata per overlay (40 px su Overlay 2, 16 px su Overlay 1).
- Ondata 2.1 — migrazione: una configurazione della versione precedente (una finestra, modalità finestra, 70% di opacità, testo 30 px, 500×700) diventa Overlay 1 con tutte le chat, gli stessi valori e le vecchie chiavi rimosse.
- Ondata 2.2 — parser eventi Twitch: abbonamento, rinnovo con mesi, regalo multiplo con quantità, raid con spettatori e bit con quantità convertiti correttamente; follow e messaggi normali scartati.
- Ondata 2.2 — activity feed nel test automatico: finestra creata solo da attivo, tre eventi demo mostrati, filtro dei tipi, massimo eventi rispettato (2 con impostazione a 2).
- Ondata 2.2 — modalità finestra nera: pixel alfa **255** e clic trattenuti; ritorno trasparente con click-through reale.
- Ondata 2.2 — `Ctrl+Alt+A`: nasconde e riapre il feed attività; spegnendo il feed la finestra viene chiusa.
- Ondata 2.2 — scheda impostazioni **Feed attività** presente con interruttori, cursori e testi; screenshot `%TEMP%\streamchat-smoke-activity.png`.
- Ondata 2.2 — installer 0.9.0 installato: smoke test `ok: true`, feed attività, filtro, modalità finestra e `Ctrl+Alt+A` verificati; avvio con Windows attivato e ripristinato.
- Ondata 3.1 — nome e logo: test automatico `ok: true` con nome **ChatDock**, icona della finestra 512×512, icona della tray 32×32, titolo dell’overlay e nome esteso **ChatDock - MultiChat Overlay** nelle impostazioni; logo controllato a 512, 32 e 16 px; installer `ChatDock-0.10.0-Setup.exe` creato.
- Ondata 3.2 — impostazioni ridisegnate: test automatico `ok: true` con sette voci nella barra laterale nell’ordine previsto, passaggio **scuro → chiaro → scuro** con colore di sfondo diverso, anteprima dal vivo a 40 px su Overlay 2 mentre Overlay 1 resta a 16 px; screenshot di tutte le sezioni e del tema chiaro in `%TEMP%\streamchat-smoke-settings*.png`.
- Ondata 3.2.1 — rifinitura: `Ctrl+Alt+E` porta in modalità finestra (e riporta trasparente) anche il feed attività; barra laterale a gruppi, sezione **Feed attività**, riga **Lingua**, **Scollega** rosso accanto a **Connetti**; modalità finestra senza viola, con prese angolari visibili solo al passaggio del mouse. Screenshot `streamchat-smoke-edit.png` e `streamchat-smoke-activity.png` controllati.
- Ondata 3.2.1 — installer `ChatDock-0.10.0-Setup.exe` ricreato e installato: smoke test sull’app installata `ok: true`, con avvio con Windows attivato e ripristinato.
- Ondata 3.4 — aggiornamenti con un **finto server locale** (nessuna dipendenza da GitHub): `checking-for-update` → `update-available 99.0.0` → `download-progress 100` → `update-downloaded 99.0.0`; il server ha ricevuto solo `latest.yml` e l’installer, senza `.blockmap` e senza identificativo di staging.
- Ondata 3.4 — in sviluppo gli aggiornamenti sono spenti (`disabled`) e `checkForUpdates()` non fa richieste di rete; il test automatico `ok: true` con `updateOk` vero.
- Ondata 3.4 — installer `ChatDock-0.11.7-Setup.exe` con `latest.yml` (versione, dimensione e SHA-512 corretti) e `app-update.yml` con `provider: github`.
- Ondata 3.4 — **release reale su GitHub** `https://github.com/mingheracing/ChatDock`: pubblicata la 0.11.7 con installer e `latest.yml`; l’impronta SHA-512 scaricata da GitHub è identica a quella locale.
- Ondata 3.4 — **aggiornamento reale provato tre volte** (0.11.2 → 0.11.3, 0.11.4 → 0.11.6, 0.11.6 → 0.11.7): stati `checking` → `available` → `downloading` con percentuali reali → `downloaded`; il clic su **Riavvia e installa** chiude l’app, installa **senza finestre** e riapre ChatDock aggiornata. La cache degli installer viene svuotata all’avvio.
- Ondata 3.4 — **finestra “Aggiornamento pronto”** verificata con il debugger di Chromium (`index.html?window=update`) e con uno screenshot: testo “ChatDock 0.11.7 è pronta.”, pulsanti **Più tardi** e **Riavvia e installa**.
- Ondata 3.4 — **app installata 0.11.7**: smoke test `ok: true` con `updateOk`, `updateSectionOk` e `identityOk` veri; la configurazione in `%APPDATA%\ChatDock\config.json` è rimasta intatta dopo gli aggiornamenti.
- Ondata 3.4 — **notifiche di Windows:** sul PC di prova sono disattivate a livello di sistema, quindi la notifica di Windows non si vede; per questo l’avviso principale è la finestra dell’app.
- Ondata 3.3 — guida al primo avvio: test automatico `ok: true` con `onboardingOk` (7 passaggi, titoli nell’ordine previsto, **Avanti** funzionante, chiusura con `onboardingDone = true`) e `guideSectionOk` (**Guida al primo avvio** e **Rivedi la guida** in *Generali*); screenshot `%TEMP%\streamchat-smoke-onboarding.png` e `%TEMP%\streamchat-smoke-onboarding-controls.png`.
- Ondata 3.3 — installer `ChatDock-0.12.0-Setup.exe` installato sopra la 0.11.9: smoke test sull’app installata `ok: true` con `onboardingOk`, `guideSectionOk`, `identityOk` e `updateOk`.
- Ondata 3.3 — primo avvio reale: avviando l’app installata con una cartella dati nuova la guida si apre **da sola** con **Benvenuto in ChatDock** e 7 passaggi; screenshot `%TEMP%\opencode\onboarding-first-launch.png`.
- Ondata 3.3 — release **`v0.12.0`** pubblicata su GitHub con installer e `latest.yml`; `releases/latest/download/latest.yml` restituisce `version: 0.12.0`.
- Ondata 3.5 — pulizia delle impostazioni e messaggi sempre visibili: test automatico `ok: true` con `neverExpires` (con durata 0 il messaggio resta oltre i 12 secondi) e `settingsAllText` che contiene **Messaggi sempre visibili**. Controllo dal vivo con il debugger di Chromium: il campo YouTube è un `<input>` a una riga, con Twitch collegato resta solo **Scollega**, dopo lo scollegamento torna solo **Connetti**, l’interruttore porta la durata a 0 e fa sparire il cursore **Durata dei messaggi**.
- Ondata 3.5 — installer `ChatDock-0.12.1-Setup.exe` installato sopra la 0.12.0: smoke test sull’app installata `ok: true` con `neverExpires`, `identityOk`, `onboardingOk`, `guideSectionOk`, `updateOk` e avvio con Windows attivato e ripristinato; screenshot `%TEMP%\opencode\final-collegamenti.png` e `%TEMP%\opencode\final-aspetto.png`.
- Ondata 3.5 — release **`v0.12.1`** pubblicata su GitHub con installer e `latest.yml`; `releases/latest/download/latest.yml` restituisce `version: 0.12.1` con la stessa SHA-512 dell’installer locale.
- Ondata 3.5.1 — tolto l’avviso “Il canale non è in diretta. La chat inizierà quando parte la diretta.” da YouTube (anche con più dirette) e TikTok: `OFFLINE_MESSAGE` rimosso dai servizi e `message` resta `null`, quindi sotto il campo non compare più nulla e lo stato resta nella pillola **Offline**. Installer `ChatDock-0.12.2-Setup.exe` installato e smoke test `ok: true`; release `v0.12.2`.
- Ondata 3.6 — activity feed per YouTube e TikTok: nuovo `src/main/tiktok/activity.ts` per regali e abbonamenti, `mapYouTubeActivity` per Super Chat, Super Sticker, membri e abbonamenti regalati, eventi inoltrati dai servizi al feed, demo con un evento per piattaforma e impostazioni raggruppate. Smoke test `ok: true` con `activityPlatformsOk`; screenshot `%TEMP%\opencode\activity-platforms.png` e `activity-settings.png`.
- Ondata 3.7 — avvio con controllo aggiornamenti: con un finto server locale (`latest.yml` 0.99.0) l’app apre **solo** il popup al centro, senza overlay; il popup è centrato (1920×1032 → 712, 341 per 480×350) e **Non ora** fa comparire overlay e feed. Nella prova la finestra di aggiornamento era l’unica aperta.
- Ondata 3.7 — **Overlay trasparenti all’avvio**: con l’impostazione accesa l’app parte trasparente anche con `mode: window` salvato (`START_EDITING false`, runtime `transparent`) e il file resta `window`; con l’impostazione spenta torna la finestra nera salvata (`START_EDITING true`). Smoke test `ok: true` con `startTransparentOk`.
- Ondata 3.8 — **menu più corto**: sei sezioni (**Collegamenti**, **Chat**, **Feed attività**, **Scorciatoie**, **Generali**, **Informazioni**); anteprima e **Aspetto della chat** dentro **Chat**. Smoke test `ok: true` con `settingsUiOk`, `settingsNavCount = 6` e i testi **Aspetto della chat**; screenshot `%TEMP%\streamchat-smoke-settings-chat.png` e `%TEMP%\opencode\v015-chat-appearance.png`.
- Ondata 3.8 — **feed attività in più finestre**: YouTube spostato nel Feed 2 crea una seconda finestra; il Feed 2 mostra solo la Super Chat e il Feed 1 solo gli eventi Twitch/TikTok. Filtro tipi, massimo eventi (2 nel Feed 1 mentre il Feed 2 resta a 5), finestra nera (alfa 255), ritorno trasparente, `Ctrl+Alt+E` su tutte le finestre e rimozione della finestra svuotata: verificati con `activitySplitOk`, `activitySplitFilterOk`, `activityMaxOk`, `activityWindowModeOk`, `activityEditOnOk` e `activityWindow2Removed`; screenshot `%TEMP%\streamchat-smoke-settings-activity-split.png`.
- Ondata 3.8 — **scorciatoie personalizzabili**: `setShortcut` cambia una scorciatoia e la registra davvero (`Control+Alt+F9` premuto con invio tasti reale), rifiuta una combinazione già usata, `resetShortcuts` riporta **Ctrl+Alt+A** e tutte le altre. Prova dal vivo con il debugger di Chromium: **Cambia** mostra “Premi i tasti…”, la pressione di `Ctrl+Alt+U` salva **Apri impostazioni** e **Ripristina predefinite** torna a `Ctrl+Alt+S`. Screenshot `%TEMP%\opencode\v015-shortcuts.png`.
- Ondata 3.8 — **migrazione del feed**: copiando la configurazione reale della 0.14.0 (una sola finestra, modalità finestra, durata 120 s, tipi Twitch) nella 0.15.0, il Feed 1 riceve tutte le piattaforme e gli stessi valori, i Feed 2 e 3 restano vuoti e le scorciatoie prendono i valori predefiniti.
- Versione 1.0.0 — **diagnostica e log locale**: lo smoke test scrive una riga con `key=SUPERSECRETO123 token=ALTROSEGRETO456`, verifica che nel file non restino i valori ma `[omesso]`, che il log contenga l’intestazione di avvio e che **Copia diagnostica** metta negli appunti versioni, stato di overlay/feed/connessioni e scorciatoie senza il segreto (`diagnosticsOk = true`). Screenshot `%TEMP%\streamchat-smoke-settings-diagnostics.png`.
- Versione 1.0.0 — **sicurezza**: nessun file sensibile nel repository, nessuna chiave o token tracciati, CSP attiva nell'app installata, `contextIsolation`, `sandbox` e `nodeIntegration: false` su tutte le finestre, permessi negati e navigazione esterna bloccata; dettagli in `docs/COLLAUDO-FINALE.md`.
- Versione 1.1.0 — **design Lamborghini** da `voltagent/awesome-design-md`: tela `#000000`, pannelli `#181818`/`#202020`, oro `#FFC000` come unico accento, testi maiuscoli con spaziatura ampia, angoli netti e pulsanti ghost/primari come da `DESIGN.md`. Typecheck pulito; smoke test `ok: true` con `settingsUiOk`, `activitySettingsUiOk`, `guideSectionOk`, `diagnosticsOk`, `identityOk` e `startTransparentOk`; screenshot in `%TEMP%\streamchat-smoke-settings*.png`, `-onboarding.png` e `-edit.png`.
- Versione 1.2.0 — **Finestra normale ed Edit Mode**: smoke test `ok: true` con `editVisualOk` (etichetta **Edit Mode**, bordo 2 px `#494949`, nessun quadrato visibile ma angolo 14 px con cursore `nesw-resize` e trascinamento che ridimensiona ancora), `popupOk` (Finestra chat con frame nativo verificato con `GetWindowLongPtr`: didascalia, bordo ridimensionabile, riduci a icona, ingrandisci, menu di sistema; non sempre sopra le altre; ridimensionabile/minimizzabile/massimizzabile/tutto schermo; titolo e URL `window=popup&overlay=1`; sfondo nero; niente intestazione/toolbar/maniglie finte; messaggi demo presenti; bounds 520×700 salvati; `Ctrl+Alt+W` nasconde e riapre; la X distrugge solo la Finestra e l’overlay resta vivo), `activityPopupOk` (stessa verifica per la Finestra del feed attività con eventi demo) e `settingsPopupOk` (pulsanti **Apri Finestra**/**Chiudi Finestra** e stato nella nota); screenshot `%TEMP%\streamchat-smoke-popup.png`, `-edit.png`, `-settings-chat.png` e `-onboarding-controls.png`. Installer `ChatDock-1.2.0-Setup.exe` installato e smoke test sull’app installata `ok: true`.
- Versione 1.3.0 — **restyle Apple con Liquid Glass**: token semantici scuro/chiaro, vetro su sidebar e barra del titolo (`blur(24px) saturate(180%)`), superfici opache con raggio 22 px, pulsanti 14 px, switch 51×31 px, segmenti 9/7 px, select 10 px, `h1` senza maiuscolo forzato, font di sistema, accenti `#0a84ff` (scuro) e `#007aff` (chiaro), sfondi impostazioni `rgb(0, 0, 0)` e `rgb(242, 242, 247)`; controllo `appleStyleOk` nello smoke test (`ok: true`), con fallback opaco verificato quando Windows segnala trasparenza ridotta. Screenshot `%TEMP%\streamchat-smoke-settings*.png`, `-settings-light.png`, `-onboarding.png`, `-edit.png`, `-popup.png`, `-activity.png`.
- Versione 1.4.0 — **Liquid Glass esteso, oro e riquadri dei messaggi/eventi**: skill `claude-liquid-glass` installata; accento oro `#ffc000` (scuro) e `#917300` (chiaro); vetro su pulsanti, segmenti, campi, select, pillole e avviso di aggiornamento, tolto da intestazione/toolbar dell’Edit Mode; interruttori **Riquadri dei messaggi** e **Riquadri degli eventi**. Smoke test `ok: true` con `messageBackgroundOk`, `activityBackgroundOk`, `appleStyleOk` aggiornato; installer `ChatDock-1.4.0-Setup.exe`.
- Versione 1.5.0 — **fluidità di interfaccia e feed attività**: scorrimento morbido con blocco in fondo e interruzione manuale per chat e feed (`src/renderer/src/lib/smoothScroll.ts`), evento del feed memoizzato (`ActivityItem.tsx`), filtro con `useMemo`, comparsa di messaggi (`message-in` 0,28 s), eventi (`activity-in` 0,32 s), pannelli e guida (`panel-in` 0,3 s), cursore massimo eventi con aggiornamento ottimistico e debounce 160 ms, ritorno in cima cambiando sezione, riscontri `:active`, hover e focus oro. Smoke test `ok: true` con `smoothnessOk` (feed rimpicciolito a 380×200, cinque eventi di prova, scorrimento fino in fondo `scrollTop` 147, `animationName` `activity-in` con durata reale `0.32s`, `message-in`, `panel-in`); installer `ChatDock-1.5.0-Setup.exe`.
- Twitch — controllo TypeScript, compilazione e test automatico: superati.
- Twitch — connessione IRC anonima reale al canale `pgl`: 25 messaggi ricevuti in 20 secondi.
- Twitch — conversione di messaggi reali: autore, colore, orario, badge e testo corretti.
- Twitch — conversione di un messaggio di esempio con emote: due emote riconosciute.
- Twitch — controllo canale inesistente: errore chiaro mostrato nell’app.
- Twitch — stato Live/Offline tramite endpoint pubblico: verificato.
- Twitch — URL emote ufficiale: `200 image/png`.
- Twitch — foto profilo del canale `montanablack88` (id `45044816`): nome e URL restituiti; URL `200 image/png`.
- YouTube — scheda, stato iniziale e nome canale non valido: verificati nel test automatico.
- YouTube — diretta reale `@SkyNews`: 17 messaggi ricevuti e convertiti.
- YouTube — diretta reale `@LofiGirl`: 59 messaggi ricevuti; emoji Unicode riconosciute.
- YouTube — badge e cancellazioni: conversione verificata con messaggi di esempio.
- YouTube — link diretti di diretta (`watch?v=`, `youtu.be`, `/live/`): chat letta con successo sulla diretta reale `4t4AQ15yj1M`; 65 messaggi nella prima pagina.
- YouTube — più fonti insieme: normalizzazione e deduplica di canali e link verificate nel test automatico; lo smoke test opzionale `SMOKE_YOUTUBE_MULTI=1` verifica due dirette contemporanee nell’overlay.
- YouTube — canale con più dirette: `@LofiGirl` ha restituito **4 dirette attive**, `@ChillhopMusic` 3, `@NASA` 2; i messaggi sono arrivati da più dirette insieme con la fonte corretta. Lo smoke test opzionale `SMOKE_YOUTUBE_CHANNEL=@LofiGirl` verifica il caso nell’overlay.
- YouTube — canale offline `@MrBeast`: nessuna diretta attiva, attesa senza errori.
- YouTube — pagina del canale senza chat nella pagina principale: recupero automatico tramite la pagina del video e la chat popout, verificato con una prova controllata.
- YouTube — canale inesistente: errore chiaro.
- YouTube — app completa: messaggi comparsi nell’overlay, stato **Live**, scheda impostazioni con **LofiGirl · Live**.
- YouTube — scollegamento: stato restituito a `disconnected`.
- TikTok — scheda, stato iniziale e username non valido: verificati nel test automatico.
- TikTok — normalizzazione di username e indirizzi: verificata con otto casi.
- TikTok — conversione di messaggi reali: autore, testo, badge, cancellazioni e orario corretti.
- TikTok — diretta reale `tv_asahi_news`: connessione riuscita senza chiave personale, messaggi ricevuti e mostrati nell’overlay, stato **Live**.
- TikTok — scollegamento: stato restituito a `disconnected`.
- Chat unificata — timeline unica, deduplica per identificatore e scomparsa dei messaggi: verificate nel test automatico.
- Emote 7TV/BetterTTV/FrankerFaceZ — caricamento reale dal canale `montanablack88`: **819 emote** disponibili.
- Emote 7TV/BetterTTV/FrankerFaceZ — messaggi reali convertiti: **6 messaggi su 8** contenevano emote di terze parti.
- Emote — URL reali controllati: `200 image/webp`.
- Emote — test automatico con diretta reale: emote 7TV mostrata nell’overlay (`cdn.7tv.app`), risultato `ok: true`.

**Prova nell'app installata:** Twitch, YouTube, TikTok, Ondata 1, Ondata 2.1, Ondata 2.2, Ondata 3.1, Ondata 3.2, Ondata 3.4, Ondata 3.3, Ondata 3.5 e Ondata 3.6 completate e approvate; Ondata 3.7, Ondata 3.8 e collaudo finale riunite nella **1.0.0**; **Ondata 4 (design Lamborghini)** nella **1.1.0**; **Ondata 5 (Finestra normale ed Edit Mode)** nella **1.2.0**, approvata dall’utente; **Restyle Apple con Liquid Glass** nella **1.3.0**; **Liquid Glass esteso, oro e riquadri dei messaggi/eventi** nella **1.4.0**; **fluidità di interfaccia e feed attività** nella **1.5.0**, verificata con smoke test in sviluppo e sull’app installata.

Dettagli completi in `docs/ONDATA-7-FLUIDITA.md`, `docs/ONDATA-6-LIQUID-GLASS-ORO.md`, `docs/RESTYLE-APPLE.md`, `docs/ONDATA-5-FINESTRA-EDIT-MODE.md`, `docs/ONDATA-4-DESIGN-LAMBORGHINI.md`, `docs/COLLAUDO-FINALE.md`, `docs/ONDATA-3-8-MENU-SCORCIATOIE-FEED.md`, `docs/ONDATA-3-7-AVVIO.md`, `docs/ONDATA-3-6-FEED-ATTIVITA.md`, `docs/ONDATA-2-2-ACTIVITY-FEED.md`, `docs/ONDATA-2-1-CHAT-SEPARATE.md`, `docs/ONDATA-1-MODIFICHE.md`, `docs/FASE-7-EMOTE.md`, `docs/FASE-6-TIKTOK.md`, `docs/FASE-5-YOUTUBE.md`, `docs/FASE-4-TWITCH.md` e `docs/FASE-3-INTERATTIVO.md`.

## Limiti attuali

- Chat separate: ogni piattaforma può stare in **un solo overlay** alla volta (non si può duplicare la stessa chat in due finestre); gli overlay disponibili sono **3**.
- Feed attività: gli eventi arrivano solo durante una diretta. **YouTube** espone Super Chat, Super Sticker, membri e abbonamenti regalati; **TikTok** espone regali e abbonamenti Super Fan; i **follow** non sono disponibili con la connessione anonima di Twitch.
- Feed attività: ogni piattaforma può stare in **una sola finestra del feed** alla volta; le finestre disponibili sono **3** e quelle senza piattaforme non vengono create.
- Feed attività: gli eventi restano solo in memoria e spariscono alla chiusura dell’app; le finestre sono separate e non possono essere mostrate dentro Overlay 1–3.
- Feed attività: la modalità finestra si cambia per ogni finestra dalla scheda **Feed attività**, dal pulsante occhio della finestra o con `Ctrl+Alt+E`, che cambia insieme le chat e tutte le finestre del feed.
- Finestra normale: è una finestra di Windows come le altre, quindi può finire dietro ad altre applicazioni; non è trasparente e non è click-through, così il testo resta selezionabile. La **X** chiude solo quella Finestra; per riaprirla usa `Ctrl+Alt+W`, la tray o **Apri Finestra** nelle impostazioni. La Finestra parte chiusa e non si apre da sola al riavvio.
- Edit Mode: i bordi e gli angoli da trascinare per ridimensionare sono invisibili (nessun quadrato); il bordo è di 2 px `#494949`. `Ctrl+Alt+E` non apre più la Finestra normale.
- Scorciatoie: una combinazione senza Ctrl, Alt o Shift non è accettata; una combinazione già usata da ChatDock o da un altro programma viene rifiutata e resta attiva quella di prima.
- Twitch: un solo canale alla volta e chat in **sola lettura** (non si possono inviare messaggi).
- Twitch: le emote di 7TV/BetterTTV/FrankerFaceZ dipendono da servizi **non ufficiali** e possono mancare o cambiare; le emote native di Twitch restano sempre disponibili.
- Twitch: lo stato Live/Offline dipende da un endpoint pubblico di Twitch e può richiedere fino a un minuto.
- Twitch: la foto del canale nella chat condivisa dipende dalla pagina pubblica di Twitch; se non risponde, il messaggio resta senza icona. La chat condivisa si può provare senza una live solo con i messaggi demo.
- YouTube: la chat viene letta dalla pagina web pubblica con un sistema **non ufficiale**; YouTube può cambiarlo o limitarlo.
- YouTube: la chat esiste solo durante una diretta; alcune dirette possono richiedere un account (età, iscritti, restrizioni geografiche).
- YouTube: fino a 4 dirette contemporanee per canale e solo emoji Unicode; le emoji personalizzate del canale non sono disponibili.
- YouTube: l’elenco delle dirette attive viene ricontrollato circa ogni minuto; una diretta appena iniziata può comparire con qualche secondo di ritardo.
- TikTok: la chat viene letta con la libreria `tiktok-live-connector` e un servizio esterno di firma (**Euler Stream**); TikTok non offre un modo ufficiale e il sistema può cambiare o smettere di funzionare.
- TikTok: la chat esiste solo durante una diretta; un solo canale alla volta e solo testo (niente emote personalizzate).
- TikTok: l’uso intenso può richiedere una chiave gratuita di Euler Stream; nell’uso normale non serve.
- Testo a 56 px: su overlay molto stretto i messaggi vanno a capo su più righe; per leggere tutto conviene allargare la finestra.
- Aggiornamenti: funzionano solo nell’**app installata**, non in sviluppo o in una copia avviata da cartella; serve un repository GitHub **pubblico** e il numero di versione deve aumentare.
- Aggiornamenti: il download è completo (circa 119 MB) per scelta di privacy; senza Internet il controllo fallisce senza bloccare l’app.
- Aggiornamenti: finché `UPDATE_REPO` contiene il nome di esempio e il repository non è configurato, gli aggiornamenti restano spenti e l’app lo dice in **Informazioni** (ora il repository è configurato, quindi sono attivi).
- L'esclusione dalla cattura può non funzionare con alcuni giochi o programmi di registrazione.
- L'overlay non è garantito sopra giochi in fullscreen esclusivo o con anti-cheat.
- L'installer non è firmato, quindi SmartScreen mostrerà un avviso.
- Design: lo stile Apple usa il font di sistema (su Windows Segoe UI; nessun font Apple scaricato) e il logo “Fessura di luce” resta quello originale con l’ambra. Con gli **effetti di trasparenza** di Windows spenti il vetro sfocato si sostituisce con una superficie piena, come previsto dall’accessibilità. Il vetro volutamente **non** è applicato a Finestre normali e overlay di chat/feed. La skill `claude-liquid-glass` nasce per iOS 26 nativo: su Windows/Electron sono applicati i principi CSS, non le API native.
- Scorciatoie: se un altro programma occupa `Ctrl+Alt+W`, ChatDock lo segnala in **Scorciatoie** e la Finestra si può aprire dalla tray o dalle impostazioni.

## Documenti

- `docs/FASE-1-PIANO.md` — piano completo, verifiche, rischi e limiti.
- `docs/FASE-2-BASE.md` — base dell'app e overlay demo.
- `docs/FASE-3-INTERATTIVO.md` — overlay interattivo e personalizzazione.
- `docs/FASE-4-TWITCH.md` — Twitch: chat anonima con il nome del canale, emote e riconnessione.
- `docs/FASE-5-YOUTUBE.md` — YouTube: chat pubblica con il solo nome del canale, emoji e badge.
- `docs/FASE-6-TIKTOK.md` — TikTok: chat pubblica con il solo username, badge e riconnessione.
- `docs/FASE-7-EMOTE.md` — chat unificata ed emote di 7TV, BetterTTV e FrankerFaceZ.
- `docs/ONDATA-1-MODIFICHE.md` — overlay trasparente/finestra nera, testo 56 px, icone della chat condivisa Twitch.
- `docs/ONDATA-2-1-CHAT-SEPARATE.md` — chat separate in 2 o 3 overlay indipendenti.
- `docs/ONDATA-2-2-ACTIVITY-FEED.md` — activity feed Twitch con sub, rinnovi, regali, raid e bit.
- `docs/ONDATA-3-IDENTITA-GRAFICA.md` — Ondata 3: nome, logo, grafica a barra laterale, onboarding, aggiornamenti.
- `docs/ONDATA-3-4-AGGIORNAMENTI.md` — aggiornamenti da GitHub Releases, guida passo passo, privacy, firma del codice.
- `docs/ONDATA-3-7-AVVIO.md` — controllo aggiornamenti all’avvio con popup centrale e impostazione **Overlay trasparenti all’avvio**.
- `docs/ONDATA-3-3-ONBOARDING.md` — guida al primo avvio in 7 passaggi, permessi, limiti e test.
- `docs/ONDATA-3-5-PULIZIA.md` — impostazioni minimali, un pulsante Connetti/Scollega, YouTube a una riga, messaggi sempre visibili.
- `docs/ONDATA-3-8-MENU-SCORCIATOIE-FEED.md` — menu a sei sezioni, scorciatoie personalizzabili, feed attività in più finestre.
- `docs/COLLAUDO-FINALE.md` — diagnostica, log senza segreti, demo, sicurezza, checklist finale e tag v1.0.0.
- `docs/ONDATA-4-DESIGN-LAMBORGHINI.md` — design Lamborghini da `awesome-design-md`: scelta, colori, tipografia, componenti e test (storico).
- `docs/ONDATA-5-FINESTRA-EDIT-MODE.md` — Finestra normale con frame nativo, Edit Mode senza quadrati, nuova scorciatoia `Ctrl+Alt+W` e test.
- `docs/RESTYLE-APPLE.md` — restyle Apple con Liquid Glass 1.3.0: ricerca e skill installate, token, componenti, accessibilità e verifiche.
- `docs/ONDATA-6-LIQUID-GLASS-ORO.md` — 1.4.0: skill `claude-liquid-glass`, ritorno all’oro, vetro esteso con esclusioni, riquadri dei messaggi ed eventi e verifiche.
- `docs/ONDATA-7-FLUIDITA.md` — 1.5.0: scorrimento morbido di chat e feed, comparsa di messaggi/eventi/pannelli, ottimizzazioni del feed attività e delle impostazioni, nota sul movimento ridotto e verifiche.
- `DESIGN.md` — il design system applicato (Apple HIG e Liquid Glass), con fonti e licenze in `DESIGN-LICENSE.md`.
- `AGENTS.md` — decisioni tecniche e stato del progetto.

## Versione 1.5.0

Il progetto è alla **versione 1.5.0**: tutte le fasi e le ondate di modifiche sono completate, il collaudo finale della 1.0.0 è superato, chat e feed hanno la **Finestra normale** in stile chat popup di YouTube Studio con la vecchia finestra nera rinominata **Edit Mode**, l’interfaccia segue le **Apple Human Interface Guidelines** con **Liquid Glass** esteso a impostazioni, guida, avviso di aggiornamento e controlli (esclusi Finestre normali e overlay), l’accento è **oro** e ci sono gli interruttori **Riquadri dei messaggi** e **Riquadri degli eventi**. Dalla **1.5.0** chat e feed sono più fluidi: scorrimento morbido con blocco in fondo, comparsa leggera di messaggi, eventi e pannelli, feed attività alleggerito, cursore del massimo eventi con salvataggio a fine movimento. L’installer `ChatDock-1.5.0-Setup.exe` è pubblicato su GitHub Releases. I limiti noti sono elencati qui sopra; altri cambiamenti seguiranno solo con una nuova ondata di modifiche.

