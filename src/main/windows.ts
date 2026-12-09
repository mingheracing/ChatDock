import { app, BrowserWindow, screen } from 'electron'
import { join } from 'node:path'
import { IPC } from '../shared/constants'
import type { AppSettings, OverlayBounds } from '../shared/types'
import type { ConfigStore } from './config'
import { resourcePath } from './paths'

type WindowType = 'overlay' | 'settings'

const DEFAULT_WIDTH = 420
const DEFAULT_HEIGHT = 600
const MIN_WIDTH = 280
const MIN_HEIGHT = 220
const MAX_WIDTH = 1000
const MAX_HEIGHT = 1400
const MIN_VISIBLE = 80

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

function finiteNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

export class WindowManager {
  private overlayWindow: BrowserWindow | null = null
  private settingsWindow: BrowserWindow | null = null
  private moveTimer: ReturnType<typeof setTimeout> | null = null
  private editMode = false
  private quitting = false

  constructor(
    private readonly config: ConfigStore,
    private readonly onBoundsChanged?: () => void
  ) {
    this.editMode = this.config.get().overlayMode === 'window'
  }

  createOverlay(): BrowserWindow {
    if (this.overlayWindow && !this.overlayWindow.isDestroyed()) {
      this.showOverlay()
      return this.overlayWindow
    }

    const bounds = this.resolveOverlayBounds()
    const win = new BrowserWindow({
      x: bounds.x,
      y: bounds.y,
      width: bounds.width,
      height: bounds.height,
      title: 'Chat Unificata',
      icon: resourcePath('icon.png'),
      frame: false,
      transparent: true,
      backgroundColor: '#00000000',
      hasShadow: false,
      resizable: false,
      movable: true,
      minimizable: false,
      maximizable: false,
      fullscreenable: false,
      skipTaskbar: true,
      alwaysOnTop: true,
      show: false,
      webPreferences: {
        preload: join(__dirname, '../preload/index.js'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        webSecurity: true,
        allowRunningInsecureContent: false,
        webviewTag: false,
        navigateOnDragDrop: false,
        backgroundThrottling: false,
        spellcheck: false,
        devTools: true
      }
    })

    this.overlayWindow = win
    win.setAlwaysOnTop(true, 'screen-saver')
    win.setMenuBarVisibility(false)
    win.setSkipTaskbar(true)
    win.setMinimizable(false)
    win.setMaximizable(false)
    win.setFullScreenable(false)

    win.once('ready-to-show', () => {
      if (this.quitting) {
        return
      }
      this.applyOverlayMode()
      // All'avvio non rubare il focus: la finestra compare comunque nella
      // barra delle applicazioni quando è in modalità finestra.
      win.showInactive()
    })

    win.on('moved', () => {
      this.scheduleBoundsSave()
    })

    win.on('resize', () => {
      this.scheduleBoundsSave()
    })

    win.on('close', (event) => {
      if (!this.quitting) {
        event.preventDefault()
        win.hide()
      }
    })

    win.on('closed', () => {
      if (this.overlayWindow === win) {
        this.overlayWindow = null
      }
    })

    win.webContents.on('did-fail-load', (_event, code, description, url) => {
      console.error(`Overlay: caricamento fallito (${code}) ${description} — ${url}`)
    })

    win.webContents.on('render-process-gone', (_event, details) => {
      console.error('Overlay: processo di rendering terminato.', details)
    })

    win.webContents.on('preload-error', (_event, preloadPath, error) => {
      console.error('Overlay: errore nel preload.', preloadPath, error)
    })

    this.loadWindow(win, 'overlay')
    return win
  }

  createSettings(): BrowserWindow {
    if (this.settingsWindow && !this.settingsWindow.isDestroyed()) {
      this.settingsWindow.show()
      this.settingsWindow.focus()
      return this.settingsWindow
    }

    const win = new BrowserWindow({
      width: 780,
      height: 760,
      minWidth: 680,
      minHeight: 560,
      title: 'Impostazioni — Chat Unificata',
      icon: resourcePath('icon.png'),
      backgroundColor: '#0d0d14',
      autoHideMenuBar: true,
      show: false,
      webPreferences: {
        preload: join(__dirname, '../preload/index.js'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        webSecurity: true,
        allowRunningInsecureContent: false,
        webviewTag: false,
        navigateOnDragDrop: false,
        spellcheck: false,
        devTools: true
      }
    })

    this.settingsWindow = win
    win.setMenuBarVisibility(false)

    win.once('ready-to-show', () => {
      if (!this.quitting) {
        win.show()
      }
    })

    win.on('close', (event) => {
      if (!this.quitting) {
        event.preventDefault()
        win.hide()
      }
    })

    win.on('closed', () => {
      if (this.settingsWindow === win) {
        this.settingsWindow = null
      }
    })

    win.webContents.on('did-fail-load', (_event, code, description, url) => {
      console.error(`Impostazioni: caricamento fallito (${code}) ${description} — ${url}`)
    })

    win.webContents.on('render-process-gone', (_event, details) => {
      console.error('Impostazioni: processo di rendering terminato.', details)
    })

    win.webContents.on('preload-error', (_event, preloadPath, error) => {
      console.error('Impostazioni: errore nel preload.', preloadPath, error)
    })

    this.loadWindow(win, 'settings')
    return win
  }

  showOverlay(): void {
    const win =
      this.overlayWindow && !this.overlayWindow.isDestroyed()
        ? this.overlayWindow
        : this.createOverlay()

    this.applyOverlayMode()
    if (this.editMode) {
      win.show()
      win.focus()
    } else {
      win.showInactive()
    }
    win.moveTop()
  }

  hideOverlay(): void {
    if (this.overlayWindow && !this.overlayWindow.isDestroyed()) {
      this.overlayWindow.hide()
    }
  }

  toggleOverlay(): boolean {
    if (this.isOverlayVisible()) {
      this.hideOverlay()
      return false
    }
    this.showOverlay()
    return true
  }

  isOverlayVisible(): boolean {
    return this.overlayWindow?.isVisible() ?? false
  }

  setEditMode(enabled: boolean): boolean {
    this.editMode = enabled
    const mode: 'transparent' | 'window' = enabled ? 'window' : 'transparent'
    if (this.config.get().overlayMode !== mode) {
      this.config.update({ overlayMode: mode })
    }
    const win =
      this.overlayWindow && !this.overlayWindow.isDestroyed()
        ? this.overlayWindow
        : this.createOverlay()

    this.applyOverlayMode()
    if (enabled) {
      win.show()
      win.focus()
    } else if (win.isVisible()) {
      win.showInactive()
    }
    return this.editMode
  }

  getEditMode(): boolean {
    return this.editMode
  }

  applyContentProtection(): void {
    if (this.overlayWindow && !this.overlayWindow.isDestroyed()) {
      this.overlayWindow.setContentProtection(this.config.get().excludeFromCapture)
    }
  }

  getOverlayBounds(): OverlayBounds {
    const win = this.overlayWindow
    if (win && !win.isDestroyed()) {
      const bounds = win.getBounds()
      return {
        x: bounds.x,
        y: bounds.y,
        width: bounds.width,
        height: bounds.height
      }
    }
    return this.resolveOverlayBounds()
  }

  setOverlayBounds(bounds: OverlayBounds): OverlayBounds {
    const win = this.overlayWindow
    if (!win || win.isDestroyed()) {
      return this.getOverlayBounds()
    }

    const current = win.getBounds()
    const width = clamp(
      Math.round(finiteNumber(bounds.width) ?? current.width),
      MIN_WIDTH,
      MAX_WIDTH
    )
    const height = clamp(
      Math.round(finiteNumber(bounds.height) ?? current.height),
      MIN_HEIGHT,
      MAX_HEIGHT
    )
    let x = Math.round(finiteNumber(bounds.x) ?? current.x)
    let y = Math.round(finiteNumber(bounds.y) ?? current.y)

    const display = screen.getDisplayNearestPoint({
      x: x + Math.round(width / 2),
      y: y + Math.round(height / 2)
    })
    const area = display.workArea
    x = clamp(x, area.x - width + MIN_VISIBLE, area.x + area.width - MIN_VISIBLE)
    y = clamp(y, area.y, area.y + area.height - MIN_VISIBLE)

    win.setBounds({ x, y, width, height })
    this.scheduleBoundsSave()
    return { x, y, width, height }
  }

  openSettings(): BrowserWindow {
    const win = this.createSettings()
    win.show()
    win.focus()
    return win
  }

  resetOverlayPosition(): AppSettings {
    const next = this.getDefaultBounds(DEFAULT_WIDTH, DEFAULT_HEIGHT)
    this.config.update({ overlayBounds: next })
    if (this.overlayWindow && !this.overlayWindow.isDestroyed()) {
      this.overlayWindow.setBounds(next)
    }
    this.onBoundsChanged?.()
    return this.config.get()
  }

  sendToOverlay(channel: string, payload?: unknown): void {
    if (this.overlayWindow && !this.overlayWindow.isDestroyed()) {
      this.overlayWindow.webContents.send(channel, payload)
    }
  }

  sendToAll(channel: string, payload?: unknown): void {
    if (this.overlayWindow && !this.overlayWindow.isDestroyed()) {
      this.overlayWindow.webContents.send(channel, payload)
    }
    if (this.settingsWindow && !this.settingsWindow.isDestroyed()) {
      this.settingsWindow.webContents.send(channel, payload)
    }
  }

  sendClear(): void {
    this.sendToOverlay(IPC.chatClear)
  }

  isTrustedSender(webContentsId: number): boolean {
    const windows = [this.overlayWindow, this.settingsWindow]
    return windows.some(
      (win) => win !== null && !win.isDestroyed() && win.webContents.id === webContentsId
    )
  }

  getOverlayWindow(): BrowserWindow | null {
    return this.overlayWindow
  }

  getSettingsWindow(): BrowserWindow | null {
    return this.settingsWindow
  }

  markQuitting(): void {
    this.quitting = true
  }

  quit(): void {
    this.quitting = true
    app.quit()
  }

  private applyOverlayMode(): void {
    const win = this.overlayWindow
    if (!win || win.isDestroyed()) {
      return
    }
    win.setIgnoreMouseEvents(!this.editMode, { forward: true })
    win.setFocusable(this.editMode)
    win.setSkipTaskbar(!this.editMode)
    win.setHasShadow(this.editMode)
    win.setBackgroundColor(this.editMode ? '#000000' : '#00000000')
    win.setAlwaysOnTop(true, 'screen-saver')
    win.setContentProtection(this.config.get().excludeFromCapture)
  }

  private loadWindow(win: BrowserWindow, type: WindowType): void {
    const devUrl = process.env['ELECTRON_RENDERER_URL']
    if (devUrl) {
      const url = new URL(devUrl)
      url.searchParams.set('window', type)
      void win.loadURL(url.toString())
      return
    }
    void win.loadFile(join(__dirname, '../renderer/index.html'), {
      query: { window: type }
    })
  }

  private resolveOverlayBounds(): { x: number; y: number; width: number; height: number } {
    const stored = this.config.get().overlayBounds
    const displays = screen.getAllDisplays()
    const isVisible = (x: number, y: number): boolean =>
      displays.some(
        ({ workArea }) =>
          x < workArea.x + workArea.width &&
          x + stored.width > workArea.x &&
          y < workArea.y + workArea.height &&
          y + stored.height > workArea.y
      )

    if (stored.x !== undefined && stored.y !== undefined && isVisible(stored.x, stored.y)) {
      return { x: stored.x, y: stored.y, width: stored.width, height: stored.height }
    }

    return this.getDefaultBounds(stored.width, stored.height)
  }

  private getDefaultBounds(
    width: number,
    height: number
  ): { x: number; y: number; width: number; height: number } {
    const { workArea } = screen.getPrimaryDisplay()
    return {
      x: workArea.x + workArea.width - width - 24,
      y: workArea.y + 24,
      width,
      height
    }
  }

  private scheduleBoundsSave(): void {
    if (this.moveTimer) {
      clearTimeout(this.moveTimer)
    }
    this.moveTimer = setTimeout(() => {
      this.moveTimer = null
      const win = this.overlayWindow
      if (!win || win.isDestroyed()) {
        return
      }
      const [x, y] = win.getPosition()
      const [width, height] = win.getSize()
      this.config.update({ overlayBounds: { x, y, width, height } })
      this.onBoundsChanged?.()
    }, 250)
  }
}
