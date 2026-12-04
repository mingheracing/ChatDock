# Fase 3 — Overlay interattivo e personalizzabile

Data: 4 dicembre 2026

## Obiettivo della fase

Rendere l'overlay utilizzabile durante una live: lasciar passare i clic alle applicazioni sotto, permettere di spostarlo e ridimensionarlo, aggiungere scorciatoie globali, esclusione dalla cattura schermo e personalizzazione dell'aspetto.

## Cosa è stato realizzato

### Modalità normale e modalità modifica

- **Modalità normale (predefinita):** l'overlay è **click-through**, cioè i clic passano alle applicazioni sotto (gioco, browser, OBS). I messaggi continuano ad aggiornarsi.
- **Modalità modifica:** attivabile con `Ctrl+Alt+E`, dalla tray o dalle impostazioni. L'overlay diventa interattivo, mostra un bordo viola, la toolbar di modifica e otto maniglie.
- In modalità modifica si può:
  - trascinare l'overlay afferrando l'intestazione;
  - ridimensionarlo trascinando bordi e angoli;
  - usare i pulsanti dell'overlay;
  - scorrere i messaggi;
  - cambiare rapidamente la dimensione del testo con `−` e `+`.

### Scorciatoie globali

| Scorciatoia | Azione |
| --- | --- |
| `Ctrl+Alt+E` | Attiva/disattiva la modalità modifica |
| `Ctrl+Alt+H` | Mostra/nascondi l'overlay |
| `Ctrl+Alt+S` | Apre le impostazioni |

Le scorciatoie funzionano anche quando l'overlay è nascosto o un'altra applicazione è in primo piano. Se una scorciatoia è già occupata da un altro programma, l'app lo segnala nelle impostazioni.

### Aspetto

- **Opacità dello sfondo:** da 0% a 100%, predefinita 45%.
- **Dimensione del testo:** da 12 a 24 px, predefinita 16 px.
- **Durata dei messaggi:** da 10 a 300 secondi, predefinita 60 secondi; i messaggi più vecchi scompaiono automaticamente.
- Pulsante per ripristinare l'aspetto predefinito.
- Le modifiche si applicano subito, senza riavviare.

### Esclusione dalla cattura schermo

- Interruttore **Nascondi dalla cattura schermo**.
- Usa `setContentProtection` di Electron, che su Windows 10 2004 e successivi richiede `WDA_EXCLUDEFROMCAPTURE`.
- Può non funzionare con alcuni giochi, registrazioni o modalità di cattura; va verificato con il proprio programma di registrazione.

### Persistenza

- Posizione e dimensione dell'overlay.
- Aspetto e durata dei messaggi.
- Esclusione dalla cattura.
- Modalità demo e avvio con Windows.
- La modalità modifica non viene salvata: l'app riparte sempre in modalità normale, per non bloccare i clic senza volerlo.

## Struttura dei file modificati

```text
src/main/shortcuts.ts        registrazione delle scorciatoie globali
src/main/windows.ts          click-through, modalità modifica, ridimensionamento, cattura
src/main/config.ts           nuove impostazioni persistenti
src/main/ipc.ts              canali per aspetto, modalità modifica, limiti, scorciatoie
src/main/smoke.ts            test automatico esteso
src/renderer/src/OverlayApp.tsx
src/renderer/src/SettingsApp.tsx
src/renderer/src/styles.css
src/shared/types.ts
src/shared/constants.ts
```

## Test eseguiti realmente

1. **Controllo TypeScript e compilazione:** superati.
2. **Avvio in sviluppo** (`npm.cmd run dev`): riuscito.
3. **Test automatico in sviluppo** (`npm.cmd run smoke`): `ok: true`.
4. **Test automatico dell'app pacchettizzata:** `ok: true`.
5. **Test automatico dell'app installata:** `ok: true`.

Verifiche contenute nel test automatico:

