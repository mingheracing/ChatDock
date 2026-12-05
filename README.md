# Chat Unificata

App per Windows 11 che unisce in una sola finestra sovrapposta le chat live di **Twitch**, **YouTube** e **TikTok**.

## Stato

**Fase 6 completata.** L’overlay è trasparente, sempre sopra le altre finestre, spostabile, ridimensionabile, personalizzabile e lascia passare i clic quando non è in modalità modifica. Twitch, YouTube e TikTok si collegano con il **solo nome del canale o username**, senza login.

La prova finale nell’app installata è il prossimo passo prima dell’approvazione.

## Cosa c'è in questa versione

- Overlay **trasparente** senza cornice, sempre sopra le altre applicazioni.
- **Grafica essenziale**: solo i messaggi, senza effetti, bagliori o decorazioni.
- **Loghi reali** di Twitch, YouTube e TikTok accanto al nome dell'autore.
- **Click-through**: in modalità normale i clic passano al gioco o al programma sotto.
- **Modalità modifica** con `Ctrl+Alt+E`: bordo viola, toolbar e maniglie per spostare e ridimensionare.
- **Scorciatoie globali**:
  - `Ctrl+Alt+E` — modalità modifica;
  - `Ctrl+Alt+H` — mostra/nascondi overlay;
  - `Ctrl+Alt+S` — impostazioni.
- **Aspetto personalizzabile**: opacità dello sfondo, dimensione del testo e durata dei messaggi.
- **Esclusione dalla cattura schermo** attivabile nelle impostazioni.
- **Icona nella tray**: clic per mostrare/nascondere; menu con modifica, cattura, demo, impostazioni ed esci.
- **Messaggi demo** di Twitch, YouTube e TikTok con badge, colori e orario.
- **Twitch reale**:
  - basta il **nome del canale**: nessun login, nessun token, nessun Client ID;
  - chat pubblica letta in modo **anonimo e in sola lettura**;
  - cancellazioni di messaggi e utenti;
  - badge, colore dell’autore ed **emote native di Twitch**;
  - stato **Live/Offline** del canale;
  - **riconnessione automatica** con attese crescenti.
- **YouTube reale**:
  - basta il **nome del canale** (`@nomecanale`, nome semplice o indirizzo completo);
  - nessun login Google e nessuna chiave API personale;
  - chat pubblica della diretta letta in modo **anonimo e in sola lettura**;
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

L’ultima versione installabile è la **0.5.0**, con Twitch, YouTube e TikTok collegabili tramite il nome del canale o username.

1. Aprire la cartella `release`.
2. Fare doppio clic su `StreamChat-Overlay-0.5.0-Setup.exe`.
3. Se Windows mostra l'avviso SmartScreen: cliccare **Ulteriori informazioni** e poi **Esegui comunque** (l'installer non è firmato).
4. Scegliere la cartella di installazione e completare.
5. Al termine l'overlay appare in alto a destra e l'icona compare nella tray.

L'installazione è solo per l'utente corrente e non richiede la password di amministratore.

## Uso quotidiano

- **Clic attraverso l'overlay:** è il comportamento normale; non serve fare nulla.
- **Modificare l'overlay:** `Ctrl+Alt+E`, oppure tray → **Modalità modifica**.
- **Spostare:** in modalità modifica, trascinare l'intestazione "Chat Unificata".
- **Ridimensionare:** in modalità modifica, trascinare un bordo o un angolo.
- **Uscire dalla modifica:** `Ctrl+Alt+E` oppure il pulsante con la spunta.
- **Nascondere/riaprire:** `Ctrl+Alt+H` oppure clic sull'icona della tray.
- **Impostazioni:** `Ctrl+Alt+S`, ingranaggio nell'overlay in modalità modifica, oppure tray → **Impostazioni…**.
- **Collegare Twitch:**
  1. aprire **Impostazioni → Twitch**;
  2. scrivere il **nome del canale** (per esempio `iltuocanale`) o incollare l’indirizzo completo;
  3. premere **Connetti**: la chat pubblica compare nell’overlay, anche se il canale non è tuo.
- **Scollegare Twitch:** **Impostazioni → Twitch → Scollega Twitch**. Il canale resta salvato per la prossima volta.
- **Collegare YouTube:**
  1. aprire **Impostazioni → YouTube**;
  2. scrivere `@iltuocanale`, il nome semplice oppure incollare l’indirizzo completo;
  3. premere **Connetti**: se il canale è in diretta, la chat pubblica compare nell’overlay;
  4. se il canale è offline, l’app attende e si collega quando parte la diretta.
