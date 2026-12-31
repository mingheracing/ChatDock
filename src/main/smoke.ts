import { app, clipboard, nativeImage } from 'electron'
import type { BrowserWindow } from 'electron'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { APP_FULL_NAME, APP_NAME, IPC } from '../shared/constants'
import { resourcePath } from './paths'
import type { ShortcutManager } from './shortcuts'
import { mapIrcActivity } from './twitch/activity'
import { applyThirdPartyEmotes, mapIrcMessage } from './twitch/mapper'
import { fetchTwitchEmotes } from './twitch/emotes'
import { mapYouTubeActivity } from './youtube/mapper'
import { mapTikTokGift, mapTikTokSubscribe } from './tiktok/activity'
import { normalizeYouTubeSources } from '../shared/youtube-channel'
import type { ConfigStore } from './config'
import type { WindowManager } from './windows'

const delay = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

// Il design Lamborghini mostra titoli, etichette e pulsanti in maiuscolo via CSS:
// innerText restituisce il testo trasformato, quindi i confronti ignorano le maiuscole.
const containsText = (text: string, needle: string): boolean =>
  text.toLocaleLowerCase('it').includes(needle.toLocaleLowerCase('it'))

function waitForLoad(win: BrowserWindow, timeoutMs = 12000): Promise<void> {
  if (!win.webContents.isLoading()) {
    return Promise.resolve()
  }

  return new Promise((resolve, reject) => {
    let timer: ReturnType<typeof setTimeout> | undefined

    function cleanup(): void {
      if (timer) {
        clearTimeout(timer)
        timer = undefined
      }
      win.webContents.removeListener('did-finish-load', onFinish)
      win.webContents.removeListener('did-fail-load', onFail)
    }

    function onFinish(): void {
      cleanup()
      resolve()
    }

    function onFail(_event: Electron.Event, code: number, description: string): void {
      cleanup()
      reject(new Error(`Caricamento fallito (${code}): ${description}`))
    }

    win.webContents.once('did-finish-load', onFinish)
    win.webContents.once('did-fail-load', onFail)
    timer = setTimeout(() => {
      cleanup()
      reject(new Error('Timeout durante il caricamento della finestra.'))
    }, timeoutMs)
  })
}

function pressGlobalShortcut(keyCode: number, shift = false): boolean {
  try {
    const script = `
Add-Type @"
using System;
using System.Runtime.InteropServices;
public static class StreamChatKeyProbe {
  [DllImport("user32.dll")]
  public static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, UIntPtr dwExtraInfo);
}
"@
[StreamChatKeyProbe]::keybd_event(0x11, 0, 0, [UIntPtr]::Zero)
[StreamChatKeyProbe]::keybd_event(0x12, 0, 0, [UIntPtr]::Zero)
${shift ? '[StreamChatKeyProbe]::keybd_event(0x10, 0, 0, [UIntPtr]::Zero)' : ''}
[StreamChatKeyProbe]::keybd_event(${keyCode}, 0, 0, [UIntPtr]::Zero)
Start-Sleep -Milliseconds 90
[StreamChatKeyProbe]::keybd_event(${keyCode}, 0, 2, [UIntPtr]::Zero)
${shift ? '[StreamChatKeyProbe]::keybd_event(0x10, 0, 2, [UIntPtr]::Zero)' : ''}
[StreamChatKeyProbe]::keybd_event(0x12, 0, 2, [UIntPtr]::Zero)
[StreamChatKeyProbe]::keybd_event(0x11, 0, 2, [UIntPtr]::Zero)
`
    execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], {
      encoding: 'utf8',
      timeout: 15000
    })
    return true
  } catch (error) {
    console.error('Impossibile simulare la scorciatoia globale.', error)
    return false
  }
}

/**
 * Legge lo stile esteso della finestra Windows e verifica il flag
 * WS_EX_TRANSPARENT, che Electron imposta con setIgnoreMouseEvents(true).
 */
function isClickThrough(win: BrowserWindow): boolean | null {
  try {
    const handle = win.getNativeWindowHandle().readBigUInt64LE(0).toString()
    const script = `
Add-Type @"
using System;
using System.Runtime.InteropServices;
public static class StreamChatWindowProbe {
  [DllImport("user32.dll", EntryPoint="GetWindowLongPtrW", SetLastError=true)]
  public static extern IntPtr GetWindowLongPtr(IntPtr hWnd, int nIndex);
}
"@
$style = [StreamChatWindowProbe]::GetWindowLongPtr([IntPtr]${handle}, -20).ToInt64()
if (($style -band 0x20) -ne 0) { 'true' } else { 'false' }
`
    const output = execFileSync(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-Command', script],
      { encoding: 'utf8', timeout: 15000 }
    ).trim()
    return output === 'true'
  } catch (error) {
    console.error('Impossibile verificare il click-through.', error)
    return null
  }
}

/**
 * Legge lo stile base della finestra Windows (GWL_STYLE) per verificare il
 * frame nativo: didascalia, bordo ridimensionabile, riduci a icona, ingrandisci
 * e menu di sistema.
 */
function nativeWindowStyle(win: BrowserWindow): number | null {
  try {
    const handle = win.getNativeWindowHandle().readBigUInt64LE(0).toString()
    const script = `
Add-Type @"
using System;
using System.Runtime.InteropServices;
public static class ChatDockStyleProbe {
  [DllImport("user32.dll", EntryPoint="GetWindowLongPtrW", SetLastError=true)]
  public static extern IntPtr GetWindowLongPtr(IntPtr hWnd, int nIndex);
}
"@
$style = [ChatDockStyleProbe]::GetWindowLongPtr([IntPtr]${handle}, -16).ToInt64()
$style
`
    const output = execFileSync(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-Command', script],
      { encoding: 'utf8', timeout: 15000 }
    ).trim()
    const value = Number(output)
    return Number.isFinite(value) ? value : null
  } catch (error) {
    console.error('Impossibile leggere lo stile della finestra.', error)
    return null
  }
}

function hasNativeFrame(style: number | null): boolean {
  if (style === null) {
    return false
  }
  const WS_CAPTION = 0x00c00000
  const WS_THICKFRAME = 0x00040000
  const WS_MINIMIZEBOX = 0x00020000
  const WS_MAXIMIZEBOX = 0x00010000
  const WS_SYSMENU = 0x00080000
  return (
    (style & WS_CAPTION) === WS_CAPTION &&
    (style & WS_THICKFRAME) !== 0 &&
    (style & WS_MINIMIZEBOX) !== 0 &&
    (style & WS_MAXIMIZEBOX) !== 0 &&
    (style & WS_SYSMENU) !== 0
  )
}

/** Legge il canale alfa di un pixel dello screenshot (0 = trasparente, 255 = pieno). */
function pixelAlpha(image: Electron.NativeImage, x: number, y: number): number {
  const size = image.getSize()
  const bitmap = image.toBitmap()
  const offset = (y * size.width + x) * 4
  return bitmap[offset + 3] ?? -1
}

