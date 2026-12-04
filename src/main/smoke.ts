import { app } from 'electron'
import type { BrowserWindow } from 'electron'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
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

    function onFail(
      _event: Electron.Event,
      code: number,
      description: string
    ): void {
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

export async function runSmokeTest(windows: WindowManager): Promise<void> {
  if (process.env.SMOKE_TEST !== '1') {
    return
  }

  const resultPath = join(app.getPath('temp'), 'streamchat-smoke.json')
  const imagePath = join(app.getPath('temp'), 'streamchat-smoke.png')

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
    const image = await overlay.webContents.capturePage()
    writeFileSync(imagePath, image.toPNG())

    await overlay.webContents.executeJavaScript(
      'document.querySelector(\'button[aria-label="Nascondi overlay"]\').click()'
    )
    await delay(400)
    const hiddenByClick = windows.isOverlayVisible() === false
    windows.showOverlay()
    await delay(400)
    const shownAgain = windows.isOverlayVisible() === true

    const settings = windows.openSettings()
    await waitForLoad(settings)
    await delay(700)
    const settingsText = (await settings.webContents.executeJavaScript(
      'document.body.innerText'
    )) as string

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

    const result = {
      ok:
        typeof overlayText === 'string' &&
        overlayText.includes('Chat Unificata') &&
        overlayText.includes('Twitch') &&
        overlayText.includes('YouTube') &&
        overlayText.includes('TikTok') &&
        apiType === 'object' &&
        typeof settingsText === 'string' &&
        settingsText.includes('Impostazioni') &&
        hiddenByClick &&
        shownAgain &&
        (app.isPackaged ? loginItemEnabled && loginItemRestored : true),
      overlayText,
      settingsText,
      apiType,
      imagePath,
      title: overlay.getTitle(),
      url: overlay.webContents.getURL(),
      settingsUrl: settings.webContents.getURL(),
      hiddenByClick,
      shownAgain,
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
