# Chat Unificata

App per Windows 11 che unisce in una sola finestra sovrapposta le chat live di **Twitch**, **YouTube** e **TikTok**.

## Stato

**Ondata 1 completata (versione 0.7.1).** L’overlay può essere **trasparente** oppure una **finestra nera** con bordi, pulsanti e maniglie, e la scelta viene ricordata al riavvio. Il testo arriva fino a **56 px**. Nella **chat condivisa** di Twitch l’app mostra la **foto del canale di origine**. Twitch, YouTube e TikTok si collegano con il **solo nome del canale o username**, senza login. La chat è **unificata** e Twitch mostra anche le **emote di 7TV, BetterTTV e FrankerFaceZ**.

## Cosa c'è in questa versione

- Overlay in due modalità:
  - **trasparente** (predefinita): nessun bordo, sempre sopra le altre applicazioni, con l’opacità scelta;
  - **finestra nera**: sfondo nero pieno, bordo visibile, intestazione, pulsanti e otto maniglie per spostare e ridimensionare.
- La modalità scelta viene **ricordata al riavvio**.
- **Grafica essenziale**: solo i messaggi, senza effetti, bagliori o decorazioni.
- **Loghi reali** di Twitch, YouTube e TikTok accanto al nome dell'autore.
- **Click-through**: in modalità trasparente i clic passano al gioco o al programma sotto.
- **Occhio barrato** e `Ctrl+Alt+E`: passano da trasparente a finestra e viceversa. Il pulsante e la scorciatoia mostrano sempre lo stesso stato.
- **X**: chiude solo l’overlay; l’app resta nella tray e si riapre con `Ctrl+Alt+H` o dalla tray.
- **Scorciatoie globali**:
  - `Ctrl+Alt+E` — modalità finestra / trasparente;
  - `Ctrl+Alt+H` — mostra/nascondi overlay;
  - `Ctrl+Alt+S` — impostazioni.
- **Aspetto personalizzabile**: opacità dello sfondo, dimensione del testo **da 12 a 56 px** e durata dei messaggi.
- **Esclusione dalla cattura schermo** attivabile nelle impostazioni.
- **Icona nella tray**: clic per mostrare/nascondere; menu con modalità finestra, cattura, demo, impostazioni ed esci.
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

## Installazione

L’ultima versione installabile è la **0.7.1**, con overlay trasparente o finestra nera, testo fino a 56 px, icone della chat condivisa Twitch e chat unificata con emote di 7TV/BetterTTV/FrankerFaceZ.

1. Aprire la cartella `release`.
2. Fare doppio clic su `StreamChat-Overlay-0.7.1-Setup.exe`.
3. Se Windows mostra l'avviso SmartScreen: cliccare **Ulteriori informazioni** e poi **Esegui comunque** (l'installer non è firmato).
4. Scegliere la cartella di installazione e completare.
5. Al termine l'overlay appare in alto a destra e l'icona compare nella tray.

L'installazione è solo per l'utente corrente e non richiede la password di amministratore.

## Uso quotidiano

- **Clic attraverso l'overlay:** è il comportamento della modalità **trasparente**; non serve fare nulla.
- **Passare alla finestra nera:** `Ctrl+Alt+E`, il pulsante con l’**occhio barrato** nell’overlay, la tray → **Modalità finestra** oppure l’interruttore nelle impostazioni.
- **Tornare trasparente:** `Ctrl+Alt+E`, l’occhio barrato (che ora significa “Rendi trasparente”), la spunta nella toolbar o l’interruttore nelle impostazioni.
- **Spostare:** in modalità finestra, trascinare l'intestazione "Chat Unificata".
- **Ridimensionare:** in modalità finestra, trascinare un bordo o un angolo.
- **Chiudere l’overlay:** la **X** in alto a destra in modalità finestra. L’app resta nella tray.
- **Nascondere/riaprire:** `Ctrl+Alt+H` oppure clic sull'icona della tray.
- **Impostazioni:** `Ctrl+Alt+S`, ingranaggio nell'overlay in modalità finestra, oppure tray → **Impostazioni…**.
- **Testo più grande:** **Impostazioni → Aspetto → Dimensione del testo**, da 12 a 56 px.
- **Icona del canale nella chat condivisa Twitch:** **Impostazioni → Twitch → Icona del canale** (attiva per predefinito). In demo, i messaggi "Ciao dalla chat condivisa!" e "Anche la mia community è qui!" hanno una piccola icona tonda dopo il logo Twitch; altri esempi arrivano ogni tanto.
- **Collegare Twitch:**
  1. aprire **Impostazioni → Twitch**;
  2. scrivere il **nome del canale** (per esempio `iltuocanale`) o incollare l’indirizzo completo;
  3. premere **Connetti**: la chat pubblica compare nell’overlay, anche se il canale non è tuo.