- **Scollegare YouTube:** **Impostazioni → YouTube → Scollega YouTube**. Il canale resta salvato.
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
- Click-through reale, modalità modifica, maniglie e ridimensionamento: verificati.
- Scorciatoie `Ctrl+Alt+E`, `Ctrl+Alt+H` e `Ctrl+Alt+S`: verificate con invio tasti reale.
- Aspetto e scadenza messaggi: verificati.
- Esclusione cattura: stato dell'API verificato.
- Installazione e disinstallazione NSIS: riuscite.
- Avvio con Windows: attivazione e disattivazione verificate sull'app installata.
- Twitch — controllo TypeScript, compilazione e test automatico: superati.
- Twitch — connessione IRC anonima reale al canale `pgl`: 25 messaggi ricevuti in 20 secondi.
- Twitch — conversione di messaggi reali: autore, colore, orario, badge e testo corretti.
- Twitch — conversione di un messaggio di esempio con emote: due emote riconosciute.
- Twitch — controllo canale inesistente: errore chiaro mostrato nell’app.
- Twitch — stato Live/Offline tramite endpoint pubblico: verificato.
- Twitch — URL emote ufficiale: `200 image/png`.
- YouTube — scheda, stato iniziale e nome canale non valido: verificati nel test automatico.
- YouTube — diretta reale `@SkyNews`: 17 messaggi ricevuti e convertiti.
- YouTube — diretta reale `@LofiGirl`: 59 messaggi ricevuti; emoji Unicode riconosciute.
- YouTube — badge e cancellazioni: conversione verificata con messaggi di esempio.
- YouTube — canale offline `@MrBeast`: attesa della diretta.
- YouTube — canale inesistente: errore chiaro.
- YouTube — app completa: messaggi comparsi nell’overlay, stato **Live**, scheda impostazioni con **LofiGirl · Live**.
- YouTube — scollegamento: stato restituito a `disconnected`.
- TikTok — scheda, stato iniziale e username non valido: verificati nel test automatico.
- TikTok — normalizzazione di username e indirizzi: verificata con otto casi.
- TikTok — conversione di messaggi reali: autore, testo, badge, cancellazioni e orario corretti.
- TikTok — diretta reale `tv_asahi_news`: connessione riuscita senza chiave personale, messaggi ricevuti e mostrati nell’overlay, stato **Live**.
- TikTok — scollegamento: stato restituito a `disconnected`.

Dettagli completi in `docs/FASE-6-TIKTOK.md`, `docs/FASE-5-YOUTUBE.md`, `docs/FASE-4-TWITCH.md` e `docs/FASE-3-INTERATTIVO.md`.

**Prova nell’app installata:** Twitch e YouTube completate e approvate; TikTok da provare con il canale dell’utente.

## Limiti attuali

- Twitch: un solo canale alla volta e chat in **sola lettura** (non si possono inviare messaggi).
- Twitch: solo emote native; 7TV/BTTV/FFZ arriveranno con la chat unificata.
- Twitch: lo stato Live/Offline dipende da un endpoint pubblico di Twitch e può richiedere fino a un minuto.
- YouTube: la chat viene letta dalla pagina web pubblica con un sistema **non ufficiale**; YouTube può cambiarlo o limitarlo.
- YouTube: la chat esiste solo durante una diretta; alcune dirette possono richiedere un account (età, iscritti, restrizioni geografiche).
- YouTube: un solo canale alla volta e solo emoji Unicode.
- TikTok: la chat viene letta con la libreria `tiktok-live-connector` e un servizio esterno di firma (**Euler Stream**); TikTok non offre un modo ufficiale e il sistema può cambiare o smettere di funzionare.
- TikTok: la chat esiste solo durante una diretta; un solo canale alla volta e solo testo (niente emote personalizzate).
- TikTok: l’uso intenso può richiedere una chiave gratuita di Euler Stream; nell’uso normale non serve.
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
- `AGENTS.md` — decisioni tecniche e stato del progetto.

## Prossimo passo

**Prova della Fase 6 (TikTok) nell’app installata** e approvazione. Poi Fase 7: chat unificata ed emote.
