import { app, BrowserWindow, nativeTheme, screen } from 'electron'
import { join } from 'node:path'
import { APP_NAME, IPC } from '../shared/constants'
import type {
  ActivityRuntimeState,
  ActivitySlot,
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
  private readonly activities = new Map<number, BrowserWindow>()
  private readonly activityMoveTimers = new Map<number, ReturnType<typeof setTimeout>>()
  private settingsWindow: BrowserWindow | null = null
  private updatePromptWindow: BrowserWindow | null = null
  private onboardingWindow: BrowserWindow | null = null
  private quitting = false

  constructor(
    private readonly config: ConfigStore,
    private readonly onStateChanged?: () => void,
    private readonly onUpdatePromptClosed?: () => void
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

  /**
   * Crea le finestre del feed attivitÃ  che hanno almeno una piattaforma e
   * chiude quelle rimaste vuote. Se il feed Ã¨ spento non resta nessuna finestra.
   */
  syncActivities(): void {
    const activity = this.config.get().activity
    const active = new Set(
      activity.enabled
        ? activity.activities
            .filter((slot) => slot.platforms.length > 0)
            .map((slot) => slot.id)
        : []
    )

    for (const slot of activity.activities) {
      if (!active.has(slot.id)) {
        continue
      }
      const existing = this.activities.get(slot.id)
      if (existing && !existing.isDestroyed()) {
        this.applyActivityMode(slot.id)
        continue
      }
      this.createActivityWindow(slot)
    }

    for (const [id, win] of [...this.activities]) {
      if (active.has(id)) {
        continue
      }
      this.activities.delete(id)
      const timer = this.activityMoveTimers.get(id)
      if (timer) {
        clearTimeout(timer)
        this.activityMoveTimers.delete(id)
      }
      if (!win.isDestroyed()) {
        win.destroy()
      }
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

  private createActivityWindow(slot: ActivitySlot): void {
    const win = this.createOverlayLikeWindow({
      label: `Feed attivitÃ  ${slot.id}`,
      title: `${APP_NAME} - Feed attivitÃ  ${slot.id}`,
      bounds: this.resolveActivityBounds(slot),
      windowType: 'activity',
      activityId: slot.id,
      onMoved: () => this.scheduleActivityBoundsSave(slot.id),
      onResized: () => this.scheduleActivityBoundsSave(slot.id),
      onReadyToShow: () => this.applyActivityMode(slot.id),
      onClosed: () => {
        this.activities.delete(slot.id)
      }
    })

    this.activities.set(slot.id, win)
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
    activityId?: number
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
      // barra delle applicazioni quando Ã¨ in modalitÃ  finestra.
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
      console.error(`${params.label}: caricamento fallito (${code}) ${description} â€” ${url}`)
    })

    win.webContents.on('render-process-gone', (_event, details) => {
      console.error(`${params.label}: processo di rendering terminato.`, details)
    })

    win.webContents.on('preload-error', (_event, preloadPath, error) => {
      console.error(`${params.label}: errore nel preload.`, preloadPath, error)
    })

    this.loadWindow(win, params.windowType, params.overlayId, undefined, params.activityId)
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
      backgroundColor: light ? '#f8f8f8' : '#000000',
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
      console.error(`Impostazioni: caricamento fallito (${code}) ${description} â€” ${url}`)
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
   * notifica di Windows. CosÃ¬ il messaggio si vede e si installa con un clic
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
    const width = 480
    const height = 350
    const win = new BrowserWindow({
      width,
      height,
      // Al centro dello schermo: Ã¨ il primo elemento che compare all'avvio
      // quando c'Ã¨ una versione nuova.
      x: Math.round(workArea.x + (workArea.width - width) / 2),
      y: Math.round(workArea.y + (workArea.height - height) / 2),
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
      backgroundColor: '#000000',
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
        this.onUpdatePromptClosed?.()
      }
    })

    win.webContents.on('did-fail-load', (_event, code, description, url) => {
      console.error(`Aggiornamento: caricamento fallito (${code}) ${description} â€” ${url}`)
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
    this.onUpdatePromptClosed?.()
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
      backgroundColor: '#000000',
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
      console.error(`Guida: caricamento fallito (${code}) ${description} â€” ${url}`)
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

  /** ModalitÃ  di una finestra; senza id indica se almeno una Ã¨ nera. */
  getOverlayMode(id?: number): OverlayMode {
    if (id !== undefined) {
      return this.config.getOverlay(id)?.mode ?? 'transparent'
    }
    const current = this.config.get()
    const anyWindow =
      current.overlays.some((slot) => slot.platforms.length > 0 && slot.mode === 'window') ||
      (current.activity.enabled &&
        current.activity.activities.some(
          (slot) => slot.platforms.length > 0 && slot.mode === 'window'
        ))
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
    this.setAllActivityModes(mode)
    return this.config.get()
  }

  toggleAllOverlayModes(): OverlayMode {
    const next: OverlayMode = this.getOverlayMode() === 'window' ? 'transparent' : 'window'
    this.setAllOverlayModes(next)
    return next
  }

  /** Mostra una finestra del feed (o tutte quelle attive). */
  showActivity(id?: number): void {
    this.syncActivities()
    for (const win of this.activityTargets(id)) {
      const activityId = this.activityIdOf(win)
      if (activityId === null) {
        continue
      }
      this.applyActivityMode(activityId)
      if (this.getActivityMode(activityId) === 'window') {
        win.show()
        win.focus()
      } else {
        win.showInactive()
      }
      win.moveTop()
    }
  }

  hideActivity(id?: number): void {
    for (const win of this.activityTargets(id)) {
      win.hide()
    }
  }

  toggleActivity(id?: number): boolean {
    if (id !== undefined) {
      if (this.isActivityVisible(id)) {
        this.hideActivity(id)
      } else {
        this.showActivity(id)
      }
      return this.isActivityVisible(id)
    }

    if (this.isActivityVisible()) {
      this.hideActivity()
      return false
    }
    this.showActivity()
    return this.isActivityVisible()
  }

  isActivityVisible(id?: number): boolean {
    if (id !== undefined) {
      const win = this.activities.get(id)
      return win !== undefined && !win.isDestroyed() && win.isVisible()
    }
    return [...this.activities.values()].some((win) => !win.isDestroyed() && win.isVisible())
  }

  getActivityStates(): ActivityRuntimeState[] {
    return this.config.get().activity.activities.map((slot) => ({
      id: slot.id,
      visible: this.isActivityVisible(slot.id)
    }))
  }

  /** ModalitÃ  di una finestra del feed; senza id indica se almeno una Ã¨ nera. */
  getActivityMode(id?: number): OverlayMode {
    if (id !== undefined) {
      return this.config.getActivity(id)?.mode ?? 'transparent'
    }
    const current = this.config.get().activity
    const anyWindow = current.activities.some(
      (slot) => current.enabled && slot.platforms.length > 0 && slot.mode === 'window'
    )
    return anyWindow ? 'window' : 'transparent'
  }

  setActivityMode(id: number, mode: OverlayMode): AppSettings {
    const settings = this.config.setActivityMode(id, mode)
    this.syncActivities()
    const win = this.activities.get(id)
    if (win && !win.isDestroyed()) {
      this.applyActivityMode(id)
      if (mode === 'window') {
        win.show()
        win.focus()
      } else if (win.isVisible()) {
        win.showInactive()
      }
    }
    return settings
  }

  setAllActivityModes(mode: OverlayMode): AppSettings {
    this.config.setAllActivityModes(mode)
    this.syncActivities()
    for (const [id, win] of this.activities) {
      if (win.isDestroyed()) {
        continue
      }
      this.applyActivityMode(id)
      if (mode === 'window') {
        win.show()
        win.focus()
      } else if (win.isVisible()) {
        win.showInactive()
      }
    }
    return this.config.get()
  }

  getActivityBounds(id: number): OverlayBounds {
    const win = this.activities.get(id)
    if (win && !win.isDestroyed()) {
      const bounds = win.getBounds()
      return {
        x: bounds.x,
        y: bounds.y,
        width: bounds.width,
        height: bounds.height
      }
    }
    return { ...(this.config.getActivity(id)?.bounds ?? { width: 380, height: 420 }) }
  }

  setActivityBounds(id: number, bounds: OverlayBounds): OverlayBounds {
    const win = this.activities.get(id)
    if (!win || win.isDestroyed()) {
      return this.getActivityBounds(id)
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
    this.scheduleActivityBoundsSave(id)
    return { x, y, width, height }
  }

  resetActivityPosition(id: number): AppSettings {
    const slot = this.config.getActivity(id)
    if (!slot) {
      return this.config.get()
    }
    const next = this.getDefaultActivityBounds(slot.bounds.width, slot.bounds.height, id)
    this.config.setActivityBounds(id, next)
    const win = this.activities.get(id)
    if (win && !win.isDestroyed()) {
      win.setBounds(next)
      win.showInactive()
    }
    this.onStateChanged?.()
    return this.config.get()
  }

  hasActivityWindow(id = 1): boolean {
    const win = this.activities.get(id)
    return win !== undefined && !win.isDestroyed()
  }

  /** Senza id restituisce la finestra 1 (o la prima disponibile). */
  getActivityWindow(id = 1): BrowserWindow | null {
    const win = this.activities.get(id)
    if (win && !win.isDestroyed()) {
      return win
    }
    if (id !== 1) {
      return null
    }
    for (const other of this.activities.values()) {
      if (!other.isDestroyed()) {
        return other
      }
    }
    return null
  }

  getActivityWindows(): BrowserWindow[] {
    return [...this.activities.values()].filter((win) => !win.isDestroyed())
  }

  applyContentProtection(): void {
    const enabled = this.config.get().excludeFromCapture
    for (const win of this.overlays.values()) {
      if (!win.isDestroyed()) {
        win.setContentProtection(enabled)
      }
    }
    for (const win of this.activities.values()) {
      if (!win.isDestroyed()) {
        win.setContentProtection(enabled)
      }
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
    this.sendToActivities(channel, payload)
  }

  sendToActivities(channel: string, payload?: unknown): void {
    for (const win of this.activities.values()) {
      if (!win.isDestroyed()) {
        win.webContents.send(channel, payload)
      }
    }
  }

  sendToAll(channel: string, payload?: unknown): void {
    this.sendToOverlays(channel, payload)
    this.sendToActivities(channel, payload)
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
      ...this.activities.values(),
      this.settingsWindow,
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

  private activityTargets(id?: number): BrowserWindow[] {
    if (id !== undefined) {
      const win = this.activities.get(id)
      return win && !win.isDestroyed() ? [win] : []
    }
    return this.getActivityWindows()
  }

  private activityIdOf(win: BrowserWindow): number | null {
    for (const [id, other] of this.activities) {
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

  private applyActivityMode(id: number): void {
    const win = this.activities.get(id)
    if (!win || win.isDestroyed()) {
      return
    }
    this.applyWindowMode(win, this.getActivityMode(id) === 'window')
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
    section?: string,
    activityId?: number
  ): void {
    const devUrl = process.env['ELECTRON_RENDERER_URL']
    if (devUrl) {
      const url = new URL(devUrl)
      url.searchParams.set('window', type)
      if (overlayId !== undefined) {
        url.searchParams.set('overlay', String(overlayId))
      }
      if (activityId !== undefined) {
        url.searchParams.set('activity', String(activityId))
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
        ...(activityId !== undefined ? { activity: String(activityId) } : {}),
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

  private resolveActivityBounds(slot: ActivitySlot): OverlayBoundsRect {
    const stored = slot.bounds
    const { width, height } = stored
    if (
      stored.x !== undefined &&
      stored.y !== undefined &&
      this.isOnScreen(stored.x, stored.y, width, height)
    ) {
      return { x: stored.x, y: stored.y, width, height }
    }
    return this.getDefaultActivityBounds(width, height, slot.id)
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

  /** Il feed parte in basso a sinistra, per non coprire la chat. */
  private getDefaultActivityBounds(
    width: number,
    height: number,
    id = 1
  ): OverlayBoundsRect {
    const { workArea } = screen.getPrimaryDisplay()
    const offsetX = (id - 1) * Math.min(width + 12, 120)
    const offsetY = (id - 1) * 36
    return {
      x: Math.max(workArea.x + 12, workArea.x + 24 + offsetX),
      y: Math.max(workArea.y + 24, workArea.y + workArea.height - height - 24 - offsetY),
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

  private scheduleActivityBoundsSave(id: number): void {
    const existing = this.activityMoveTimers.get(id)
    if (existing) {
      clearTimeout(existing)
    }
    this.activityMoveTimers.set(
      id,
      setTimeout(() => {
        this.activityMoveTimers.delete(id)
        const win = this.activities.get(id)
        if (!win || win.isDestroyed()) {
          return
        }
        const [x, y] = win.getPosition()
        const [width, height] = win.getSize()
        this.config.setActivityBounds(id, { x, y, width, height })
        this.onStateChanged?.()
      }, 250)
    )
  }
}
