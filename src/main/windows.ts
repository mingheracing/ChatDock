import { app, BrowserWindow, nativeTheme, screen } from 'electron'
import { join } from 'node:path'
import { APP_NAME, IPC } from '../shared/constants'
import type {
  AppSettings,
  OverlayBounds,
  OverlayMode,
  OverlayRuntimeState,
  OverlaySlot
} from '../shared/types'
import type { ConfigStore } from './config'
import { resourcePath } from './paths'

type WindowType = 'overlay' | 'settings' | 'activity' | 'update' | 'onboarding'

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

interface OverlayBoundsRect {
  x: number
  y: number
  width: number
  height: number
}

export class WindowManager {
  private readonly overlays = new Map<number, BrowserWindow>()
  private readonly moveTimers = new Map<number, ReturnType<typeof setTimeout>>()
  private activityWindow: BrowserWindow | null = null
  private activityMoveTimer: ReturnType<typeof setTimeout> | null = null
  private settingsWindow: BrowserWindow | null = null
  private updatePromptWindow: BrowserWindow | null = null
  private onboardingWindow: BrowserWindow | null = null
  private quitting = false

  constructor(
    private readonly config: ConfigStore,
    private readonly onStateChanged?: () => void
  ) {}

  /**
   * Crea le finestre per gli overlay che hanno almeno una piattaforma e
   * chiude quelle rimaste vuote. Viene chiamato all'avvio e quando si sposta
   * una chat da un overlay all'altro.
   */
  syncOverlays(): void {
    const settings = this.config.get()
    const active = new Set(
      settings.overlays.filter((slot) => slot.platforms.length > 0).map((slot) => slot.id)
    )

    for (const slot of settings.overlays) {
      if (!active.has(slot.id)) {
        continue
      }
      const existing = this.overlays.get(slot.id)
      if (existing && !existing.isDestroyed()) {
        this.applyOverlayMode(slot.id)
        continue
      }
      this.createOverlayWindow(slot.id)
    }

    for (const [id, win] of [...this.overlays]) {
      if (active.has(id)) {
        continue
      }
      this.overlays.delete(id)
      const timer = this.moveTimers.get(id)
      if (timer) {
        clearTimeout(timer)
        this.moveTimers.delete(id)
      }
      if (!win.isDestroyed()) {
        win.destroy()
      }
    }
  }

  /** Crea o distrugge la finestra dell'activity feed in base alle impostazioni. */
  syncActivity(): void {
    const activity = this.config.get().activity
    if (!activity.enabled) {
      this.destroyActivityWindow()
      return
    }
    if (!this.activityWindow || this.activityWindow.isDestroyed()) {
      this.createActivityWindow()
      return
    }
    this.applyActivityMode()
  }

  private destroyActivityWindow(): void {
    if (this.activityMoveTimer) {
      clearTimeout(this.activityMoveTimer)
      this.activityMoveTimer = null
    }
    const win = this.activityWindow
    this.activityWindow = null
    if (win && !win.isDestroyed()) {
      win.destroy()
    }
  }

  private createOverlayWindow(id: number): BrowserWindow | null {
    const slot = this.config.getOverlay(id)
    if (!slot || slot.platforms.length === 0) {
      return null
    }

    const win = this.createOverlayLikeWindow({
      label: `Overlay ${id}`,
      title: `${APP_NAME} ${id}`,
      bounds: this.resolveOverlayBounds(slot),
      windowType: 'overlay',
      overlayId: id,
      onMoved: () => this.scheduleBoundsSave(id),
      onResized: () => this.scheduleBoundsSave(id),
      onReadyToShow: () => this.applyOverlayMode(id),
      onClosed: () => {
        this.overlays.delete(id)
      }
    })

    this.overlays.set(id, win)
    return win
  }

