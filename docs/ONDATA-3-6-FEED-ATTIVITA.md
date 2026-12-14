# Ondata 3.6 — Feed attività anche per YouTube e TikTok

Versione **0.13.0**.

## Cosa cambia

Prima il feed attività mostrava solo gli eventi di **Twitch**: abbonamenti, rinnovi, abbonamenti
regalati, raid e bit. Ora arrivano anche:

- **YouTube:** Super Chat, Super Sticker, nuovi membri e abbonamenti regalati.
- **TikTok:** regali e abbonamenti Super Fan.

La finestra è sempre la stessa, con `Ctrl+Alt+A`, la voce nella tray e le stesse modalità
trasparente/finestra nera.

## Come si usa

1. Aprire **Impostazioni → Feed attività** e attivare l’interruttore generale.
2. Gli interruttori dei tipi di evento sono ora divisi in tre gruppi: **Twitch**, **YouTube**,
   **TikTok**. Ogni tipo si accende o si spegne da solo.
3. Con la demo attiva compaiono subito tre eventi finti, uno per piattaforma, poi gli altri a
   rotazione.

## Cosa arriva da ogni piattaforma

| Piattaforma | Evento | Come appare |
| --- | --- | --- |
| Twitch | `sub` | “MarioPlays si è abbonato” |
| Twitch | `resub` | “GiuliaLive ha rinnovato l’abbonamento (12 mesi)” |
| Twitch | `subgift` | “LucaTTV ha regalato 5 abbonamenti alla community” |
| Twitch | `raid` | “Raid da AnnaCrea con 120 spettatori” |
| Twitch | `bits` | “SofiaVlog ha inviato 500 bit” |
| YouTube | `superchat` | “AnnaCrea ha inviato 5,00 € con una Super Chat” |
| YouTube | `member` | “MarcoTube è diventato membro” / “Membro da 12 mesi” |
| YouTube | `membergift` | “SofiaVlog ha regalato 3 abbonamenti alla community” |
| TikTok | `gift` | “DarioDance ha inviato 5 Rose” |
| TikTok | `subTiktok` | “ElenaClip si è abbonato (3 mesi)” |

I regali a “striscia” di TikTok arrivano più volte mentre l’utente li invia: l’app mostra un solo
evento, quando il conteggio è completo.

## Dove sono le modifiche nel codice

- `src/shared/types.ts`: `ActivityKind` esteso con `superchat`, `member`, `membergift`, `gift`,
  `subTiktok`.
- `src/shared/constants.ts`: `ACTIVITY_KIND_META` (etichette) e `ACTIVITY_KIND_GROUPS` (gruppi
  Twitch, YouTube, TikTok).
- `src/main/config.ts`: `ACTIVITY_KIND_VALUES` e i valori predefiniti con i dieci tipi accesi; le
  configurazioni esistenti ricevono i nuovi tipi senza perdere le scelte già fatte.
- `src/main/youtube/mapper.ts`: nuova `mapYouTubeActivity` per Super Chat
  (`liveChatPaidMessageRenderer`), Super Sticker (`liveChatPaidStickerRenderer`), membri
  (`liveChatMembershipItemRenderer`) e abbonamenti regalati
  (`liveChatSponsorshipsGiftPurchaseAnnouncementRenderer`).
- `src/main/youtube/reader.ts`: `onActivity` inoltra gli eventi al servizio; la prima pagina scarta
  gli eventi più vecchi di 2 minuti come per i messaggi.
- `src/main/youtube/service.ts`: `YouTubeServiceHandlers.onActivity`.
- `src/main/tiktok/activity.ts` (nuovo): `mapTikTokGift` e `mapTikTokSubscribe`.
- `src/main/tiktok/service.ts`: ascolta `WebcastEvent.GIFT` e `WebcastEvent.SUB_NOTIFY` con gli
  stessi controlli di generazione e stato della chat.
- `src/main/index.ts`: `onActivity: handleActivity` per YouTube e TikTok.
- `src/main/demo.ts`: primi tre eventi demo, uno per piattaforma; `activityIndex` riparte da zero.
- `src/renderer/src/ActivityApp.tsx`: icona per ogni tipo (nuove `CoinIcon` e `UserPlusIcon`),
  colore e logo della piattaforma dell’evento, pillola **Tutte le piattaforme**.
- `src/renderer/src/SettingsApp.tsx`: interruttori raggruppati per piattaforma.
- `src/renderer/src/styles.css`: nuove classi `.activity-superchat`, `.activity-member`,
  `.activity-membergift`, `.activity-gift`, `.activity-subTiktok`, `.setting-group*` e colore del
  logo via `--platform-color`.

## Test

- `npm.cmd run typecheck` pulito.
- `npm.cmd run smoke` → `ok: true` con i nuovi controlli:
  - `activityPlatformsOk`: Super Chat con importo, membro da 12 mesi, regalo di 3 abbonamenti,
    regalo TikTok con nome, passo intermedio di una combo scartato, combo finale con 5 regali,
    abbonamento TikTok da 3 mesi.
  - `activityParserOk` invariato per Twitch.
  - testi attesi delle impostazioni con **Super Chat** e **Membro**.
- Prova visiva in demo su cartella dati temporanea:
  - `%TEMP%\opencode\activity-platforms.png`: tre eventi con i loghi Twitch, YouTube e TikTok.
  - `%TEMP%\opencode\activity-settings.png`: gruppi **TWITCH**, **YOUTUBE**, **TIKTOK**.

## Limiti

- Gli eventi compaiono solo durante una diretta e restano solo in memoria.
- YouTube espone questi eventi tramite la pagina pubblica, non da un’API ufficiale: se YouTube cambia
  il formato della chat gli eventi possono smettere di arrivare.
- TikTok espone i regali con la libreria non ufficiale `tiktok-live-connector`; può rompersi se TikTok
  cambia il sistema.
- I **follow** non arrivano con la connessione anonima di Twitch.