export async function runSmokeTest(
  windows: WindowManager,
  shortcuts: ShortcutManager,
  config: ConfigStore
): Promise<void> {
  if (process.env.SMOKE_TEST !== '1') {
    return
  }

  const resultPath = join(app.getPath('temp'), 'streamchat-smoke.json')
  const imagePath = join(app.getPath('temp'), 'streamchat-smoke.png')
  const editImagePath = join(app.getPath('temp'), 'streamchat-smoke-edit.png')
  const transparentImagePath = join(app.getPath('temp'), 'streamchat-smoke-transparent.png')
  const largeImagePath = join(app.getPath('temp'), 'streamchat-smoke-large.png')
  const settingsImagePath = join(app.getPath('temp'), 'streamchat-smoke-settings.png')
  const splitSettingsImagePath = join(app.getPath('temp'), 'streamchat-smoke-settings-split.png')
  const activityImagePath = join(app.getPath('temp'), 'streamchat-smoke-activity.png')
  const popupImagePath = join(app.getPath('temp'), 'streamchat-smoke-popup.png')

  try {
    const overlay = windows.getOverlayWindow()
    if (!overlay) {
      throw new Error('Finestra overlay non creata.')
    }

    await waitForLoad(overlay)
    await delay(2200)

    const overlayText = (await overlay.webContents.executeJavaScript(
      'document.body.innerText'
    )) as string
    const apiType = (await overlay.webContents.executeJavaScript(
      'typeof window.api'
    )) as string
    const updateState = (await overlay.webContents.executeJavaScript(
      'window.api.getUpdateState()'
    )) as { phase: string; canCheck: boolean; currentVersion: string; message: string | null }
    const updateCheckState = (await overlay.webContents.executeJavaScript(
      'window.api.checkForUpdates()'
    )) as { phase: string; canCheck: boolean }
    // In sviluppo l'aggiornamento è disattivato: nessuna richiesta di rete.
    const updateOk =
      updateState.phase === 'disabled' &&
      updateState.canCheck === false &&
      typeof updateState.currentVersion === 'string' &&
      updateCheckState.phase === 'disabled'
    const platformLogos = (await overlay.webContents.executeJavaScript(
      'Array.from(document.querySelectorAll(".platform-logo")).map((node) => node.getAttribute("data-platform"))'
    )) as string[]
    const demoSharedIcons = (await overlay.webContents.executeJavaScript(
      'document.querySelectorAll(".source-channel-icon").length'
    )) as number
    // Controllo deterministico della conversione delle emote di terze parti.
    const emoteParts = applyThirdPartyEmotes(
      [{ type: 'text', text: 'ciao EZ finale' }],
      new Map([['EZ', 'https://cdn.betterttv.net/emote/5590b223b344e2c42a9e28e3/2x.png']])
    )
    const emoteMapping = {
      ok:
        emoteParts.some((part) => part.type === 'emote' && part.name === 'EZ') &&
        emoteParts.some((part) => part.type === 'text' && part.text.includes('ciao')),
      parts: emoteParts
    }
    // Controllo deterministico dei canali e dei link YouTube multipli.
    const youtubeSourcesTest = normalizeYouTubeSources(
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ\nhttps://youtu.be/abcdefghijk\n@canale'
    )
    const youtubeSourcesOk =
      youtubeSourcesTest.length === 3 &&
      youtubeSourcesTest[0] === 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' &&
      youtubeSourcesTest[1] === 'https://www.youtube.com/watch?v=abcdefghijk' &&
      youtubeSourcesTest[2] === '@canale'
    // Controllo deterministico della chat condivisa Twitch: il tag ufficiale
    // `source-room-id` indica il canale da cui arriva il messaggio.
    const sharedChatMapping = {
      shared: mapIrcMessage(
        {
          tags: {
            'display-name': 'Tizio',
            id: 'shared-msg-1',
            'user-id': '42',
            'room-id': '111',
            'source-room-id': '222',
            'source-badges': 'moderator/1',
            color: '#ff0000',
            'tmi-sent-ts': String(Date.now())
          },
          prefix: 'tizio!tizio@tizio.tmi.twitch.tv',
          command: 'PRIVMSG',
          params: ['#canale', 'ciao dalla chat condivisa']
        },
        'canale'
      ),
      normal: mapIrcMessage(
        {
          tags: {
            'display-name': 'Tizio',
            id: 'normal-msg-1',
            'user-id': '42',
            'room-id': '111',
            color: '#ff0000',
            'tmi-sent-ts': String(Date.now())
          },
          prefix: 'tizio!tizio@tizio.tmi.twitch.tv',
          command: 'PRIVMSG',
          params: ['#canale', 'ciao senza chat condivisa']
        },
        'canale'
      )
    }
    const sharedChatOk =
      sharedChatMapping.shared?.sourceChannel?.id === '222' &&
      sharedChatMapping.normal?.sourceChannel === undefined
    // Controllo deterministico degli eventi dell'activity feed: righe IRC
    // di esempio con gli stessi tag che Twitch invia nella realtà.
    const activityNotice = (
      tags: Record<string, string>,
      command = 'USERNOTICE'
    ): ReturnType<typeof mapIrcActivity> =>
      mapIrcActivity({ tags, prefix: null, command, params: ['#canale', ''] })
    const activitySub = activityNotice({
      'msg-id': 'sub',
      'display-name': 'MarioPlays',
      id: 'activity-sub-1',
      'tmi-sent-ts': '1700000000000'
    })
    const activityResub = activityNotice({
      'msg-id': 'resub',
      'display-name': 'GiuliaLive',
      id: 'activity-resub-1',
      'msg-param-cumulative-months': '12',
      'tmi-sent-ts': '1700000000000'
    })
    const activityGift = activityNotice({
      'msg-id': 'submysterygift',
      'display-name': 'LucaTTV',
      id: 'activity-gift-1',
      'msg-param-mass-gift-count': '5',
      'tmi-sent-ts': '1700000000000'
    })
    const activityRaid = activityNotice({
      'msg-id': 'raid',
      'display-name': 'AnnaCrea',
      id: 'activity-raid-1',
      'msg-param-viewerCount': '120',
      'tmi-sent-ts': '1700000000000'
    })
    const activityBits = activityNotice(
      {
        'display-name': 'SofiaVlog',
        id: 'activity-bits-1',
        bits: '500',
        'tmi-sent-ts': '1700000000000'
      },
      'PRIVMSG'
    )
    const activityFollow = activityNotice({
      'msg-id': 'follow',
      'display-name': 'Nico',
      id: 'activity-follow-1'
    })
    const activityPlane = activityNotice(
      { 'display-name': 'Nico', id: 'activity-plain-1' },
      'PRIVMSG'
    )
    const activityParserOk =
      activitySub?.kind === 'sub' &&
      activitySub.text.includes('MarioPlays') &&
      activityResub?.kind === 'resub' &&
      activityResub.months === 12 &&
      activityGift?.kind === 'subgift' &&
      activityGift.amount === 5 &&
      activityRaid?.kind === 'raid' &&
      activityRaid.viewers === 120 &&
      activityBits?.kind === 'bits' &&
      activityBits.amount === 500 &&
      activityFollow === null &&
      activityPlane === null

    // Activity feed di YouTube e TikTok: azioni di esempio con la stessa
    // forma dei dati reali inviati dalle due piattaforme.
    const sampleUsec = String(Date.now() * 1000)
    const youtubeSuperChat = mapYouTubeActivity({
      addChatItemAction: {
        item: {
          liveChatPaidMessageRenderer: {
            id: 'yt-paid-1',
            timestampUsec: sampleUsec,
            authorName: 'AnnaCrea',
            purchaseAmountText: { simpleText: '5,00 €' },
            message: { runs: [{ text: 'Ciao' }] }
          }
        }
      }
    })
    const youtubeMember = mapYouTubeActivity({
      addChatItemAction: {
        item: {
          liveChatMembershipItemRenderer: {
            id: 'yt-member-1',
            timestampUsec: sampleUsec,
            authorName: 'MarcoTube',
            headerSubtext: { simpleText: 'Membro da 12 mesi' }
          }
        }
      }
    })
    const youtubeMemberGift = mapYouTubeActivity({
      addChatItemAction: {
        item: {
          liveChatSponsorshipsGiftPurchaseAnnouncementRenderer: {
            id: 'yt-gift-1',
            timestampUsec: sampleUsec,
            header: {
              liveChatSponsorshipsHeaderRenderer: {
                authorName: 'SofiaVlog',
                primaryText: { simpleText: 'Ha regalato 3 abbonamenti' }
              }
            }
          }
        }
      }
    })
    const sampleTikTokTime = String(Math.floor(Date.now() / 1000))
    const tiktokGift = mapTikTokGift({
      common: { msgId: 'tt-gift-1', createTime: sampleTikTokTime },
      user: { id: '1', displayId: 'dario', nickname: 'DarioDance' },
      gift: { name: 'Rosa', diamondCount: 1, type: 0 },
      repeatCount: 1,
      repeatEnd: 0
    })
    const tiktokCombo = mapTikTokGift({
      common: { msgId: 'tt-gift-2', createTime: sampleTikTokTime },
      user: { id: '1', displayId: 'dario', nickname: 'DarioDance' },
      gift: { name: 'Rosa', diamondCount: 1, type: 1 },
      repeatCount: 2,
      repeatEnd: 0
    })
    const tiktokGiftEnd = mapTikTokGift({
      common: { msgId: 'tt-gift-3', createTime: sampleTikTokTime },
      user: { id: '1', displayId: 'dario', nickname: 'DarioDance' },
      gift: { name: 'Rosa', diamondCount: 1, type: 1 },
      repeatCount: 5,
      repeatEnd: 1
    })
    const tiktokSub = mapTikTokSubscribe({
      common: { msgId: 'tt-sub-1', createTime: sampleTikTokTime },
      user: { id: '2', displayId: 'elena', nickname: 'ElenaClip' },
      subMonth: '3'
    })
    const activityPlatformsOk =
      youtubeSuperChat?.kind === 'superchat' &&
      youtubeSuperChat.platform === 'youtube' &&
      youtubeSuperChat.text.includes('5,00 €') &&
      youtubeMember?.kind === 'member' &&
      youtubeMember.months === 12 &&
      youtubeMemberGift?.kind === 'membergift' &&
      youtubeMemberGift.amount === 3 &&
      tiktokGift?.kind === 'gift' &&
      tiktokGift.text.includes('Rosa') &&
      tiktokCombo === null &&
      tiktokGiftEnd?.amount === 5 &&
      tiktokSub?.kind === 'subTiktok' &&
      tiktokSub.months === 3
    const twitchStatus = (await overlay.webContents.executeJavaScript(
      'window.api.getTwitchStatus()'
    )) as { state?: string; channel?: string }
    const twitchInvalidRejected = (await overlay.webContents.executeJavaScript(
      "window.api.setTwitchChannel('!!!').then(() => false).catch(() => true)"
    )) as boolean
    const youtubeStatus = (await overlay.webContents.executeJavaScript(
      'window.api.getYouTubeStatus()'
    )) as { state?: string; channel?: string }
    const youtubeInvalidRejected = (await overlay.webContents.executeJavaScript(
      "window.api.setYouTubeChannel('!!!').then(() => false).catch(() => true)"
    )) as boolean
    const tiktokStatus = (await overlay.webContents.executeJavaScript(
      'window.api.getTikTokStatus()'
    )) as { state?: string; channel?: string }
    const tiktokInvalidRejected = (await overlay.webContents.executeJavaScript(
      "window.api.setTikTokUsername('###').then(() => false).catch(() => true)"
    )) as boolean
    const image = await overlay.webContents.capturePage()
    writeFileSync(imagePath, image.toPNG())

    const shortcutsStatus = shortcuts.getStatus()
    const shortcutsRegistered = (
      Object.keys(shortcutsStatus) as Array<keyof typeof shortcutsStatus>
    ).every((action) => shortcutsStatus[action].registered)

    const initialTransparent = windows.getOverlayMode(1) === 'transparent'
    const clickThroughInitial = isClickThrough(overlay)

    // L'impostazione "Overlay trasparenti all'avvio" è attiva di default e
    // riporta chat e feed in trasparente senza cancellare la modalità salvata.
    const startTransparentDefault = config.get().startTransparent === true
    config.setOverlayMode(1, 'window')
    config.setAllActivityModes('window')
    config.applyStartupTransparency()
    const startTransparentOk =
      startTransparentDefault &&
      config.get().overlays.every((slot) => slot.mode === 'transparent') &&
      config.get().activity.activities.every((slot) => slot.mode === 'transparent')
    config.setOverlayMode(1, 'transparent')

    await overlay.webContents.executeJavaScript("window.api.setOverlayMode(1, 'window')")
    await delay(600)
    const editModeOn = windows.getOverlayMode(1) === 'window'
    const handleCount = (await overlay.webContents.executeJavaScript(
      'document.querySelectorAll(".resize-handle").length'
    )) as number
    const editingClass = (await overlay.webContents.executeJavaScript(
      'document.querySelector(".overlay-shell").classList.contains("is-editing")'
    )) as boolean
    const windowBackground = (await overlay.webContents.executeJavaScript(
      'getComputedStyle(document.querySelector(".overlay-shell")).backgroundColor'
    )) as string
    const modeAfterEnter = (await overlay.webContents.executeJavaScript(
      'window.api.getSettings().then((settings) => settings.overlays.find((slot) => slot.id === 1).mode)'
    )) as string
    const clickThroughEditing = isClickThrough(overlay)
    const editSizeText = (await overlay.webContents.executeJavaScript(
      'document.querySelector(".edit-size")?.textContent ?? null'
    )) as string | null
    const editImage = await overlay.webContents.capturePage()
    writeFileSync(editImagePath, editImage.toPNG())
    const windowModeCornerAlpha = pixelAlpha(editImage, 2, 2)

    // Edit Mode: etichetta nuova, bordo un po' più spesso e maniglie senza
    // quadrati visibili (restano solo le zone invisibili per ridimensionare).
    const editVisual = (await overlay.webContents.executeJavaScript(
      `(() => {
        const shell = document.querySelector('.overlay-shell')
        const label = document.querySelector('.edit-label')
        const corner = document.querySelector('.resize-ne')
        if (!shell || !label || !corner) return null
        const shellStyle = getComputedStyle(shell)
        const afterStyle = getComputedStyle(corner, '::after')
        const cornerStyle = getComputedStyle(corner)
        return {
          label: label.textContent ?? '',
          borderWidth: shellStyle.borderTopWidth,
          borderColor: shellStyle.borderTopColor,
          afterContent: afterStyle.content,
          afterBackground: afterStyle.backgroundColor,
          cornerCursor: cornerStyle.cursor,
          cornerWidth: cornerStyle.width
        }
      })()`
    )) as {
      label: string
      borderWidth: string
      borderColor: string
      afterContent: string
      afterBackground: string
      cornerCursor: string
      cornerWidth: string
    } | null
    const editVisualOk =
      editVisual !== null &&
      containsText(editVisual.label, 'Edit Mode') &&
      editVisual.borderWidth === '2px' &&
      editVisual.borderColor === 'rgb(73, 73, 73)' &&
      editVisual.afterContent === 'none' &&
      editVisual.cornerCursor === 'nesw-resize' &&
      editVisual.cornerWidth === '14px'

    const dragStart = windows.getOverlayBounds(1)
    const dragResult = (await overlay.webContents.executeJavaScript(
      `(async () => {
        const handle = document.querySelector('.resize-se')
        if (!handle) return null
        const start = await window.api.getOverlayBounds(1)
        handle.dispatchEvent(new PointerEvent('pointerdown', {
          bubbles: true,
          cancelable: true,
          pointerId: 7,
          screenX: start.x + start.width - 3,
          screenY: start.y + start.height - 3
        }))
        await new Promise((resolve) => setTimeout(resolve, 250))
        window.dispatchEvent(new PointerEvent('pointermove', {
          bubbles: true,
          pointerId: 7,
          screenX: start.x + start.width + 47,
          screenY: start.y + start.height + 47
        }))
        await new Promise((resolve) => setTimeout(resolve, 300))
        window.dispatchEvent(new PointerEvent('pointerup', {
          bubbles: true,
          pointerId: 7,
          screenX: start.x + start.width + 47,
          screenY: start.y + start.height + 47
        }))
        await new Promise((resolve) => setTimeout(resolve, 500))
        return await window.api.getOverlayBounds(1)
      })()`
    )) as { width: number; height: number } | null
    const dragResizeApplied =
      dragResult !== null &&
      dragResult.width === dragStart.width + 50 &&
      dragResult.height === dragStart.height + 50

    await overlay.webContents.executeJavaScript(
      'document.querySelector(\'button[aria-label="Rendi trasparente"]\').click()'
    )
    await delay(600)
    const eyeMakesTransparent = windows.getOverlayMode(1) === 'transparent'
    const clickThroughAfterEye = isClickThrough(overlay)
    const modeAfterEye = (await overlay.webContents.executeJavaScript(
      'window.api.getSettings().then((settings) => settings.overlays.find((slot) => slot.id === 1).mode)'
    )) as string
    const transparentImage = await overlay.webContents.capturePage()
    writeFileSync(transparentImagePath, transparentImage.toPNG())
    const transparentCornerAlpha = pixelAlpha(transparentImage, 2, 2)

    await overlay.webContents.executeJavaScript("window.api.setOverlayMode(1, 'window')")
    await delay(600)
    await overlay.webContents.executeJavaScript(
      'document.querySelector(\'button[aria-label="Chiudi overlay"]\').click()'
    )
    await delay(400)
    const hiddenByClick = windows.isOverlayVisible(1) === false
    windows.showOverlay()
    await delay(400)
    const shownAgain = windows.isOverlayVisible(1) === true
    // Per il controllo dell'opacità si torna alla modalità trasparente:
    // nella finestra nera lo sfondo è sempre pieno.
    await overlay.webContents.executeJavaScript("window.api.setOverlayMode(1, 'transparent')")
    await delay(600)

    await overlay.webContents.executeJavaScript('window.api.setExcludeFromCapture(true)')
    await delay(400)
    const contentProtectedOn = overlay.isContentProtected()
    await overlay.webContents.executeJavaScript('window.api.setExcludeFromCapture(false)')
    await delay(400)
    const contentProtectedOff = overlay.isContentProtected() === false

    await overlay.webContents.executeJavaScript(
      'window.api.updateAppearance(1, { fontSize: 20, backgroundOpacity: 70, messageDurationSeconds: 10 })'
    )
    await delay(500)
    const computed = (await overlay.webContents.executeJavaScript(
      `(() => {
        const text = document.querySelector('.message-text')
        const shell = document.querySelector('.overlay-shell')
        if (!text || !shell) return null
        return {
          fontSize: getComputedStyle(text).fontSize,
          background: getComputedStyle(shell).backgroundColor
        }
      })()`
    )) as { fontSize: string; background: string } | null

    const oldestId = (await overlay.webContents.executeJavaScript(
      'document.querySelector(".message")?.getAttribute("data-message-id") ?? null'
    )) as string | null

    await delay(12000)
    const expiry = (await overlay.webContents.executeJavaScript(
      `(() => {
        const nodes = Array.from(document.querySelectorAll('[data-timestamp]'))
        const cutoff = Date.now() - 11500
        return {
          count: nodes.length,
          allRecent: nodes.every((node) => Number(node.getAttribute('data-timestamp')) >= cutoff)
        }
      })()`
    )) as { count: number; allRecent: boolean }
    const oldestGone = oldestId
      ? ((await overlay.webContents.executeJavaScript(
          `document.querySelector('[data-message-id="${oldestId}"]') === null`
        )) as boolean)
      : false

    // Con durata 0 i messaggi non devono più scadere.
    const pinned = (await overlay.webContents.executeJavaScript(
      `(async () => {
        await window.api.updateAppearance(1, { messageDurationSeconds: 0 })
        await new Promise((resolve) => setTimeout(resolve, 1500))
        const nodes = Array.from(document.querySelectorAll('.message'))
        const last = nodes[nodes.length - 1]
        return last ? last.getAttribute('data-message-id') : null
      })()`
    )) as string | null
    await delay(12000)
    const neverExpires = pinned
      ? ((await overlay.webContents.executeJavaScript(
          `document.querySelector('[data-message-id="${pinned}"]') !== null`
        )) as boolean)
      : false

    // Riquadri dei messaggi: si spengono e si riaccendono per il singolo overlay.
    const readMessageBox = async (): Promise<{ background: string; plain: boolean } | null> =>
      (await overlay.webContents.executeJavaScript(
        `(() => {
          const item = document.querySelector('.message')
          const shell = document.querySelector('.overlay-shell')
          if (!item || !shell) return null
          return {
            background: getComputedStyle(item).backgroundColor,
            plain: shell.classList.contains('is-plain')
          }
        })()`
      )) as { background: string; plain: boolean } | null
    const messageBoxDefault = await readMessageBox()
    await overlay.webContents.executeJavaScript(
      'window.api.updateAppearance(1, { showMessageBackground: false })'
    )
    await delay(500)
    const messageBoxOff = await readMessageBox()
    await overlay.webContents.executeJavaScript(
      'window.api.updateAppearance(1, { showMessageBackground: true })'
    )
    await delay(500)
    const messageBoxRestored = await readMessageBox()
    const messageBackgroundOk =
      messageBoxDefault !== null &&
      !messageBoxDefault.plain &&
      messageBoxDefault.background === 'rgba(255, 255, 255, 0.07)' &&
      messageBoxOff !== null &&
      messageBoxOff.plain &&
      messageBoxOff.background === 'rgba(0, 0, 0, 0)' &&
      messageBoxRestored !== null &&
      !messageBoxRestored.plain &&
      messageBoxRestored.background === 'rgba(255, 255, 255, 0.07)'

    await overlay.webContents.executeJavaScript(
      'window.api.updateAppearance(1, { fontSize: 16, backgroundOpacity: 45, messageDurationSeconds: 60 })'
    )
    await delay(400)

    await overlay.webContents.executeJavaScript(
      'window.api.updateAppearance(1, { fontSize: 56 })'
    )
    await delay(600)
    const largeText = (await overlay.webContents.executeJavaScript(
      `(() => {
        const text = document.querySelector('.message-text')
        const list = document.querySelector('.message-list')
        const meta = document.querySelector('.message-meta')
        if (!text || !list || !meta) return null
        return {
          fontSize: getComputedStyle(text).fontSize,
          listScrollWidth: list.scrollWidth,
          listClientWidth: list.clientWidth,
          metaScrollWidth: meta.scrollWidth,
          metaClientWidth: meta.clientWidth
        }
      })()`
    )) as
      | {
          fontSize: string
          listScrollWidth: number
          listClientWidth: number
          metaScrollWidth: number
          metaClientWidth: number
        }
      | null
    const largeFontOk =
      largeText?.fontSize === '56px' &&
      largeText.listScrollWidth <= largeText.listClientWidth + 1 &&
      largeText.metaScrollWidth <= largeText.metaClientWidth + 1
    const largeImage = await overlay.webContents.capturePage()
    writeFileSync(largeImagePath, largeImage.toPNG())
    await overlay.webContents.executeJavaScript(
      'window.api.updateAppearance(1, { fontSize: 16, backgroundOpacity: 45, messageDurationSeconds: 60 })'
    )
    await delay(400)

    await overlay.webContents.executeJavaScript("window.api.setOverlayMode(1, 'transparent')")
    await delay(600)
    const editModeOff = windows.getOverlayMode(1) === 'transparent'
    const handlesAfter = (await overlay.webContents.executeJavaScript(
      'document.querySelectorAll(".resize-handle").length'
    )) as number
    const clickThroughAfter = isClickThrough(overlay)

    const shortcutSentOn = pressGlobalShortcut(0x45)
    await delay(700)
    const shortcutToggleOn = windows.getOverlayMode(1) === 'window'
    const shortcutSentOff = pressGlobalShortcut(0x45)
    await delay(700)
    const shortcutToggleOff = windows.getOverlayMode(1) === 'transparent'

    const shortcutHideSent = pressGlobalShortcut(0x48)
    await delay(600)
    const hiddenByShortcut = windows.isOverlayVisible() === false
    const shortcutShowSent = pressGlobalShortcut(0x48)
    await delay(600)
    const shownByShortcut = windows.isOverlayVisible() === true

    const shortcutSettingsSent = pressGlobalShortcut(0x53)
    await delay(1200)
    const settingsOpenedByShortcut = windows.getSettingsWindow()?.isVisible() ?? false

    await overlay.webContents.executeJavaScript(
      'window.api.setOverlayBounds(1, { width: 500, height: 700 })'
    )
    await delay(600)
    const resized = windows.getOverlayBounds(1)
    const resizeApplied = resized.width === 500 && resized.height === 700
    await overlay.webContents.executeJavaScript(
      'window.api.setOverlayBounds(1, { width: 420, height: 600 })'
    )
    await delay(500)
    const restored = windows.getOverlayBounds(1)
    const resizeRestored = restored.width === 420 && restored.height === 600

    // Prova delle chat separate: sposta TikTok nell'Overlay 2, controlla la
    // seconda finestra, il filtro dei messaggi e la scorciatoia Ctrl+Alt+1.
    await overlay.webContents.executeJavaScript("window.api.setPlatformOverlay('tiktok', 2)")
    await delay(1400)
    const overlayTwo = windows.getOverlayWindow(2)
    const multiWindowCreated = overlayTwo !== null
    let multiPlatformsOk = false
    let multiFilteringOk = false
    let multiOverlay1TikTok = -1
    let multiOverlay2TikTok = -1
    let singleHideOk = false
    let singleShowOk = false
    if (overlayTwo) {
      await waitForLoad(overlayTwo)
      await delay(1200)
      const overlay1Platforms = (await overlay.webContents.executeJavaScript(
        'window.api.getSettings().then((settings) => settings.overlays.find((slot) => slot.id === 1).platforms.join(","))'
      )) as string
      const overlay2Platforms = (await overlayTwo.webContents.executeJavaScript(
        'window.api.getSettings().then((settings) => settings.overlays.find((slot) => slot.id === 2).platforms.join(","))'
      )) as string
      multiPlatformsOk =
        overlay1Platforms === 'twitch,youtube' && overlay2Platforms === 'tiktok'

      const multiDeadline = Date.now() + 15000
      while (Date.now() < multiDeadline) {
        multiOverlay2TikTok = (await overlayTwo.webContents.executeJavaScript(
          'document.querySelectorAll(\'.message .platform-logo[data-platform="tiktok"]\').length'
        )) as number
        if (multiOverlay2TikTok > 0) {
          break
        }
        await delay(1000)
      }
      multiOverlay1TikTok = (await overlay.webContents.executeJavaScript(
        'document.querySelectorAll(\'.message .platform-logo[data-platform="tiktok"]\').length'
      )) as number
      multiFilteringOk = multiOverlay1TikTok === 0 && multiOverlay2TikTok > 0

      const singleHideSent = pressGlobalShortcut(0x31)
      await delay(700)
      singleHideOk =
        singleHideSent &&
        windows.isOverlayVisible(1) === false &&
        windows.isOverlayVisible(2) === true
      const singleShowSent = pressGlobalShortcut(0x31)
      await delay(700)
      singleShowOk = singleShowSent && windows.isOverlayVisible(1) === true
    }

    await overlay.webContents.executeJavaScript("window.api.setPlatformOverlay('tiktok', 1)")
    await delay(1200)
    const multiWindowRemoved = windows.getOverlayWindow(2) === null
    const multiRestoredPlatforms = (await overlay.webContents.executeJavaScript(
      'window.api.getSettings().then((settings) => settings.overlays.find((slot) => slot.id === 1).platforms.join(","))'
    )) as string
    const multiRestoredOk = multiRestoredPlatforms === 'twitch,youtube,tiktok'

    // Finestra normale delle chat: frame nativo di Windows (didascalia,
    // riduci a icona, ingrandisci, chiudi), non sempre sopra le altre, senza
    // comandi finti, con la X che chiude solo quella finestra e la scorciatoia
    // Ctrl+Alt+W che la nasconde e la riapre.
    let popupCreated = false
    let popupNativeFrame = false
    let popupWindowOk = false
    let popupDomOk = false
    let popupBoundsSaved = false
    let popupStatesOk = false
    let popupHiddenByShortcut = false
    let popupShownByShortcut = false
    let popupClosedByX = false
    let popupReopenedByShortcut = false
    const popupInfo: Record<string, unknown> = {}
    const popupToggleSent = (await overlay.webContents.executeJavaScript(
      'window.api.togglePopupWindow(1)'
    )) as boolean
    await delay(1000)
    const popupWin = windows.getPopupWindow(1)
    if (popupWin) {
      await waitForLoad(popupWin)
      const popupDeadline = Date.now() + 10000
      let popupMessages = 0
      while (Date.now() < popupDeadline) {
        popupMessages = (await popupWin.webContents.executeJavaScript(
          'document.querySelectorAll(".message").length'
        )) as number
        if (popupMessages > 0) {
          break
        }
        await delay(400)
      }
      const popupStyle = nativeWindowStyle(popupWin)
      popupNativeFrame = hasNativeFrame(popupStyle)
      const popupDom = (await popupWin.webContents.executeJavaScript(
        `(() => {
          const shell = document.querySelector('.overlay-shell')
          if (!shell) return null
          const shellStyle = getComputedStyle(shell)
          return {
            bodyClass: document.body.className,
            hasHeader: document.querySelector('.overlay-header') !== null,
            hasToolbar: document.querySelector('.edit-toolbar') !== null,
            handles: document.querySelectorAll('.resize-handle').length,
            isPopup: shell.classList.contains('is-popup'),
            shellBorderWidth: shellStyle.borderTopWidth,
            shellBackground: shellStyle.backgroundColor,
            bodyBackground: getComputedStyle(document.body).backgroundColor,
            messages: document.querySelectorAll('.message').length
          }
        })()`
      )) as {
        bodyClass: string
        hasHeader: boolean
        hasToolbar: boolean
        handles: number
        isPopup: boolean
        shellBorderWidth: string
        shellBackground: string
        bodyBackground: string
        messages: number
      } | null
      const popupStates = (await overlay.webContents.executeJavaScript(
        'window.api.getPopupStates()'
      )) as {
        overlays: Array<{ id: number; visible: boolean }>
        activities: Array<{ id: number; visible: boolean }>
      }
      const popupUrl = popupWin.webContents.getURL()
      popupCreated = popupToggleSent && popupWin.isVisible()
      popupWindowOk =
        popupWin.isAlwaysOnTop() === false &&
        popupWin.isResizable() === true &&
        popupWin.isMovable() === true &&
        popupWin.isMinimizable() === true &&
        popupWin.isMaximizable() === true &&
        popupWin.isFullScreenable() === true &&
        popupWin.getTitle() === `${APP_NAME} - Chat` &&
        popupUrl.includes('window=popup') &&
        popupUrl.includes('overlay=1') &&
        isClickThrough(popupWin) === false
      popupStatesOk =
        popupStates.overlays.find((state) => state.id === 1)?.visible === true
      popupDomOk =
        popupDom !== null &&
        popupDom.bodyClass.includes('popup-window') &&
        popupDom.hasHeader === false &&
        popupDom.hasToolbar === false &&
        popupDom.handles === 0 &&
        popupDom.isPopup === true &&
        popupDom.shellBorderWidth === '0px' &&
        popupDom.shellBackground === 'rgb(0, 0, 0)' &&
        popupDom.bodyBackground === 'rgb(0, 0, 0)' &&
        popupDom.messages > 0
      popupInfo.title = popupWin.getTitle()
      popupInfo.url = popupUrl
      popupInfo.style = popupStyle
      popupInfo.dom = popupDom
      popupInfo.states = popupStates
      writeFileSync(popupImagePath, (await popupWin.webContents.capturePage()).toPNG())

      popupWin.setBounds({ x: 120, y: 140, width: 520, height: 700 })
      await delay(700)
      const savedPopupBounds = config
        .get()
        .overlays.find((slot) => slot.id === 1)?.popupBounds
      popupBoundsSaved =
        savedPopupBounds?.width === 520 && savedPopupBounds?.height === 700

      const popupHideSent = pressGlobalShortcut(0x57)
      await delay(700)
      popupHiddenByShortcut =
        popupHideSent && windows.isPopupVisible() === false && windows.hasPopupWindow(1)
      const popupShowSent = pressGlobalShortcut(0x57)
      await delay(700)
      popupShownByShortcut = popupShowSent && windows.isPopupVisible() === true

      popupWin.close()
      await delay(800)
      popupClosedByX =
        windows.getPopupWindow(1) === null &&
        !overlay.isDestroyed() &&
        windows.getOverlayWindow(1) === overlay
      const popupReopenSent = pressGlobalShortcut(0x57)
      await delay(1300)
      const reopenedPopup = windows.getPopupWindow(1)
      popupReopenedByShortcut =
        popupReopenSent && reopenedPopup !== null && reopenedPopup.isVisible()
      if (reopenedPopup) {
        await waitForLoad(reopenedPopup)
        await delay(300)
        reopenedPopup.close()
        await delay(600)
      }
    }
    const popupOk =
      popupCreated &&
      popupNativeFrame &&
      popupWindowOk &&
      popupDomOk &&
      popupBoundsSaved &&
      popupStatesOk &&
      popupHiddenByShortcut &&
      popupShownByShortcut &&
      popupClosedByX &&
      popupReopenedByShortcut

    const settings = windows.getSettingsWindow() ?? windows.openSettings()
    await waitForLoad(settings)
    await delay(700)
    const settingsText = (await settings.webContents.executeJavaScript(
      'document.body.innerText'
    )) as string

    // Barra laterale: visita tutte le sezioni e raccoglie i testi, così i
    // controlli restano indipendenti da quale sezione è aperta.
    const settingsSections = (await settings.webContents.executeJavaScript(
      `(async () => {
        const result = {}
        for (const button of Array.from(document.querySelectorAll('.nav-item'))) {
          button.click()
          await new Promise((resolve) => setTimeout(resolve, 160))
          result[button.textContent.trim()] = document.body.innerText
        }
        return result
      })()`
    )) as Record<string, string>
    const settingsNavCount = (await settings.webContents.executeJavaScript(
      'document.querySelectorAll(".nav-item").length'
    )) as number
    const settingsAllText = Object.values(settingsSections).join('\n')

    const openSection = async (label: string): Promise<void> => {
      await settings.webContents.executeJavaScript(
        `Array.from(document.querySelectorAll('.nav-item')).find((button) => button.textContent.trim() === ${JSON.stringify(label)})?.click()`
      )
      await delay(350)
    }

    await openSection('Collegamenti')
    const settingsImage = await settings.webContents.capturePage()
    writeFileSync(settingsImagePath, settingsImage.toPNG())
    const settingsSectionShots: Record<string, string> = { collegamenti: settingsImagePath }
    for (const [label, slug] of [
      ['Chat', 'chat'],
      ['Feed attività', 'activity'],
      ['Scorciatoie', 'scorciatoie'],
      ['Generali', 'generali'],
      ['Informazioni', 'informazioni']
    ] as [string, string][]) {
      await openSection(label)
      const sectionPath = join(app.getPath('temp'), `streamchat-smoke-settings-${slug}.png`)
      const image = await settings.webContents.capturePage()
      writeFileSync(sectionPath, image.toPNG())
      settingsSectionShots[slug] = sectionPath
    }

    // L'avviso di aggiornamento apre le impostazioni sulla sezione Informazioni:
    // verifica che la sezione richiesta nell'indirizzo venga davvero mostrata.
    windows.openSettings('about')
    await waitForLoad(settings)
    await delay(450)
    const aboutActive = (await settings.webContents.executeJavaScript(
      'document.querySelector(".nav-item.is-active")?.textContent?.trim() ?? ""'
    )) as string
    const updateSectionOk = aboutActive === 'Informazioni'

    // Diagnostica: log locale, rimozione di chiavi/token e copia del riepilogo.
    const diagnosticsInfo = (await overlay.webContents.executeJavaScript(
      'window.api.getAppInfo()'
    )) as { logPath?: string }
    console.warn('SMOKE_DIAGNOSTICS key=SUPERSECRETO123 token=ALTROSEGRETO456')
    const diagnosticsLog =
      diagnosticsInfo.logPath && existsSync(diagnosticsInfo.logPath)
        ? readFileSync(diagnosticsInfo.logPath, 'utf8')
        : ''
    await overlay.webContents.executeJavaScript('window.api.copyDiagnostics()')
    await delay(250)
    const diagnosticsClipboard = await clipboard.readText()
    const diagnosticsOk =
      Boolean(diagnosticsInfo.logPath) &&
      diagnosticsLog.includes('Avvio ChatDock') &&
      !diagnosticsLog.includes('SUPERSECRETO123') &&
      !diagnosticsLog.includes('ALTROSEGRETO456') &&
      diagnosticsLog.includes('[omesso]') &&
      diagnosticsClipboard.includes('ChatDock') &&
      diagnosticsClipboard.includes('Scorciatoie:') &&
      diagnosticsClipboard.includes('Ultime righe del log:') &&
      !diagnosticsClipboard.includes('SUPERSECRETO123')
    const diagnosticsImagePath = join(
      app.getPath('temp'),
      'streamchat-smoke-settings-diagnostics.png'
    )
    await settings.webContents.executeJavaScript(
      '(() => { const el = document.querySelector(".settings-main"); if (el) el.scrollTop = el.scrollHeight; })()'
    )
    await delay(300)
    writeFileSync(
      diagnosticsImagePath,
      (await settings.webContents.capturePage()).toPNG()
    )

    // Guida al primo avvio: si apre in una finestra propria, elenca i passaggi
    // e, chiudendola, ricorda la scelta per non riaprirla a ogni avvio.
    windows.showOnboarding()
    await delay(900)
    const onboardingWin = windows.getOnboardingWindow()
    const onboardingImagePath = join(app.getPath('temp'), 'streamchat-smoke-onboarding.png')
    const onboardingControlsImagePath = join(
      app.getPath('temp'),
      'streamchat-smoke-onboarding-controls.png'
    )
    let onboardingStepCount = 0
    let onboardingTitles: string[] = []
    if (onboardingWin) {
      await waitForLoad(onboardingWin)
      await delay(500)
      onboardingStepCount = (await onboardingWin.webContents.executeJavaScript(
        'document.querySelectorAll(".onboarding-step-link").length'
      )) as number
      const readTitle = async (): Promise<string> =>
        (await onboardingWin.webContents.executeJavaScript(
          'document.querySelector(".onboarding-step-head h1")?.textContent ?? ""'
        )) as string
      const clickNext = async (): Promise<void> => {
        await onboardingWin.webContents.executeJavaScript(
          'document.querySelector(".onboarding-actions .button.primary")?.click()'
        )
        await delay(160)
      }
      onboardingTitles.push(await readTitle())
      const firstImage = await onboardingWin.webContents.capturePage()
      writeFileSync(onboardingImagePath, firstImage.toPNG())

      // Passa in rassegna tutti i passaggi fino all'ultimo, senza chiudere.
      for (let index = 1; index < onboardingStepCount - 1; index += 1) {
        await clickNext()
        onboardingTitles.push(await readTitle())
        if (onboardingTitles[index] === 'Posizione e scorciatoie') {
          const controlsImage = await onboardingWin.webContents.capturePage()
          writeFileSync(onboardingControlsImagePath, controlsImage.toPNG())
        }
      }
      await clickNext()
      onboardingTitles.push(await readTitle())

      await overlay.webContents.executeJavaScript('window.api.completeOnboarding()')
      await delay(450)
    }
    const onboardingSaved = (await overlay.webContents.executeJavaScript(
      'window.api.getSettings().then((settings) => settings.onboardingDone)'
    )) as boolean
    const expectedTitles = [
      'Benvenuto in ChatDock',
      'Collega Twitch',
      'Collega YouTube',
      'Collega TikTok',
      'Prova con la demo',
      'Posizione e scorciatoie',
      'Tutto pronto'
    ]
    const guideSectionOk =
      typeof settingsAllText === 'string' &&
      containsText(settingsAllText, 'Guida al primo avvio') &&
      containsText(settingsAllText, 'Rivedi la guida')
    const onboardingOk =
      onboardingWin !== null &&
      onboardingStepCount === 7 &&
      onboardingTitles.length === expectedTitles.length &&
      onboardingTitles.every((title, index) => title === expectedTitles[index]) &&
      onboardingSaved === true &&
      windows.hasOnboarding() === false

    // Identità dell'app: nome, icona principale, icona della tray e titoli.
    const brandName = app.getName()
    const appIconSize = nativeImage.createFromPath(resourcePath('icon.png')).getSize()
    const trayIconSize = nativeImage.createFromPath(resourcePath('tray.png')).getSize()
    const overlayTitle = overlay.getTitle()
    const identityOk =
      brandName === APP_NAME &&
      appIconSize.width === 512 &&
      appIconSize.height === 512 &&
      trayIconSize.width === 32 &&
      trayIconSize.height === 32 &&
      overlayTitle.includes(APP_NAME) &&
      typeof settingsAllText === 'string' &&
      settingsAllText.toUpperCase().includes(APP_FULL_NAME.toUpperCase())

    // Prova dell'interfaccia con due overlay: righe, linguette dell'aspetto,
    // interruttore della finestra nera e dimensione testo indipendente.
    await overlay.webContents.executeJavaScript("window.api.setPlatformOverlay('tiktok', 2)")
    await delay(1400)

    await openSection('Chat')
    const settingsOverlayRows = (await settings.webContents.executeJavaScript(
      'document.querySelectorAll(".overlay-row").length'
    )) as number
    const settingsModeToggle = (await settings.webContents.executeJavaScript(
      `(async () => {
        const button = document.querySelector('button[aria-label="Edit Mode Overlay 2"]')
        if (!button) return null
        const read = () => window.api.getSettings().then((settings) => settings.overlays.find((slot) => slot.id === 2).mode)
        const before = await read()
        button.click()
        await new Promise((resolve) => setTimeout(resolve, 700))
        const first = await read()
        button.click()
        await new Promise((resolve) => setTimeout(resolve, 700))
        const second = await read()
        return { before, first, second }
      })()`
    )) as { before: string; first: string; second: string } | null

    await openSection('Chat')
    const settingsPopupToggle = (await settings.webContents.executeJavaScript(
      `(async () => {
        const row = document.querySelector('.overlay-row')
        if (!row) return null
        const find = (label) => Array.from(row.querySelectorAll('button')).find((button) => button.textContent.includes(label))
        const open = find('Apri Finestra')
        if (!open) return { found: false }
        open.click()
        await new Promise((resolve) => setTimeout(resolve, 1300))
        const afterOpen = {
          states: await window.api.getPopupStates(),
          text: row.innerText
        }
        find('Chiudi Finestra')?.click()
        await new Promise((resolve) => setTimeout(resolve, 800))
        const afterClose = {
          states: await window.api.getPopupStates(),
          text: row.innerText
        }
        return { found: true, afterOpen, afterClose }
      })()`
    )) as {
      found: boolean
      afterOpen?: { states: { overlays: Array<{ id: number; visible: boolean }> }; text: string }
      afterClose?: { states: { overlays: Array<{ id: number; visible: boolean }> }; text: string }
    } | null
    const settingsPopupOk =
      settingsPopupToggle?.found === true &&
      settingsPopupToggle.afterOpen?.states.overlays.find((state) => state.id === 1)?.visible ===
        true &&
      containsText(settingsPopupToggle.afterOpen?.text ?? '', 'Finestra aperta') &&
      settingsPopupToggle.afterClose?.states.overlays.find((state) => state.id === 1)?.visible ===
        false &&
      containsText(settingsPopupToggle.afterClose?.text ?? '', 'Finestra chiusa')
    windows.getPopupWindow(1)?.close()
    await delay(600)

    await openSection('Chat')
    const settingsAppearanceTabs = (await settings.webContents.executeJavaScript(
      'document.querySelectorAll(".segment[role=\\"tab\\"]").length'
    )) as number
    await settings.webContents.executeJavaScript(
      'document.querySelectorAll(".segment[role=\\"tab\\"]")[1]?.click()'
    )
    await delay(350)
    const settingsSecondTabActive = (await settings.webContents.executeJavaScript(
      'document.body.innerText.includes("Stai modificando Overlay 2")'
    )) as boolean
    const settingsPerOverlayAppearance = (await settings.webContents.executeJavaScript(
      `(async () => {
        const input = document.querySelectorAll('.range-field input[type="range"]')[1]
        if (!input) return null
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set
        setter.call(input, '40')
        input.dispatchEvent(new Event('input', { bubbles: true }))
        await new Promise((resolve) => setTimeout(resolve, 800))
        const current = await window.api.getSettings()
        const preview = document.querySelector('.preview-chat')
        return {
          overlay2: current.overlays.find((slot) => slot.id === 2).appearance.fontSize,
          overlay1: current.overlays.find((slot) => slot.id === 1).appearance.fontSize,
          previewFont: preview ? getComputedStyle(preview).fontSize : null,
          previewText: preview ? preview.innerText : null
        }
      })()`
    )) as {
      overlay2: number
      overlay1: number
      previewFont: string | null
      previewText: string | null
    } | null

    // Tema chiaro/scuro: cambia davvero i colori della finestra e torna scuro.
    // Il tema si trova in Generali.
    await openSection('Generali')
    const settingsTheme = (await settings.webContents.executeJavaScript(
      `(async () => {
        const findSegment = (label) =>
          Array.from(document.querySelectorAll('.segment')).find((button) => button.textContent.trim() === label)
        const initial = document.documentElement.dataset.theme
        findSegment('Chiaro')?.click()
        await new Promise((resolve) => setTimeout(resolve, 500))
        const light = document.documentElement.dataset.theme
        const lightBackground = getComputedStyle(document.body).backgroundColor
        const lightAccent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()
        findSegment('Scuro')?.click()
        await new Promise((resolve) => setTimeout(resolve, 500))
        const dark = document.documentElement.dataset.theme
        const darkBackground = getComputedStyle(document.body).backgroundColor
        const darkAccent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()
        return { initial, light, lightBackground, lightAccent, dark, darkBackground, darkAccent }
      })()`
    )) as {
      initial: string
      light: string
      lightBackground: string
      lightAccent: string
      dark: string
      darkBackground: string
      darkAccent: string
    }

    // Istantanea del tema chiaro, poi ritorno allo scuro.
    await settings.webContents.executeJavaScript(
      `Array.from(document.querySelectorAll('.segment')).find((button) => button.textContent.trim() === 'Chiaro')?.click()`
    )
    await delay(500)
    const lightSettingsImagePath = join(app.getPath('temp'), 'streamchat-smoke-settings-light.png')
    writeFileSync(lightSettingsImagePath, (await settings.webContents.capturePage()).toPNG())
    await settings.webContents.executeJavaScript(
      `Array.from(document.querySelectorAll('.segment')).find((button) => button.textContent.trim() === 'Scuro')?.click()`
    )
    await delay(400)
    await openSection('Chat')

    // Stile Apple: Liquid Glass sul livello funzionale, superfici opache con
    // angoli stondati, controlli di sistema (switch 51×31, segmenti, campi).
    const appleStyle = (await settings.webContents.executeJavaScript(
      `(() => {
        const root = getComputedStyle(document.documentElement)
        const sidebar = document.querySelector('.sidebar')
        const head = document.querySelector('.page-head')
        const panel = document.querySelector('.panel')
        const toggle = document.querySelector('.toggle')
        const button = document.querySelector('.button')
        const track = document.querySelector('.segmented')
        const seg = document.querySelector('.segment.is-active')
        const select = document.querySelector('.select-input')
        if (!sidebar || !head || !panel || !toggle || !button || !track || !seg || !select) return null
        const style = (el) => getComputedStyle(el)
        // La regola CSS di Liquid Glass, indipendente dalla preferenza di sistema
        // sulla trasparenza ridotta (che spegne il filtro a livello di rendering).
        let sidebarGlass = ''
        let headGlass = ''
        let buttonGlass = ''
        let updateGlass = ''
        let editHeaderGlass = ''
        let editToolbarGlass = ''
        const matches = (rule, selector) =>
          typeof rule.selectorText === 'string' &&
          rule.selectorText.split(',').map((part) => part.trim()).includes(selector)
        for (const sheet of Array.from(document.styleSheets)) {
          let rules = []
          try { rules = Array.from(sheet.cssRules) } catch { /* foglio non accessibile */ }
          for (const rule of rules) {
            if (matches(rule, '.sidebar')) sidebarGlass = rule.style.backdropFilter || rule.style.webkitBackdropFilter || ''
            if (matches(rule, '.page-head')) headGlass = rule.style.backdropFilter || rule.style.webkitBackdropFilter || ''
            if (matches(rule, '.button')) buttonGlass = rule.style.backdropFilter || rule.style.webkitBackdropFilter || ''
            if (matches(rule, '.update-prompt')) updateGlass = rule.style.backdropFilter || rule.style.webkitBackdropFilter || ''
            if (matches(rule, '.overlay-shell.is-editing .overlay-header')) editHeaderGlass = rule.style.backdropFilter || rule.style.webkitBackdropFilter || ''
            if (matches(rule, '.edit-toolbar')) editToolbarGlass = rule.style.backdropFilter || rule.style.webkitBackdropFilter || ''
          }
        }
        return {
          accent: root.getPropertyValue('--accent').trim(),
          fontFamily: root.fontFamily,
          reducedTransparency: window.matchMedia('(prefers-reduced-transparency: reduce)').matches,
          sidebarBackdrop: style(sidebar).backdropFilter || style(sidebar).webkitBackdropFilter || '',
          sidebarBackground: style(sidebar).backgroundColor,
          sidebarGlass,
          headGlass,
          buttonGlass,
          updateGlass,
          editHeaderGlass,
          editToolbarGlass,
          headBackdrop: style(head).backdropFilter || style(head).webkitBackdropFilter || '',
          headRadius: style(head).borderTopLeftRadius,
          headTransform: style(head.querySelector('h1')).textTransform,
          panelRadius: style(panel).borderTopLeftRadius,
          panelBackground: style(panel).backgroundColor,
          toggleWidth: style(toggle).width,
          toggleHeight: style(toggle).height,
          buttonRadius: style(button).borderTopLeftRadius,
          trackRadius: style(track).borderTopLeftRadius,
          segRadius: style(seg).borderTopLeftRadius,
          selectRadius: style(select).borderTopLeftRadius
        }
      })()`
    )) as {
      accent: string
      fontFamily: string
      reducedTransparency: boolean
      sidebarBackdrop: string
      sidebarBackground: string
      sidebarGlass: string
      headGlass: string
      buttonGlass: string
      updateGlass: string
      editHeaderGlass: string
      editToolbarGlass: string
      headBackdrop: string
      headRadius: string
      headTransform: string
      panelRadius: string
      panelBackground: string
      toggleWidth: string
      toggleHeight: string
      buttonRadius: string
      trackRadius: string
      segRadius: string
      selectRadius: string
    } | null
    const appleStyleOk =
      appleStyle !== null &&
      appleStyle.accent === '#ffc000' &&
      /Segoe UI|apple-system/i.test(appleStyle.fontFamily) &&
      appleStyle.sidebarGlass.includes('blur(24px)') &&
      appleStyle.sidebarGlass.includes('saturate(180%)') &&
      appleStyle.headGlass.includes('blur(24px)') &&
      appleStyle.buttonGlass.includes('blur(24px)') &&
      appleStyle.updateGlass.includes('blur(24px)') &&
      appleStyle.editHeaderGlass === '' &&
      appleStyle.editToolbarGlass === '' &&
      (appleStyle.reducedTransparency
        ? appleStyle.sidebarBackdrop === 'none' &&
          appleStyle.sidebarBackground === 'rgb(28, 28, 30)'
        : appleStyle.sidebarBackdrop.includes('blur(24px)') &&
          appleStyle.sidebarBackdrop.includes('saturate(180%)') &&
          appleStyle.headBackdrop.includes('blur(24px)')) &&
      appleStyle.headRadius === '22px' &&
      appleStyle.headTransform === 'none' &&
      appleStyle.panelRadius === '22px' &&
      appleStyle.panelBackground === 'rgb(28, 28, 30)' &&
      appleStyle.toggleWidth === '51px' &&
      appleStyle.toggleHeight === '31px' &&
      appleStyle.buttonRadius === '14px' &&
      appleStyle.trackRadius === '9px' &&
      appleStyle.segRadius === '7px' &&
      appleStyle.selectRadius === '10px' &&
      settingsTheme.lightAccent === '#917300' &&
      settingsTheme.darkAccent === '#ffc000' &&
      settingsTheme.lightBackground === 'rgb(242, 242, 247)' &&
      settingsTheme.darkBackground === 'rgb(0, 0, 0)'

    const settingsUiOk =
      settingsNavCount === 6 &&
      Object.keys(settingsSections).join(',') ===
        'Collegamenti,Chat,Feed attività,Scorciatoie,Generali,Informazioni' &&
      settingsTheme.initial === 'dark' &&
      settingsTheme.light === 'light' &&
      settingsTheme.lightBackground !== settingsTheme.darkBackground &&
      settingsTheme.dark === 'dark' &&
      settingsPerOverlayAppearance?.previewFont === '40px' &&
      (settingsPerOverlayAppearance?.previewText ?? '').includes('anteprima della chat')

    const splitSettingsImage = await settings.webContents.capturePage()
    writeFileSync(splitSettingsImagePath, splitSettingsImage.toPNG())

    const settingsMultiOk =
      settingsOverlayRows === 3 &&
      settingsAppearanceTabs === 2 &&
      settingsSecondTabActive &&
      settingsModeToggle !== null &&
      settingsModeToggle.first !== settingsModeToggle.before &&
      settingsModeToggle.second === settingsModeToggle.before &&
      settingsPerOverlayAppearance?.overlay2 === 40 &&
      settingsPerOverlayAppearance?.overlay1 === 16 &&
      settingsPopupOk

    // Prova del feed attività: più finestre separate, eventi demo, filtro per
    // finestra, finestra nera, click-through e scorciatoie personalizzabili.
    await overlay.webContents.executeJavaScript('window.api.setDemoMode(false)')
    await delay(400)
    // YouTube in una finestra sua (la 2); Twitch e TikTok restano nella 1.
    await overlay.webContents.executeJavaScript("window.api.setActivityPlatform('youtube', 2)")
    await overlay.webContents.executeJavaScript('window.api.setActivityEnabled(true)')
    await delay(1600)
    const activityWindowsCreated = windows.getActivityWindows().length
    const activityWindow = windows.getActivityWindow(1)
    const activityWindow2 = windows.getActivityWindow(2)
    const activitySplitOk =
      activityWindowsCreated === 2 && activityWindow !== null && activityWindow2 !== null
    let activityItems = 0
    let activityText = ''
    let activityText2 = ''
    let activitySplitFilterOk = false
    let activityFilterOk = false
    let activityBackgroundOk = false
    let activityBoxDefault: { background: string; plain: boolean } | null = null
    let activityBoxOff: { background: string; plain: boolean } | null = null
    let activityBoxRestored: { background: string; plain: boolean } | null = null
    let activityMaxOk = false
    let activityWindowModeOk = false
    let activityTransparentOk = false
    let activityCornerAlpha = -1
    let activityClickThroughWindow: boolean | null = null
    let activityHiddenByShortcut: boolean | null = null
    let activityShownByShortcut: boolean | null = null
    let activityCustomShortcutOk = false
    let activityDuplicateShortcutRejected = false
    let activityShortcutResetOk = false
    let activityEditOnOk = false
    let activityEditOffOk = false
    let activitySettingsUiOk = false
    let activityWindow2Removed = false
    let activityPopupCreated = false
    let activityPopupOk = false
    let activityPopupInfo: Record<string, unknown> = {}
    let smoothnessInfo: Record<string, unknown> = {}
    let smoothnessOk = false
    if (activityWindow && activityWindow2) {
      await waitForLoad(activityWindow)
      await waitForLoad(activityWindow2)
      // La demo emette subito un evento per piattaforma.
      await overlay.webContents.executeJavaScript('window.api.setDemoMode(true)')

      const activityDeadline = Date.now() + 10000
      while (Date.now() < activityDeadline) {
        activityItems = (await activityWindow.webContents.executeJavaScript(
          'document.querySelectorAll(".activity-item").length'
        )) as number
        const secondItems = (await activityWindow2.webContents.executeJavaScript(
          'document.querySelectorAll(".activity-item").length'
        )) as number
        if (activityItems > 0 && secondItems > 0) {
          break
        }
        await delay(500)
      }

      const readActivityText = async (win: BrowserWindow): Promise<string> =>
        (await win.webContents.executeJavaScript('document.body.innerText')) as string
      const wantedLabels = ['Abbonamento', 'Rinnovo', 'Regalo', 'Raid', 'Bit', 'Super Chat', 'Membro']
      const activityTextDeadline = Date.now() + 8000
      while (Date.now() < activityTextDeadline) {
        activityText = await readActivityText(activityWindow)
        activityText2 = await readActivityText(activityWindow2)
        if (
          wantedLabels.some((label) => activityText.includes(label)) &&
          wantedLabels.some((label) => activityText2.includes(label))
        ) {
          break
        }
        await delay(400)
      }
      activitySplitFilterOk =
        activityText2.includes('Super Chat') &&
        !activityText.includes('Super Chat') &&
        wantedLabels.some((label) => activityText.includes(label))

      // Riquadri degli eventi: spenti e riaccesi per la singola finestra del feed.
      const readActivityBox = async (): Promise<{ background: string; plain: boolean } | null> =>
        (await activityWindow.webContents.executeJavaScript(
          `(() => {
            const item = document.querySelector('.activity-item')
            const shell = document.querySelector('.overlay-shell')
            if (!item || !shell) return null
            return {
              background: getComputedStyle(item).backgroundColor,
              plain: shell.classList.contains('is-plain')
            }
          })()`
        )) as { background: string; plain: boolean } | null
      activityBoxDefault = await readActivityBox()
      await overlay.webContents.executeJavaScript(
        'window.api.updateActivitySettings(1, { appearance: { showMessageBackground: false } })'
      )
      await delay(600)
      activityBoxOff = await readActivityBox()
      await overlay.webContents.executeJavaScript(
        'window.api.updateActivitySettings(1, { appearance: { showMessageBackground: true } })'
      )
      await delay(600)
      activityBoxRestored = await readActivityBox()
      activityBackgroundOk =
        activityBoxDefault !== null &&
        !activityBoxDefault.plain &&
        activityBoxDefault.background === 'rgba(255, 255, 255, 0.07)' &&
        activityBoxOff !== null &&
        activityBoxOff.plain &&
        activityBoxOff.background === 'rgba(0, 0, 0, 0)' &&
        activityBoxRestored !== null &&
        !activityBoxRestored.plain &&
        activityBoxRestored.background === 'rgba(255, 255, 255, 0.07)'

      // Finestra normale del feed attività: frame nativo, niente comandi
      // finti, eventi in diretta e X che chiude solo quella finestra.
      const activityPopupToggle = (await overlay.webContents.executeJavaScript(
        'window.api.toggleActivityPopup(1)'
      )) as boolean
      await delay(1000)
      const activityPopup = windows.getActivityPopupWindow(1)
      if (activityPopup) {
        await waitForLoad(activityPopup)
        const feedPopupDeadline = Date.now() + 10000
        let feedPopupItems = 0
        while (Date.now() < feedPopupDeadline) {
          feedPopupItems = (await activityPopup.webContents.executeJavaScript(
            'document.querySelectorAll(".activity-item").length'
          )) as number
          if (feedPopupItems > 0) {
            break
          }
          await delay(400)
        }
        const feedPopupStyle = nativeWindowStyle(activityPopup)
        const feedPopupDom = (await activityPopup.webContents.executeJavaScript(
          `(() => {
            const shell = document.querySelector('.overlay-shell')
            if (!shell) return null
            const shellStyle = getComputedStyle(shell)
            return {
              bodyClass: document.body.className,
              hasHeader: document.querySelector('.overlay-header') !== null,
              hasToolbar: document.querySelector('.edit-toolbar') !== null,
              handles: document.querySelectorAll('.resize-handle').length,
              isPopup: shell.classList.contains('is-popup'),
              shellBorderWidth: shellStyle.borderTopWidth,
              shellBackground: shellStyle.backgroundColor,
              bodyBackground: getComputedStyle(document.body).backgroundColor,
              items: document.querySelectorAll('.activity-item').length
            }
          })()`
        )) as {
          bodyClass: string
          hasHeader: boolean
          hasToolbar: boolean
          handles: number
          isPopup: boolean
          shellBorderWidth: string
          shellBackground: string
          bodyBackground: string
          items: number
        } | null
        const feedPopupStates = (await overlay.webContents.executeJavaScript(
          'window.api.getPopupStates()'
        )) as {
          overlays: Array<{ id: number; visible: boolean }>
          activities: Array<{ id: number; visible: boolean }>
        }
        const feedPopupUrl = activityPopup.webContents.getURL()
        activityPopupCreated = activityPopupToggle && activityPopup.isVisible()
        activityPopupOk =
          activityPopupCreated &&
          hasNativeFrame(feedPopupStyle) &&
          activityPopup.isAlwaysOnTop() === false &&
          activityPopup.isResizable() === true &&
          activityPopup.isMinimizable() === true &&
          activityPopup.isMaximizable() === true &&
          activityPopup.getTitle() === `${APP_NAME} - Feed attività 1` &&
          feedPopupUrl.includes('window=popup') &&
          feedPopupUrl.includes('activity=1') &&
          isClickThrough(activityPopup) === false &&
          feedPopupDom !== null &&
          feedPopupDom.bodyClass.includes('popup-window') &&
          feedPopupDom.hasHeader === false &&
          feedPopupDom.hasToolbar === false &&
          feedPopupDom.handles === 0 &&
          feedPopupDom.isPopup === true &&
          feedPopupDom.shellBorderWidth === '0px' &&
          feedPopupDom.shellBackground === 'rgb(0, 0, 0)' &&
          feedPopupDom.bodyBackground === 'rgb(0, 0, 0)' &&
          feedPopupDom.items > 0 &&
          feedPopupStates.activities.find((state) => state.id === 1)?.visible === true
        activityPopupInfo = {
          title: activityPopup.getTitle(),
          url: feedPopupUrl,
          style: feedPopupStyle,
          dom: feedPopupDom,
          states: feedPopupStates
        }
        activityPopup.close()
        await delay(700)
        activityPopupOk =
          activityPopupOk &&
          windows.getActivityPopupWindow(1) === null &&
          windows.getActivityWindow(1) !== null
      }

      // Filtro: spegnendo i nuovi abbonamenti deve sparire solo quel tipo
      // nella finestra 1, senza toccare la finestra 2.
      await overlay.webContents.executeJavaScript(
        'window.api.updateActivitySettings(1, { events: { sub: false } })'
      )
      await delay(600)
      const activitySubAfterOff = (await activityWindow.webContents.executeJavaScript(
        'document.querySelectorAll(".activity-sub").length'
      )) as number
      const activityItemsAfterOff = (await activityWindow.webContents.executeJavaScript(
        'document.querySelectorAll(".activity-item").length'
      )) as number
      const secondItemsAfterOff = (await activityWindow2.webContents.executeJavaScript(
        'document.querySelectorAll(".activity-item").length'
      )) as number
      activityFilterOk =
        activitySubAfterOff === 0 && activityItemsAfterOff > 0 && secondItemsAfterOff > 0
      await overlay.webContents.executeJavaScript(
        'window.api.updateActivitySettings(1, { events: { sub: true } })'
      )

      // Massimo eventi a schermo, scelto per la singola finestra.
      await overlay.webContents.executeJavaScript(
        'window.api.updateActivitySettings(1, { maxEvents: 2 })'
      )
      await delay(600)
      const activityItemsCapped = (await activityWindow.webContents.executeJavaScript(
        'document.querySelectorAll(".activity-item").length'
      )) as number
      const activityMaxSetting = (await overlay.webContents.executeJavaScript(
        'window.api.getSettings().then((settings) => settings.activity.activities.find((slot) => slot.id === 1).maxEvents)'
      )) as number
      const activityOtherMax = (await overlay.webContents.executeJavaScript(
        'window.api.getSettings().then((settings) => settings.activity.activities.find((slot) => slot.id === 2).maxEvents)'
      )) as number
      activityMaxOk =
        activityItemsCapped <= 2 && activityMaxSetting === 2 && activityOtherMax === 5
      await overlay.webContents.executeJavaScript(
        'window.api.updateActivitySettings(1, { maxEvents: 5 })'
      )

      // Finestra nera: sfondo pieno e clic trattenuti; poi di nuovo trasparente.
      await overlay.webContents.executeJavaScript('window.api.setActivityMode(1, "window")')
      await delay(700)
      activityClickThroughWindow = isClickThrough(activityWindow)
      const activityMode = (await overlay.webContents.executeJavaScript(
        'window.api.getSettings().then((settings) => settings.activity.activities.find((slot) => slot.id === 1).mode)'
      )) as string
      const activityImage = await activityWindow.webContents.capturePage()
      writeFileSync(activityImagePath, activityImage.toPNG())
      activityCornerAlpha = pixelAlpha(activityImage, 2, 2)
      activityWindowModeOk =
        activityMode === 'window' &&
        activityClickThroughWindow === false &&
        activityCornerAlpha === 255

      await activityWindow.webContents.executeJavaScript(
        'document.querySelector(\'button[aria-label="Rendi trasparente"]\').click()'
      )
      await delay(700)
      const activityModeAfterEye = (await overlay.webContents.executeJavaScript(
        'window.api.getSettings().then((settings) => settings.activity.activities.find((slot) => slot.id === 1).mode)'
      )) as string
      const activityClickThroughAfterEye = isClickThrough(activityWindow)
      activityTransparentOk =
        activityModeAfterEye === 'transparent' && activityClickThroughAfterEye === true

      // Ctrl+Alt+E deve cambiare modalità insieme alle chat e a tutte le
      // finestre del feed.
      const activityEditOnSent = pressGlobalShortcut(0x45)
      await delay(900)
      const activityEditOnModes = (await overlay.webContents.executeJavaScript(
        'window.api.getSettings().then((settings) => settings.activity.activities.map((slot) => slot.mode).join(","))'
      )) as string
      activityEditOnOk =
        activityEditOnSent &&
        windows.getOverlayMode(1) === 'window' &&
        activityEditOnModes === 'window,window,window'

      const activityEditOffSent = pressGlobalShortcut(0x45)
      await delay(900)
      const activityEditOffModes = (await overlay.webContents.executeJavaScript(
        'window.api.getSettings().then((settings) => settings.activity.activities.map((slot) => slot.mode).join(","))'
      )) as string
      activityEditOffOk =
        activityEditOffSent &&
        windows.getOverlayMode(1) === 'transparent' &&
        activityEditOffModes === 'transparent,transparent,transparent'

      // Scorciatoia personalizzata: cambio, rifiuto dei doppioni e ripristino.
      const customShortcut = (await overlay.webContents.executeJavaScript(
        "window.api.setShortcut('activity', 'Control+Alt+F9')"
      )) as { activity?: { accelerator?: string; registered?: boolean } }
      activityCustomShortcutOk =
        customShortcut.activity?.accelerator === 'Control+Alt+F9' &&
        customShortcut.activity?.registered === true
      activityDuplicateShortcutRejected = (await overlay.webContents.executeJavaScript(
        "window.api.setShortcut('activity', 'Control+Alt+H').then(() => false).catch(() => true)"
      )) as boolean

      const activityHideSent = pressGlobalShortcut(0x78)
      await delay(700)
      activityHiddenByShortcut = activityHideSent ? windows.isActivityVisible() === false : null
      const activityShowSent = pressGlobalShortcut(0x78)
      await delay(700)
      activityShownByShortcut = activityShowSent ? windows.isActivityVisible() === true : null

      const resetStatus = (await overlay.webContents.executeJavaScript(
        'window.api.resetShortcuts()'
      )) as { activity?: { accelerator?: string; registered?: boolean } }
      activityShortcutResetOk =
        resetStatus.activity?.accelerator === 'Control+Alt+A' &&
        resetStatus.activity?.registered === true

      // Interfaccia del feed: disposizione, elenco delle finestre e linguette.
      await openSection('Feed attività')
      const activitySettingsText = (await settings.webContents.executeJavaScript(
        'document.body.innerText'
      )) as string
      const activitySettingsTabs = (await settings.webContents.executeJavaScript(
        'document.querySelectorAll(".segment[role=\\"tab\\"]").length'
      )) as number
      const activitySettingsImagePath = join(
        app.getPath('temp'),
        'streamchat-smoke-settings-activity-split.png'
      )
      writeFileSync(
        activitySettingsImagePath,
        (await settings.webContents.capturePage()).toPNG()
      )
      activitySettingsUiOk =
        containsText(activitySettingsText, 'Una per finestra') &&
        containsText(activitySettingsText, 'Finestre del feed') &&
        containsText(activitySettingsText, 'Tutte insieme') &&
        containsText(activitySettingsText, 'Riquadri degli eventi') &&
        activitySettingsTabs === 2

      // Le finestre del feed si possono togliere spostando le piattaforme.
      await overlay.webContents.executeJavaScript("window.api.setActivityPlatform('youtube', 1)")
      await delay(1000)
      activityWindow2Removed =
        windows.getActivityWindow(2) === null && windows.getActivityWindow(1) !== null

      // Fluidità: il feed si porta in fondo con uno scorrimento breve quando
      // arrivano eventi, gli eventi entrano con l'animazione activity-in e le
      // sezioni delle impostazioni con panel-in. La finestra viene rimpicciolita
      // per avere di sicuro una barra di scorrimento.
      if (windows.getActivityWindow(1) !== null) {
        const originalActivityBounds = windows.getActivityBounds(1)
        windows.setActivityBounds(1, {
          x: originalActivityBounds.x ?? 100,
          y: originalActivityBounds.y ?? 100,
          width: 380,
          height: 200
        })
        await delay(400)
        const now = Date.now()
        for (let index = 0; index < 5; index += 1) {
          windows.sendToActivities(IPC.activityEvent, {
            id: `smoke-smooth-${now}-${index}`,
            platform: 'twitch',
            kind: 'bits',
            author: 'ProvaFluidita',
            text: `Evento di prova fluidità ${index + 1}`,
            amount: 100,
            timestamp: now - (5 - index) * 100
          })
        }
        await delay(900)
        const activitySmooth = (await activityWindow.webContents.executeJavaScript(
          `(() => {
            const list = document.querySelector('.activity-list')
            const items = Array.from(document.querySelectorAll('.activity-item'))
            if (!list || items.length === 0) return null
            const last = items[items.length - 1]
            return {
              count: items.length,
              scrollHeight: list.scrollHeight,
              clientHeight: list.clientHeight,
              scrollTop: list.scrollTop,
              atBottom:
                list.scrollHeight > list.clientHeight &&
                list.scrollHeight - list.scrollTop - list.clientHeight <= 2,
              animationName: getComputedStyle(last).animationName,
              animationDuration: getComputedStyle(last).animationDuration,
              hasTest: items.some((item) =>
                item.innerText.includes('Evento di prova fluidità')
              )
            }
          })()`
        )) as {
          count: number
          scrollHeight: number
          clientHeight: number
          scrollTop: number
          atBottom: boolean
          animationName: string
          animationDuration: string
          hasTest: boolean
        } | null
        const messageAnimation = (await overlay.webContents.executeJavaScript(
          `(() => {
            const item = document.querySelector('.message')
            return item ? getComputedStyle(item).animationName : null
          })()`
        )) as string | null
        const panelAnimation = (await settings.webContents.executeJavaScript(
          `(() => {
            const panel = document.querySelector('.settings-page > .panel')
            return panel ? getComputedStyle(panel).animationName : null
          })()`
        )) as string | null
        windows.setActivityBounds(1, originalActivityBounds)
        await delay(300)
        smoothnessInfo = {
          activity: activitySmooth,
          messageAnimation,
          panelAnimation,
          reducedMotion: (await activityWindow.webContents.executeJavaScript(
            "window.matchMedia('(prefers-reduced-motion: reduce)').matches"
          )) as boolean
        }
        smoothnessOk =
          activitySmooth !== null &&
          activitySmooth.count >= 5 &&
          activitySmooth.atBottom &&
          activitySmooth.animationName === 'activity-in' &&
          activitySmooth.animationDuration === '0.32s' &&
          activitySmooth.hasTest &&
          messageAnimation === 'message-in' &&
          panelAnimation === 'panel-in'
      }
    }

    await overlay.webContents.executeJavaScript('window.api.setActivityEnabled(false)')
    await delay(700)
    const activityWindowRemoved =
      windows.getActivityWindows().length === 0 && windows.getActivityWindow() === null

    await overlay.webContents.executeJavaScript("window.api.setPlatformOverlay('tiktok', 1)")
    await delay(1200)

    let loginItemEnabled = false
    let loginItemRestored = false
    if (app.isPackaged) {
      // L'interruttore sta in *Generali*: nell'app installata la sezione
      // attiva può essere un'altra, quindi la riapriamo prima del clic.
      await openSection('Generali')
      const clickLoginToggle = (): Promise<boolean> =>
        settings.webContents.executeJavaScript(
          `(() => {
            const button = document.querySelector('button[aria-label="Avvia con Windows"]')
            if (!button) return false
            button.click()
            return true
          })()`
        ) as Promise<boolean>
      await clickLoginToggle()
      await delay(700)
      loginItemEnabled = app.getLoginItemSettings().openAtLogin
      await clickLoginToggle()
      await delay(700)
      loginItemRestored = app.getLoginItemSettings().openAtLogin === false
    }

    let tiktokLiveTest: {
      attempted: boolean
      channel: string | null
      live: boolean
      message: string | null
      status: unknown
    } = { attempted: false, channel: null, live: false, message: null, status: null }
    if (process.env.SMOKE_TIKTOK_LIVE === '1') {
      const channel = process.env.SMOKE_TIKTOK_LIVE_CHANNEL || 'tv_asahi_news'
      tiktokLiveTest.attempted = true
      tiktokLiveTest.channel = channel
      tiktokLiveTest.status = await overlay.webContents.executeJavaScript(
        `window.api.setTikTokUsername(${JSON.stringify(channel)})`
      )
      tiktokLiveTest.status = await overlay.webContents.executeJavaScript(
        'window.api.connectTikTok()'
      )

      const deadline = Date.now() + 90000
      while (Date.now() < deadline) {
        const found = (await overlay.webContents.executeJavaScript(
          `(() => {
            const logo = document.querySelector('.message .platform-logo[data-platform="tiktok"]')
            const message = logo ? logo.closest('.message') : null
            return message ? message.innerText : null
          })()`
        )) as string | null
        if (found) {
          tiktokLiveTest.message = found
          break
        }
        await delay(2000)
      }
      tiktokLiveTest.live = tiktokLiveTest.message !== null
      tiktokLiveTest.status = await overlay.webContents.executeJavaScript(
        'window.api.getTikTokStatus()'
      )
    }

    let twitchEmotesTest: {
      attempted: boolean
      channelId: string | null
      count: number
    } = { attempted: false, channelId: null, count: 0 }
    if (process.env.SMOKE_TWITCH_EMOTES === '1') {
      const channelId = process.env.SMOKE_TWITCH_EMOTES_CHANNEL_ID || '21681549'
      twitchEmotesTest = { attempted: true, channelId, count: 0 }
      const emotes = await fetchTwitchEmotes(channelId)
      twitchEmotesTest.count = emotes.size
    }

    let twitchLiveTest: {
      attempted: boolean
      channel: string | null
      message: string | null
      emote: string | null
      nativeEmote: string | null
      status: unknown
    } = {
      attempted: false,
      channel: null,
      message: null,
      emote: null,
      nativeEmote: null,
      status: null
    }
    if (process.env.SMOKE_TWITCH_LIVE === '1') {
      const channel = process.env.SMOKE_TWITCH_LIVE_CHANNEL || 'montanablack88'
      twitchLiveTest.attempted = true
      twitchLiveTest.channel = channel
      await overlay.webContents.executeJavaScript(
        `window.api.setTwitchChannel(${JSON.stringify(channel)})`
      )
      await overlay.webContents.executeJavaScript('window.api.connectTwitch()')

      const deadline = Date.now() + 90000
      while (Date.now() < deadline) {
        const found = (await overlay.webContents.executeJavaScript(
          `(() => {
            const logo = document.querySelector('.message .platform-logo[data-platform="twitch"]')
            const message = logo ? logo.closest('.message') : null
            if (!message) return null
            const images = Array.from(message.querySelectorAll('img.emote'))
              .map((image) => image.getAttribute('src'))
              .filter((src) => typeof src === 'string')
            return { text: message.innerText, emotes: images }
          })()`
        )) as { text: string; emotes: string[] } | null
        if (found) {
          twitchLiveTest.message = found.text
          const native = found.emotes.find((src) => src.includes('jtvnw'))
          if (native) {
            twitchLiveTest.nativeEmote = native
          }
          const thirdParty = found.emotes.find((src) =>
            /7tv|betterttv|frankerfacez/.test(src)
          )
          if (thirdParty) {
            twitchLiveTest.emote = thirdParty
            break
          }
        }
        await delay(2000)
      }
      twitchLiveTest.status = await overlay.webContents.executeJavaScript(
        'window.api.getTwitchStatus()'
      )
    }

    let youtubeMultiTest: {
      attempted: boolean
      sources: string[]
      found: Record<string, string>
      status: unknown
    } = { attempted: false, sources: [], found: {}, status: null }
    if (process.env.SMOKE_YOUTUBE_MULTI === '1') {
      const raw =
        process.env.SMOKE_YOUTUBE_MULTI_URLS ||
        'https://www.youtube.com/watch?v=4t4AQ15yj1M\nhttps://www.youtube.com/watch?v=53SxFKpbKDE'
      const sources = normalizeYouTubeSources(raw)
      youtubeMultiTest.attempted = true
      youtubeMultiTest.sources = sources
      await overlay.webContents.executeJavaScript(
        `window.api.setYouTubeChannel(${JSON.stringify(sources.join('\n'))})`
      )
      await overlay.webContents.executeJavaScript('window.api.connectYouTube()')

      const deadline = Date.now() + 120000
      while (Date.now() < deadline) {
        const found = (await overlay.webContents.executeJavaScript(
          `Array.from(document.querySelectorAll('.message[data-source]')).map((node) => ({
            source: node.getAttribute('data-source'),
            text: node.innerText
          }))`
        )) as Array<{ source: string | null; text: string }>
        for (const item of found) {
          if (item.source && sources.includes(item.source)) {
            youtubeMultiTest.found[item.source] = item.text
          }
        }
        if (Object.keys(youtubeMultiTest.found).length >= sources.length) {
          break
        }
        await delay(3000)
      }
      youtubeMultiTest.status = await overlay.webContents.executeJavaScript(
        'window.api.getYouTubeStatus()'
      )
    }

    let youtubeChannelTest: {
      attempted: boolean
      channel: string
      foundSources: string[]
      expectedMinimum: number
      ok: boolean
      status: unknown
    } = {
      attempted: false,
      channel: '',
      foundSources: [],
      expectedMinimum: 0,
      ok: false,
      status: null
    }
    if (process.env.SMOKE_YOUTUBE_CHANNEL) {
      const channel = normalizeYouTubeSources(process.env.SMOKE_YOUTUBE_CHANNEL)[0] ?? ''
      const expectedMinimum = Number(process.env.SMOKE_YOUTUBE_CHANNEL_MIN ?? '2')
      youtubeChannelTest.attempted = true
      youtubeChannelTest.channel = channel
      youtubeChannelTest.expectedMinimum = expectedMinimum

      await overlay.webContents.executeJavaScript(
        `window.api.setYouTubeChannel(${JSON.stringify(channel)})`
      )
      await overlay.webContents.executeJavaScript('window.api.connectYouTube()')
      // Attende la rimozione dei messaggi delle prove precedenti.
      await delay(2500)

      const found = new Set<string>()
      const deadline = Date.now() + 150000
      while (Date.now() < deadline) {
        const sources = (await overlay.webContents.executeJavaScript(
          `Array.from(document.querySelectorAll('.message[data-source]')).map((node) =>
            node.getAttribute('data-source'))`
        )) as Array<string | null>
        for (const source of sources) {
          if (source && source.includes('/watch?v=')) {
            found.add(source)
          }
        }
        if (found.size >= expectedMinimum) {
          break
        }
        await delay(3000)
      }
      youtubeChannelTest.foundSources = [...found]
      youtubeChannelTest.ok = found.size >= expectedMinimum
      youtubeChannelTest.status = await overlay.webContents.executeJavaScript(
        'window.api.getYouTubeStatus()'
      )
    }

    const result = {
      ok:
        typeof overlayText === 'string' &&
        containsText(overlayText, APP_NAME) &&
        identityOk &&
        platformLogos.includes('twitch') &&
        platformLogos.includes('youtube') &&
        platformLogos.includes('tiktok') &&
        demoSharedIcons > 0 &&
        emoteMapping.ok &&
        youtubeSourcesOk &&
        sharedChatOk &&
        apiType === 'object' &&
        shortcutsRegistered &&
        initialTransparent === true &&
        startTransparentOk === true &&
        clickThroughInitial === true &&
        editModeOn === true &&
        handleCount === 8 &&
        editingClass === true &&
        windowBackground === 'rgb(0, 0, 0)' &&
        windowModeCornerAlpha === 255 &&
        editVisualOk &&
        modeAfterEnter === 'window' &&
        clickThroughEditing === false &&
        dragResizeApplied &&
        eyeMakesTransparent &&
        clickThroughAfterEye === true &&
        transparentCornerAlpha === 0 &&
        modeAfterEye === 'transparent' &&
        hiddenByClick &&
        shownAgain &&
        contentProtectedOn &&
        contentProtectedOff &&
        computed?.fontSize === '20px' &&
        computed.background.includes('0.7') &&
        oldestGone &&
        expiry.allRecent &&
        neverExpires === true &&
        messageBackgroundOk &&
        largeFontOk &&
        editModeOff &&
        handlesAfter === 0 &&
        clickThroughAfter === true &&
        shortcutSentOn &&
        shortcutToggleOn &&
        shortcutSentOff &&
        shortcutToggleOff &&
        shortcutHideSent &&
        hiddenByShortcut &&
        shortcutShowSent &&
        shownByShortcut &&
        shortcutSettingsSent &&
        settingsOpenedByShortcut &&
        resizeApplied &&
        resizeRestored &&
        multiWindowCreated &&
        multiPlatformsOk &&
        multiFilteringOk &&
        singleHideOk &&
        singleShowOk &&
        multiWindowRemoved &&
        multiRestoredOk &&
        popupOk &&
        settingsMultiOk &&
        settingsUiOk &&
        appleStyleOk &&
        updateOk &&
        updateSectionOk &&
        diagnosticsOk &&
        onboardingOk &&
        guideSectionOk &&
        activityParserOk &&
        activityPlatformsOk &&
        activitySplitOk &&
        activitySplitFilterOk &&
        activityPopupCreated &&
        activityPopupOk &&
        activityItems > 0 &&
        containsText(activityText, 'Feed attività') &&
        ['Abbonamento', 'Rinnovo', 'Regalo', 'Raid', 'Bit', 'Super Chat', 'Membro'].some(
          (label) => containsText(activityText, label)
        ) &&
        activityFilterOk &&
        activityBackgroundOk &&
        activityMaxOk &&
        activityWindowModeOk &&
        activityTransparentOk &&
        activityEditOnOk &&
        activityEditOffOk &&
        activityCustomShortcutOk &&
        activityDuplicateShortcutRejected &&
        activityShortcutResetOk &&
        activityHiddenByShortcut === true &&
        activityShownByShortcut === true &&
        activityWindow2Removed &&
        activityWindowRemoved &&
        activitySettingsUiOk &&
        smoothnessOk &&
        typeof settingsAllText === 'string' &&
        [
          'Aspetto',
          'Aspetto della chat',
          'Ripristina predefinite',
          'Finestre della chat',
          'Feed attività',
          'Mostra in',
          'Edit Mode',
          'Apri Finestra',
          'Scorciatoie globali',
          'Nascondi dalla cattura schermo',
          'Overlay trasparenti all’avvio',
          'Lingua dell’interfaccia',
          'Italiano',
          'Aggiornamenti',
          'Stato degli aggiornamenti',
          'Cerca aggiornamenti',
          'Diagnostica',
          'Copia diagnostica',
          'Apri cartella log',
          'Twitch',
          'Icona del canale di origine',
          'Messaggi sempre visibili',
          'Riquadri dei messaggi',
          'YouTube',
          'TikTok'
        ].every((label) => containsText(settingsAllText, label)) &&
        twitchStatus.state === 'disconnected' &&
        twitchInvalidRejected &&
        youtubeStatus.state === 'disconnected' &&
        youtubeInvalidRejected &&
        tiktokStatus.state === 'disconnected' &&
        tiktokInvalidRejected &&
        (process.env.SMOKE_TIKTOK_LIVE === '1' ? tiktokLiveTest.live : true) &&
        (process.env.SMOKE_TWITCH_EMOTES === '1' ? twitchEmotesTest.count > 0 : true) &&
        (process.env.SMOKE_TWITCH_LIVE === '1' ? twitchLiveTest.emote !== null : true) &&
        (process.env.SMOKE_YOUTUBE_MULTI === '1'
          ? youtubeMultiTest.sources.length > 0 &&
            Object.keys(youtubeMultiTest.found).length >= youtubeMultiTest.sources.length
          : true) &&
        (process.env.SMOKE_YOUTUBE_CHANNEL ? youtubeChannelTest.ok : true) &&
        (app.isPackaged ? loginItemEnabled && loginItemRestored : true),
      overlayText,
      settingsText,
      settingsAllText,
      identity: {
        brandName,
        appIconSize,
        trayIconSize,
        overlayTitle
      },
      identityOk,
      settingsUiOk,
      appleStyle,
      appleStyleOk,
      settingsNavCount,
      updateOk,
      updateSectionOk,
      diagnosticsOk,
      diagnosticsImagePath,
      onboardingOk,
      onboardingSteps: onboardingStepCount,
      onboardingTitles,
      onboardingImagePath,
      onboardingControlsImagePath,
      guideSectionOk,
      onboardingSaved,
      updateState,
      settingsTheme,
      settingsPreview: settingsPerOverlayAppearance,
      settingsSectionShots,
      lightSettingsImagePath,
      apiType,
      platformLogos,
      demoSharedIcons,
      emoteMapping,
      youtubeSourcesTest,
      youtubeSourcesOk,
      sharedChatMapping,
      sharedChatOk,
      activityParser: {
        sub: activitySub,
        resub: activityResub,
        gift: activityGift,
        raid: activityRaid,
        bits: activityBits
      },
      activityParserOk,
      activityPlatforms: {
        youtubeSuperChat,
        youtubeMember,
        youtubeMemberGift,
        tiktokGift,
        tiktokCombo,
        tiktokGiftEnd,
        tiktokSub
      },
      activityPlatformsOk,
      twitchStatus,
      twitchInvalidRejected,
      youtubeStatus,
      youtubeInvalidRejected,
      tiktokStatus,
      tiktokInvalidRejected,
      tiktokLiveTest,
      twitchEmotesTest,
      twitchLiveTest,
      youtubeMultiTest,
      youtubeChannelTest,
      imagePath,
      editImagePath,
      settingsImagePath,
      title: overlay.getTitle(),
      url: overlay.webContents.getURL(),
      settingsUrl: settings.webContents.getURL(),
      shortcutsStatus,
      shortcutsRegistered,
      initialTransparent,
      startTransparentOk,
      clickThroughInitial,
      editModeOn,
      handleCount,
      editingClass,
      windowBackground,
      windowModeCornerAlpha,
      editVisual,
      editVisualOk,
      modeAfterEnter,
      clickThroughEditing,
      editSizeText,
      dragResizeApplied,
      dragResult,
      eyeMakesTransparent,
      clickThroughAfterEye,
      transparentCornerAlpha,
      transparentImagePath,
      modeAfterEye,
      hiddenByClick,
      shownAgain,
      contentProtectedOn,
      contentProtectedOff,
      computed,
      oldestGone,
      expiry,
      neverExpires,
      messageBackgroundOk,
      messageBoxDefault,
      messageBoxOff,
      largeText,
      largeFontOk,
      largeImagePath,
      editModeOff,
      handlesAfter,
      clickThroughAfter,
      shortcutSentOn,
      shortcutToggleOn,
      shortcutSentOff,
      shortcutToggleOff,
      shortcutHideSent,
      hiddenByShortcut,
      shortcutShowSent,
      shownByShortcut,
      shortcutSettingsSent,
      settingsOpenedByShortcut,
      resizeApplied,
      resizeRestored,
      multiWindowCreated,
      multiPlatformsOk,
      multiFilteringOk,
      multiOverlay1TikTok,
      multiOverlay2TikTok,
      singleHideOk,
      singleShowOk,
      multiWindowRemoved,
      multiRestoredOk,
      popupOk,
      popupInfo,
      popupImagePath,
      settingsMultiOk,
      settingsPopupOk,
      settingsPopupToggle,
      activityWindowsCreated,
      activitySplitOk,
      activitySplitFilterOk,
      activityPopupCreated,
      activityPopupOk,
      activityPopupInfo,
      activityItems,
      activityText,
      activityText2,
      activityFilterOk,
      activityBackgroundOk,
      activityBoxDefault,
      activityBoxOff,
      activityMaxOk,
      activityWindowModeOk,
      activityTransparentOk,
      activityEditOnOk,
      activityEditOffOk,
      activityCustomShortcutOk,
      activityDuplicateShortcutRejected,
      activityShortcutResetOk,
      activityCornerAlpha,
      activityClickThroughWindow,
      activityHiddenByShortcut,
      activityShownByShortcut,
      activityWindow2Removed,
      activityWindowRemoved,
      activitySettingsUiOk,
      smoothness: smoothnessInfo,
      smoothnessOk,
      activityImagePath,
      settingsOverlayRows,
      settingsAppearanceTabs,
      settingsSecondTabActive,
      settingsModeToggle,
      settingsPerOverlayAppearance,
      loginItemEnabled,
      loginItemRestored
    }

    writeFileSync(resultPath, JSON.stringify(result, null, 2), 'utf8')
    console.log('SMOKE_RESULT', resultPath)
  } catch (error) {
    writeFileSync(
      resultPath,
      JSON.stringify(
        {
          ok: false,
          error: error instanceof Error ? error.stack ?? error.message : String(error)
        },
        null,
        2
      ),
      'utf8'
    )
    console.error('SMOKE_ERROR', error)
  } finally {
    windows.quit()
  }
}