  private createActivityWindow(): void {
    const settings = this.config.get().activity
    const win = this.createOverlayLikeWindow({
      label: 'Feed attività',
      title: `${APP_NAME} - Feed attività`,
      bounds: this.resolveActivityBounds(settings.bounds),
      windowType: 'activity',
      onMoved: () => this.scheduleActivityBoundsSave(),
      onResized: () => this.scheduleActivityBoundsSave(),
      onReadyToShow: () => this.applyActivityMode(),
      onClosed: () => {
        this.activityWindow = null
      }
    })

    this.activityWindow = win
  }

  /**
   * Crea una finestra senza bordo, trasparente e sempre sopra le altre, usata
   * sia dalle chat sia dall'activity feed. Gli eventi specifici vengono
   * gestiti dai metodi chiamanti tramite i callback.
   */
  private createOverlayLikeWindow(params: {
    label: string
    title: string
    bounds: OverlayBoundsRect
    windowType: WindowType
    overlayId?: number
    onMoved: () => void
    onResized: () => void
    onReadyToShow: () => void
    onClosed: () => void
  }): BrowserWindow {
    const win = new BrowserWindow({
      x: params.bounds.x,
      y: params.bounds.y,
      width: params.bounds.width,
      height: params.bounds.height,
      title: params.title,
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

    win.setAlwaysOnTop(true, 'screen-saver')
    win.setMenuBarVisibility(false)
    win.setSkipTaskbar(true)
    win.setMinimizable(false)
    win.setMaximizable(false)
    win.setFullScreenable(false)

    win.once('ready-to-show', () => {
      if (this.quitting || win.isDestroyed()) {
        return
      }
      params.onReadyToShow()
      // All'avvio non rubare il focus: la finestra compare comunque nella
      // barra delle applicazioni quando è in modalità finestra.
      win.showInactive()
    })

    win.on('moved', () => params.onMoved())
    win.on('resize', () => params.onResized())
    win.on('show', () => this.onStateChanged?.())
    win.on('hide', () => this.onStateChanged?.())

    win.on('close', (event) => {
      if (!this.quitting) {
        event.preventDefault()
        win.hide()
      }
    })

    win.on('closed', () => {
      params.onClosed()
      this.onStateChanged?.()
    })

    win.webContents.on('did-fail-load', (_event, code, description, url) => {
      console.error(`${params.label}: caricamento fallito (${code}) ${description} — ${url}`)
    })

    win.webContents.on('render-process-gone', (_event, details) => {
      console.error(`${params.label}: processo di rendering terminato.`, details)
    })

    win.webContents.on('preload-error', (_event, preloadPath, error) => {
      console.error(`${params.label}: errore nel preload.`, preloadPath, error)
    })

    this.loadWindow(win, params.windowType, params.overlayId)
    return win
  }

  createSettings(section?: string): BrowserWindow {
    if (this.settingsWindow && !this.settingsWindow.isDestroyed()) {
      if (section) {
        this.loadWindow(this.settingsWindow, 'settings', undefined, section)
      }
      this.settingsWindow.show()
      this.settingsWindow.focus()
      return this.settingsWindow
    }

    const theme = this.config.get().theme
    const light =
      theme === 'light' || (theme === 'system' && !nativeTheme.shouldUseDarkColors)
    const win = new BrowserWindow({
      width: 900,
      height: 780,
      minWidth: 720,
      minHeight: 560,
      title: `Impostazioni - ${APP_NAME}`,
      icon: resourcePath('icon.png'),
      backgroundColor: light ? '#f5f4f1' : '#0b0b0c',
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

    this.loadWindow(win, 'settings', undefined, section)
    return win
  }

  /**
   * Avviso "aggiornamento pronto": una piccola finestra dell'app, non una
   * notifica di Windows. Così il messaggio si vede e si installa con un clic
   * anche sui PC con le notifiche di Windows disattivate.
   */
  showUpdatePrompt(): void {
    if (this.quitting) {
      return
    }
    const existing = this.updatePromptWindow
    if (existing && !existing.isDestroyed()) {
      existing.show()
      existing.focus()
      return
    }

    const { workArea } = screen.getPrimaryDisplay()
    const width = 460
    const height = 330
    const win = new BrowserWindow({
      width,
      height,
      x: Math.round(workArea.x + workArea.width - width - 24),
      y: Math.round(workArea.y + workArea.height - height - 24),
      title: `Aggiornamento - ${APP_NAME}`,
      icon: resourcePath('icon.png'),
      frame: false,
      resizable: false,
      minimizable: false,
      maximizable: false,
      fullscreenable: false,
      skipTaskbar: false,
      alwaysOnTop: true,
      show: false,
      backgroundColor: '#0b0b0c',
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

    this.updatePromptWindow = win
    win.setMenuBarVisibility(false)
    win.setAlwaysOnTop(true, 'floating')
    win.setSkipTaskbar(false)

    win.once('ready-to-show', () => {
      if (!this.quitting && !win.isDestroyed()) {
        win.show()
        win.focus()
      }
    })

    win.on('closed', () => {
      if (this.updatePromptWindow === win) {
        this.updatePromptWindow = null
      }
    })

    win.webContents.on('did-fail-load', (_event, code, description, url) => {
      console.error(`Aggiornamento: caricamento fallito (${code}) ${description} — ${url}`)
    })

    win.webContents.on('render-process-gone', (_event, details) => {
      console.error('Aggiornamento: processo di rendering terminato.', details)
    })

    win.webContents.on('preload-error', (_event, preloadPath, error) => {
      console.error('Aggiornamento: errore nel preload.', preloadPath, error)
    })

    this.loadWindow(win, 'update')
  }

  /** Chiude la finestra dell'avviso senza installare nulla. */
  hideUpdatePrompt(): void {
    const win = this.updatePromptWindow
    this.updatePromptWindow = null
    if (win && !win.isDestroyed()) {
      win.close()
    }
  }

  hasUpdatePrompt(): boolean {
    const win = this.updatePromptWindow
    return win !== null && !win.isDestroyed()
  }

  /**
   * Guida al primo avvio: finestra propria, aperta da sola la prima volta e
   * riapribile dalle impostazioni o dalla tray.
   */
  showOnboarding(): void {
    if (this.quitting) {
      return
    }
    const existing = this.onboardingWindow
    if (existing && !existing.isDestroyed()) {
      existing.show()
      existing.focus()
      return
    }

    const { workArea } = screen.getPrimaryDisplay()
    const width = 820
    const height = 620
    const win = new BrowserWindow({
      width,
      height,
      x: Math.round(workArea.x + (workArea.width - width) / 2),
      y: Math.round(workArea.y + (workArea.height - height) / 2),
      title: `Guida al primo avvio - ${APP_NAME}`,
      icon: resourcePath('icon.png'),
      frame: false,
      resizable: false,
      minimizable: false,
      maximizable: false,
      fullscreenable: false,
      skipTaskbar: false,
      alwaysOnTop: true,
      show: false,
      backgroundColor: '#0b0b0c',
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

    this.onboardingWindow = win
    win.setMenuBarVisibility(false)
    win.setAlwaysOnTop(true, 'floating')

    win.once('ready-to-show', () => {
      if (!this.quitting && !win.isDestroyed()) {
        win.show()
        win.focus()
      }
    })

    win.on('closed', () => {
      if (this.onboardingWindow === win) {
        this.onboardingWindow = null
      }
    })

    win.webContents.on('did-fail-load', (_event, code, description, url) => {
      console.error(`Guida: caricamento fallito (${code}) ${description} — ${url}`)
    })

    win.webContents.on('render-process-gone', (_event, details) => {
      console.error('Guida: processo di rendering terminato.', details)
    })

    win.webContents.on('preload-error', (_event, preloadPath, error) => {
      console.error('Guida: errore nel preload.', preloadPath, error)
    })

    this.loadWindow(win, 'onboarding')
  }

  closeOnboarding(): void {
    const win = this.onboardingWindow
    this.onboardingWindow = null
    if (win && !win.isDestroyed()) {
      win.close()
    }
  }

  hasOnboarding(): boolean {
    const win = this.onboardingWindow
    return win !== null && !win.isDestroyed()
  }

  getOnboardingWindow(): BrowserWindow | null {
    const win = this.onboardingWindow
    return win !== null && !win.isDestroyed() ? win : null
  }

  /** Mostra uno specifico overlay oppure tutti quelli attivi. */
  showOverlay(id?: number): void {
    this.syncOverlays()
    for (const win of this.targets(id)) {
      const overlayId = this.idOf(win)
      if (overlayId === null) {
        continue
      }
      this.applyOverlayMode(overlayId)
      if (this.getOverlayMode(overlayId) === 'window') {
        win.show()
        win.focus()
      } else {
        win.showInactive()
      }
      win.moveTop()
    }
  }

  hideOverlay(id?: number): void {
    for (const win of this.targets(id)) {
      win.hide()
    }
  }

  /** Se viene indicato un id agisce su quella finestra, altrimenti su tutte. */
  toggleOverlay(id?: number): boolean {
    if (id !== undefined) {
      if (this.isOverlayVisible(id)) {
        this.hideOverlay(id)
      } else {
        this.showOverlay(id)
      }
      return this.isOverlayVisible(id)
    }

    if (this.isOverlayVisible()) {
      this.hideOverlay()
      return false
    }
    this.showOverlay()
    return true
  }

  isOverlayVisible(id?: number): boolean {
    if (id !== undefined) {
      const win = this.overlays.get(id)
      return win && !win.isDestroyed() ? win.isVisible() : false
    }
    return [...this.overlays.values()].some((win) => !win.isDestroyed() && win.isVisible())
  }

  getOverlayStates(): OverlayRuntimeState[] {
    return this.config.get().overlays.map((slot) => ({
      id: slot.id,
      visible: this.isOverlayVisible(slot.id)
    }))
  }

  /** Modalità di una finestra; senza id indica se almeno una è nera. */
  getOverlayMode(id?: number): OverlayMode {
    if (id !== undefined) {
      return this.config.getOverlay(id)?.mode ?? 'transparent'
    }
    const current = this.config.get()
    const anyWindow =
      current.overlays.some((slot) => slot.platforms.length > 0 && slot.mode === 'window') ||
      (current.activity.enabled && current.activity.mode === 'window')
    return anyWindow ? 'window' : 'transparent'
  }

  setOverlayMode(id: number, mode: OverlayMode): AppSettings {
    const settings = this.config.setOverlayMode(id, mode)
    this.syncOverlays()
    const win = this.overlays.get(id)
    if (win && !win.isDestroyed()) {
      this.applyOverlayMode(id)
      if (mode === 'window') {
        win.show()
        win.focus()
      } else if (win.isVisible()) {
        win.showInactive()
      }
    }
    return settings
  }

  setAllOverlayModes(mode: OverlayMode): AppSettings {
    this.config.setAllOverlayModes(mode)
    this.syncOverlays()
    for (const [id, win] of this.overlays) {
      if (win.isDestroyed()) {
        continue
      }
      this.applyOverlayMode(id)
      if (mode === 'window') {
        win.show()
        win.focus()
      } else if (win.isVisible()) {
        win.showInactive()
      }
    }
    this.setActivityMode(mode)
    return this.config.get()
  }

  toggleAllOverlayModes(): OverlayMode {
    const next: OverlayMode = this.getOverlayMode() === 'window' ? 'transparent' : 'window'
    this.setAllOverlayModes(next)
    return next
  }

  /** Mostra o nasconde l'activity feed (se è attivo). */
  showActivity(): void {
    this.syncActivity()
    const win = this.activityWindow
    if (!win || win.isDestroyed()) {
      return
    }
    this.applyActivityMode()
    if (this.getActivityMode() === 'window') {
      win.show()
      win.focus()
    } else {
      win.showInactive()
    }
    win.moveTop()
  }

  hideActivity(): void {
    const win = this.activityWindow
    if (win && !win.isDestroyed()) {
      win.hide()
    }
  }

  toggleActivity(): boolean {
    if (this.isActivityVisible()) {
      this.hideActivity()
      return false
    }
    this.showActivity()
    return this.isActivityVisible()
  }

  isActivityVisible(): boolean {
    const win = this.activityWindow
    return win !== null && !win.isDestroyed() && win.isVisible()
  }

  getActivityMode(): OverlayMode {
    return this.config.get().activity.mode
  }

  setActivityMode(mode: OverlayMode): AppSettings {
    const settings = this.config.setActivityMode(mode)
    this.syncActivity()
    const win = this.activityWindow
    if (win && !win.isDestroyed()) {
      this.applyActivityMode()
      if (mode === 'window') {
        win.show()
        win.focus()
      } else if (win.isVisible()) {
        win.showInactive()
      }
    }
    return settings
  }

  getActivityBounds(): OverlayBounds {
    const win = this.activityWindow
    if (win && !win.isDestroyed()) {
      const bounds = win.getBounds()
      return {
        x: bounds.x,
        y: bounds.y,
        width: bounds.width,
        height: bounds.height
      }
    }
    const stored = this.config.get().activity.bounds
    return { ...stored }
  }

  setActivityBounds(bounds: OverlayBounds): OverlayBounds {
    const win = this.activityWindow
    if (!win || win.isDestroyed()) {
      return this.getActivityBounds()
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
    this.scheduleActivityBoundsSave()
    return { x, y, width, height }
  }

  resetActivityPosition(): AppSettings {
    const settings = this.config.get().activity
    const next = this.getDefaultActivityBounds(settings.bounds.width, settings.bounds.height)
    this.config.setActivityBounds(next)
    const win = this.activityWindow
    if (win && !win.isDestroyed()) {
      win.setBounds(next)
      win.showInactive()
    }
    this.onStateChanged?.()
    return this.config.get()
  }

  hasActivityWindow(): boolean {
    return this.activityWindow !== null && !this.activityWindow.isDestroyed()
  }

  getActivityWindow(): BrowserWindow | null {
    return this.activityWindow
  }

  applyContentProtection(): void {
    const enabled = this.config.get().excludeFromCapture
    for (const win of this.overlays.values()) {
      if (!win.isDestroyed()) {
        win.setContentProtection(enabled)
      }
    }
    if (this.activityWindow && !this.activityWindow.isDestroyed()) {
      this.activityWindow.setContentProtection(enabled)
    }
  }

  getOverlayBounds(id: number): OverlayBounds {
    const win = this.overlays.get(id)
    if (win && !win.isDestroyed()) {
      const bounds = win.getBounds()
      return {
        x: bounds.x,
        y: bounds.y,
        width: bounds.width,
        height: bounds.height
      }
    }
    return this.config.getOverlay(id)?.bounds ?? { width: DEFAULT_WIDTH, height: DEFAULT_HEIGHT }
  }

  setOverlayBounds(id: number, bounds: OverlayBounds): OverlayBounds {
    const win = this.overlays.get(id)
    if (!win || win.isDestroyed()) {
      return this.getOverlayBounds(id)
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
    this.scheduleBoundsSave(id)
    return { x, y, width, height }
  }

  openSettings(section?: string): BrowserWindow {
    const win = this.createSettings(section)
    win.show()
    win.focus()
    return win
  }

  resetOverlayPosition(id: number): AppSettings {
    const slot = this.config.getOverlay(id)
    if (!slot) {
      return this.config.get()
    }
    const next = this.getDefaultBounds(slot.bounds.width, slot.bounds.height, id)
    this.config.setOverlayBounds(id, next)
    const win = this.overlays.get(id)
    if (win && !win.isDestroyed()) {
      win.setBounds(next)
      win.showInactive()
    }
    this.onStateChanged?.()
    return this.config.get()
  }

  sendToOverlays(channel: string, payload?: unknown): void {
    for (const win of this.overlays.values()) {
      if (!win.isDestroyed()) {
        win.webContents.send(channel, payload)
      }
    }
  }

  sendToActivity(channel: string, payload?: unknown): void {
    const win = this.activityWindow
    if (win && !win.isDestroyed()) {
      win.webContents.send(channel, payload)
    }
  }

  sendToAll(channel: string, payload?: unknown): void {
    this.sendToOverlays(channel, payload)
    this.sendToActivity(channel, payload)
    if (this.settingsWindow && !this.settingsWindow.isDestroyed()) {
      this.settingsWindow.webContents.send(channel, payload)
    }
    if (this.updatePromptWindow && !this.updatePromptWindow.isDestroyed()) {
      this.updatePromptWindow.webContents.send(channel, payload)
    }
    if (this.onboardingWindow && !this.onboardingWindow.isDestroyed()) {
      this.onboardingWindow.webContents.send(channel, payload)
    }
  }

  sendClear(): void {
    this.sendToOverlays(IPC.chatClear)
  }

  isTrustedSender(webContentsId: number): boolean {
    const windows: Array<BrowserWindow | null> = [
      ...this.overlays.values(),
      this.settingsWindow,
      this.activityWindow,
      this.updatePromptWindow,
      this.onboardingWindow
    ]
    return windows.some(
      (win) => win !== null && !win.isDestroyed() && win.webContents.id === webContentsId
    )
  }

  /** Senza id restituisce l'Overlay 1 (o la prima finestra disponibile). */
  getOverlayWindow(id = 1): BrowserWindow | null {
    const win = this.overlays.get(id)
    if (win && !win.isDestroyed()) {
      return win
    }
    if (id !== 1) {
      return null
    }
    for (const other of this.overlays.values()) {
      if (!other.isDestroyed()) {
        return other
      }
    }
    return null
  }

  getOverlayWindows(): BrowserWindow[] {
    return [...this.overlays.values()].filter((win) => !win.isDestroyed())
  }

  hasOverlayWindow(id: number): boolean {
    const win = this.overlays.get(id)
    return win !== undefined && !win.isDestroyed()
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

  private targets(id?: number): BrowserWindow[] {
    if (id !== undefined) {
      const win = this.overlays.get(id)
      return win && !win.isDestroyed() ? [win] : []
    }
    return this.getOverlayWindows()
  }

  private idOf(win: BrowserWindow): number | null {
    for (const [id, other] of this.overlays) {
      if (other === win) {
        return id
      }
    }
    return null
  }

  private applyOverlayMode(id: number): void {
    const win = this.overlays.get(id)
    if (!win || win.isDestroyed()) {
      return
    }
    this.applyWindowMode(win, this.getOverlayMode(id) === 'window')
  }

  private applyActivityMode(): void {
    const win = this.activityWindow
    if (!win || win.isDestroyed()) {
      return
    }
    this.applyWindowMode(win, this.getActivityMode() === 'window')
  }

  private applyWindowMode(win: BrowserWindow, editing: boolean): void {
    win.setIgnoreMouseEvents(!editing, { forward: true })
    win.setFocusable(editing)
    win.setSkipTaskbar(!editing)
    win.setHasShadow(editing)
    win.setBackgroundColor(editing ? '#000000' : '#00000000')
    win.setAlwaysOnTop(true, 'screen-saver')
    win.setContentProtection(this.config.get().excludeFromCapture)
  }

  private loadWindow(
    win: BrowserWindow,
    type: WindowType,
    overlayId?: number,
    section?: string
  ): void {
    const devUrl = process.env['ELECTRON_RENDERER_URL']
    if (devUrl) {
      const url = new URL(devUrl)
      url.searchParams.set('window', type)
      if (overlayId !== undefined) {
        url.searchParams.set('overlay', String(overlayId))
      }
      if (section) {
        url.searchParams.set('section', section)
      }
      void win.loadURL(url.toString())
      return
    }
    void win.loadFile(join(__dirname, '../renderer/index.html'), {
      query: {
        window: type,
        ...(overlayId !== undefined ? { overlay: String(overlayId) } : {}),
        ...(section ? { section } : {})
      }
    })
  }

  private resolveOverlayBounds(slot: OverlaySlot): OverlayBoundsRect {
    const stored = slot.bounds
    const width = stored.width
    const height = stored.height

    if (
      stored.x !== undefined &&
      stored.y !== undefined &&
      this.isOnScreen(stored.x, stored.y, width, height)
    ) {
      return { x: stored.x, y: stored.y, width, height }
    }

    return this.getDefaultBounds(width, height, slot.id)
  }

  private resolveActivityBounds(stored: OverlayBounds): OverlayBoundsRect {
    const { width, height } = stored
    if (
      stored.x !== undefined &&
      stored.y !== undefined &&
      this.isOnScreen(stored.x, stored.y, width, height)
    ) {
      return { x: stored.x, y: stored.y, width, height }
    }
    return this.getDefaultActivityBounds(width, height)
  }

  private isOnScreen(x: number, y: number, width: number, height: number): boolean {
    return screen.getAllDisplays().some(
      ({ workArea }) =>
        x < workArea.x + workArea.width &&
        x + width > workArea.x &&
        y < workArea.y + workArea.height &&
        y + height > workArea.y
    )
  }

  /** Ogni overlay parte in una posizione leggermente diversa. */
  private getDefaultBounds(width: number, height: number, id = 1): OverlayBoundsRect {
    const { workArea } = screen.getPrimaryDisplay()
    const offsetX = (id - 1) * Math.min(width + 12, 120)
    const offsetY = (id - 1) * 36
    return {
      x: Math.max(workArea.x + 12, workArea.x + workArea.width - width - 24 - offsetX),
      y: workArea.y + 24 + offsetY,
      width,
      height
    }
  }

  /** L'activity feed parte in basso a sinistra, per non coprire la chat. */
  private getDefaultActivityBounds(width: number, height: number): OverlayBoundsRect {
    const { workArea } = screen.getPrimaryDisplay()
    return {
      x: workArea.x + 24,
      y: Math.max(workArea.y + 24, workArea.y + workArea.height - height - 24),
      width,
      height
    }
  }

  private scheduleBoundsSave(id: number): void {
    const existing = this.moveTimers.get(id)
    if (existing) {
      clearTimeout(existing)
    }
    this.moveTimers.set(
      id,
      setTimeout(() => {
        this.moveTimers.delete(id)
        const win = this.overlays.get(id)
        if (!win || win.isDestroyed()) {
          return
        }
        const [x, y] = win.getPosition()
        const [width, height] = win.getSize()
        this.config.setOverlayBounds(id, { x, y, width, height })
        this.onStateChanged?.()
      }, 250)
    )
  }

  private scheduleActivityBoundsSave(): void {
    if (this.activityMoveTimer) {
      clearTimeout(this.activityMoveTimer)
    }
    this.activityMoveTimer = setTimeout(() => {
      this.activityMoveTimer = null
      const win = this.activityWindow
      if (!win || win.isDestroyed()) {
        return
      }
      const [x, y] = win.getPosition()
      const [width, height] = win.getSize()
      this.config.setActivityBounds({ x, y, width, height })
      this.onStateChanged?.()
    }, 250)
  }
}
