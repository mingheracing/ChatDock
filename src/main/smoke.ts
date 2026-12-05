import { app } from 'electron'
import type { BrowserWindow } from 'electron'
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { ShortcutManager } from './shortcuts'
import type { WindowManager } from './windows'

const delay = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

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

function pressGlobalShortcut(keyCode: number): boolean {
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
[StreamChatKeyProbe]::keybd_event(${keyCode}, 0, 0, [UIntPtr]::Zero)
Start-Sleep -Milliseconds 90
[StreamChatKeyProbe]::keybd_event(${keyCode}, 0, 2, [UIntPtr]::Zero)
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

export async function runSmokeTest(
  windows: WindowManager,
  shortcuts: ShortcutManager
): Promise<void> {
  if (process.env.SMOKE_TEST !== '1') {
    return
  }

  const resultPath = join(app.getPath('temp'), 'streamchat-smoke.json')
  const imagePath = join(app.getPath('temp'), 'streamchat-smoke.png')
  const editImagePath = join(app.getPath('temp'), 'streamchat-smoke-edit.png')
  const settingsImagePath = join(app.getPath('temp'), 'streamchat-smoke-settings.png')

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
    const platformLogos = (await overlay.webContents.executeJavaScript(
      'Array.from(document.querySelectorAll(".platform-logo")).map((node) => node.getAttribute("data-platform"))'
    )) as string[]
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

    const initialEditMode = windows.getEditMode()
    const clickThroughInitial = isClickThrough(overlay)

    await overlay.webContents.executeJavaScript('window.api.setEditMode(true)')
    await delay(600)
    const editModeOn = windows.getEditMode()
    const handleCount = (await overlay.webContents.executeJavaScript(
      'document.querySelectorAll(".resize-handle").length'
    )) as number
    const editingClass = (await overlay.webContents.executeJavaScript(
      'document.querySelector(".overlay-shell").classList.contains("is-editing")'
    )) as boolean
    const clickThroughEditing = isClickThrough(overlay)
    const editSizeText = (await overlay.webContents.executeJavaScript(
      'document.querySelector(".edit-size")?.textContent ?? null'
    )) as string | null
    const editImage = await overlay.webContents.capturePage()
    writeFileSync(editImagePath, editImage.toPNG())

    const dragStart = windows.getOverlayBounds()
    const dragResult = (await overlay.webContents.executeJavaScript(
      `(async () => {
        const handle = document.querySelector('.resize-se')
        if (!handle) return null
        const start = await window.api.getOverlayBounds()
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
        return await window.api.getOverlayBounds()
      })()`
    )) as { width: number; height: number } | null
    const dragResizeApplied =
      dragResult !== null &&
      dragResult.width === dragStart.width + 50 &&
      dragResult.height === dragStart.height + 50

    await overlay.webContents.executeJavaScript(
      'document.querySelector(\'button[aria-label="Nascondi overlay"]\').click()'
    )
    await delay(400)
    const hiddenByClick = windows.isOverlayVisible() === false
    windows.showOverlay()
    await delay(400)
    const shownAgain = windows.isOverlayVisible() === true

    await overlay.webContents.executeJavaScript('window.api.setExcludeFromCapture(true)')
    await delay(400)
    const contentProtectedOn = overlay.isContentProtected()
    await overlay.webContents.executeJavaScript('window.api.setExcludeFromCapture(false)')
    await delay(400)
    const contentProtectedOff = overlay.isContentProtected() === false

    await overlay.webContents.executeJavaScript(
      'window.api.updateAppearance({ fontSize: 20, backgroundOpacity: 70, messageDurationSeconds: 10 })'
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

    await overlay.webContents.executeJavaScript(
      'window.api.updateAppearance({ fontSize: 16, backgroundOpacity: 45, messageDurationSeconds: 60 })'
    )
    await delay(400)

    await overlay.webContents.executeJavaScript('window.api.setEditMode(false)')
    await delay(600)
    const editModeOff = windows.getEditMode() === false
    const handlesAfter = (await overlay.webContents.executeJavaScript(
      'document.querySelectorAll(".resize-handle").length'
    )) as number
    const clickThroughAfter = isClickThrough(overlay)

    const shortcutSentOn = pressGlobalShortcut(0x45)
    await delay(700)
    const shortcutToggleOn = windows.getEditMode() === true
    const shortcutSentOff = pressGlobalShortcut(0x45)
    await delay(700)
    const shortcutToggleOff = windows.getEditMode() === false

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
      'window.api.setOverlayBounds({ width: 500, height: 700 })'
    )
    await delay(600)
    const resized = windows.getOverlayBounds()
    const resizeApplied = resized.width === 500 && resized.height === 700
    await overlay.webContents.executeJavaScript(
      'window.api.setOverlayBounds({ width: 420, height: 600 })'
    )
    await delay(500)
    const restored = windows.getOverlayBounds()
    const resizeRestored = restored.width === 420 && restored.height === 600

    const settings = windows.getSettingsWindow() ?? windows.openSettings()
    await waitForLoad(settings)
    await delay(700)
    const settingsText = (await settings.webContents.executeJavaScript(
      'document.body.innerText'
    )) as string
    const settingsImage = await settings.webContents.capturePage()
    writeFileSync(settingsImagePath, settingsImage.toPNG())

    let loginItemEnabled = false
    let loginItemRestored = false
    if (app.isPackaged) {
      const clickLoginToggle = (): Promise<unknown> =>
        settings.webContents.executeJavaScript(
          'document.querySelector(\'button[aria-label="Avvia con Windows"]\').click()'
        )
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

    const result = {
      ok:
        typeof overlayText === 'string' &&
        overlayText.includes('Chat Unificata') &&
        platformLogos.includes('twitch') &&
        platformLogos.includes('youtube') &&
        platformLogos.includes('tiktok') &&
        apiType === 'object' &&
        shortcutsRegistered &&
        initialEditMode === false &&
        clickThroughInitial === true &&
        editModeOn === true &&
        handleCount === 8 &&
        editingClass === true &&
        clickThroughEditing === false &&
        dragResizeApplied &&
        hiddenByClick &&
        shownAgain &&
        contentProtectedOn &&
        contentProtectedOff &&
        computed?.fontSize === '20px' &&
        computed.background.includes('0.7') &&
        oldestGone &&
        expiry.allRecent &&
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
        typeof settingsText === 'string' &&
        settingsText.includes('Aspetto') &&
        settingsText.includes('Scorciatoie globali') &&
        settingsText.includes('Nascondi dalla cattura schermo') &&
        settingsText.includes('Twitch') &&
        settingsText.includes('Canale Twitch') &&
        settingsText.includes('YouTube') &&
        settingsText.includes('Canale YouTube') &&
        settingsText.includes('TikTok') &&
        settingsText.includes('Username TikTok') &&
        twitchStatus.state === 'disconnected' &&
        twitchInvalidRejected &&
        youtubeStatus.state === 'disconnected' &&
        youtubeInvalidRejected &&
        tiktokStatus.state === 'disconnected' &&
        tiktokInvalidRejected &&
        (process.env.SMOKE_TIKTOK_LIVE === '1' ? tiktokLiveTest.live : true) &&
        (app.isPackaged ? loginItemEnabled && loginItemRestored : true),
      overlayText,
      settingsText,
      apiType,
      platformLogos,
      twitchStatus,
      twitchInvalidRejected,
      youtubeStatus,
      youtubeInvalidRejected,
      tiktokStatus,
      tiktokInvalidRejected,
      tiktokLiveTest,
      imagePath,
      editImagePath,
      settingsImagePath,
      title: overlay.getTitle(),
      url: overlay.webContents.getURL(),
      settingsUrl: settings.webContents.getURL(),
      shortcutsStatus,
      shortcutsRegistered,
      initialEditMode,
      clickThroughInitial,
      editModeOn,
      handleCount,
      editingClass,
      clickThroughEditing,
      editSizeText,
      dragResizeApplied,
      dragResult,
      hiddenByClick,
      shownAgain,
      contentProtectedOn,
      contentProtectedOff,
      computed,
      oldestGone,
      expiry,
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