- **Scollegare Twitch:** **Impostazioni → Twitch → Scollega Twitch**. Il canale resta salvato per la prossima volta.
- **Collegare YouTube:**
  1. aprire **Impostazioni → YouTube**;
  2. scrivere `@iltuocanale`, il nome semplice oppure incollare l’indirizzo del canale;
  3. premere **Connetti**: l’app trova **tutte le dirette attive** del canale (fino a 4) e ne mostra le chat. Se il canale ha una diretta orizzontale e una verticale, arrivano entrambe;
  4. in alternativa puoi incollare uno o più **link di dirette**, uno per riga (max 4 fonti);
  5. se il canale è offline, l’app attende e si collega quando parte una diretta.
- **Scollegare YouTube:** **Impostazioni → YouTube → Scollega YouTube**. I canali e i link restano salvati.
- **Collegare TikTok:**
  1. aprire **Impostazioni → TikTok**;
  2. scrivere `@nomeutente`, il nome semplice oppure incollare l’indirizzo completo del profilo;
  3. premere **Connetti**: se il canale è in diretta, la chat pubblica compare nell’overlay;
  4. se il canale è offline, l’app attende e si collega quando parte la diretta.
- **Scollegare TikTok:** **Impostazioni → TikTok → Scollega TikTok**. Lo username resta salvato.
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
- Scorciatoie `Ctrl+Alt+E`, `Ctrl+Alt+H` e `Ctrl+Alt+S`: verificate con invio tasti reale.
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

Dettagli completi in `docs/ONDATA-1-MODIFICHE.md`, `docs/FASE-7-EMOTE.md`, `docs/FASE-6-TIKTOK.md`, `docs/FASE-5-YOUTUBE.md`, `docs/FASE-4-TWITCH.md` e `docs/FASE-3-INTERATTIVO.md`.

**Prova nell’app installata:** Twitch, YouTube e TikTok completate e approvate. Ondata 1 in attesa di prova.

## Limiti attuali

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
- L'esclusione dalla cattura può non funzionare con alcuni giochi o programmi di registrazione.
- L'overlay non è garantito sopra giochi in fullscreen esclusivo o con anti-cheat.
- L'installer non è firmato, quindi SmartScreen mostrerà un avviso.

## Documenti

- `docs/FASE-1-PIANO.md` — piano completo, verifiche, rischi e limiti.
- `docs/FASE-2-BASE.md` — base dell'app e overlay demo.
- `docs/FASE-3-INTERATTIVO.md` — overlay interattivo e personalizzazione.
- `docs/FASE-4-TWITCH.md` — Twitch: chat anonima con il nome del canale, emote e riconnessione.
- `docs/FASE-5-YOUTUBE.md` — YouTube: chat pubblica con il solo nome del canale, emoji e badge.
- `docs/FASE-6-TIKTOK.md` — TikTok: chat pubblica con il solo username, badge e riconnessione.
- `docs/FASE-7-EMOTE.md` — chat unificata ed emote di 7TV, BetterTTV e FrankerFaceZ.
- `docs/ONDATA-1-MODIFICHE.md` — overlay trasparente/finestra nera, testo 56 px, icone della chat condivisa Twitch.
- `AGENTS.md` — decisioni tecniche e stato del progetto.

## Prossimo passo

**Prova dell’Ondata 1 nell’app installata** e approvazione. Poi Ondata 2 e Ondata 3 di `MODIFICHE.md`, quindi il collaudo finale, il README definitivo e il tag v1.0.0.