- Overlay con messaggi demo delle tre piattaforme.
- Click-through reale verificato leggendo lo stile esteso della finestra Windows (`WS_EX_TRANSPARENT`).
- Click-through disattivato in modalità modifica e riattivato all'uscita.
- Otto maniglie di ridimensionamento presenti in modalità modifica.
- Ridimensionamento reale tramite trascinamento simulato della maniglia in basso a destra: da 420×600 a 470×650.
- Ridimensionamento tramite IPC e ripristino a 420×600.
- Scorciatoia globale `Ctrl+Alt+E`: attivazione e disattivazione della modifica con invio tasti reale a Windows.
- Scorciatoia globale `Ctrl+Alt+H`: nascondi e mostra.
- Scorciatoia globale `Ctrl+Alt+S`: apertura impostazioni.
- Esclusione cattura: `isContentProtected()` vero quando attiva e falso quando disattiva.
- Aspetto: testo a 20 px e sfondo al 70% applicati nella pagina.
- Scadenza messaggi: con durata 10 secondi i messaggi più vecchi vengono rimossi.
- Avvio con Windows: attivazione e disattivazione verificate sull'app installata.
- Installazione e disinstallazione NSIS: riuscite, cartella rimossa.

## Revisione grafica (versione 0.2.1)

Su richiesta dell'utente l'aspetto è stato reso essenziale:

- rimossi bagliori (glow), ombre, gradienti, sfocatura dello sfondo e animazioni;
- rimossi avatar, barra colorata laterale, striscia delle piattaforme, piè di pagina e pallini decorativi;
- restano solo: titolo discreto, stato Demo/Offline, nome autore, badge, orario e testo del messaggio;
- al posto delle sigle "TW/YT/TT" ci sono i **loghi reali** di Twitch, YouTube e TikTok (SVG) accanto al nome;
- sfondo nero puro con opacità regolabile (predefinita 45%);
- anche le impostazioni sono state appiattite: niente gradienti né ombre.

Verifiche della revisione: typecheck, build, test automatico in sviluppo, pacchettizzato e installato tutti `ok: true`; il test controlla ora anche la presenza dei tre loghi.

## Dati dell'installer

- File: `release/StreamChat-Overlay-0.2.1-Setup.exe`
- Dimensione: 122.397.644 byte (circa 116,7 MB)
- SHA-256: `6F2B2F64D7CD20FF53504A0714400B6E8DADFA06B4726FFE225D460EC5BDD5F9`
- Firma: **non firmata** (atteso, budget zero). SmartScreen mostrerà un avviso.

## Limiti di questa fase

- Nessun collegamento reale a Twitch, YouTube o TikTok: solo messaggi demo.
- L'esclusione dalla cattura dipende dal programma di registrazione e dalla modalità usata.
- L'overlay non è garantito sopra giochi in fullscreen esclusivo o con anti-cheat.
- L'installer non è firmato.

## Come provare a mano

1. Installare `release/StreamChat-Overlay-0.2.1-Setup.exe` (SmartScreen → **Ulteriori informazioni** → **Esegui comunque**).
2. L'overlay appare in alto a destra con i messaggi demo.
3. Provare a cliccare su un'altra finestra attraverso l'overlay: i clic devono passare.
4. Premere `Ctrl+Alt+E`: l'overlay mostra bordo viola, toolbar e maniglie.
5. Trascinare l'intestazione per spostarlo.
6. Trascinare un bordo o un angolo per ridimensionarlo.
7. Premere `Ctrl+Alt+E` di nuovo: i clic tornano a passare.
8. Premere `Ctrl+Alt+H`: l'overlay scompare; premere di nuovo: riappare.
9. Premere `Ctrl+Alt+S`: si aprono le impostazioni.
10. In **Aspetto**, muovere i tre cursori e osservare l'overlay cambiare subito.
11. Attivare **Nascondi dalla cattura schermo** e verificare con il proprio programma di registrazione.
12. Chiudere le impostazioni con la X: l'app resta nella tray.
13. Tasto destro sull'icona della tray → **Esci**.
