import { app, clipboard, ipcMain, shell } from 'electron'
import { existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { IPC } from '../shared/constants'
import { normalizeTwitchChannel } from '../shared/twitch-channel'
import { normalizeYouTubeSources } from '../shared/youtube-channel'
import { normalizeTikTokUsername } from '../shared/tiktok-username'
import { SHORTCUT_ACTIONS } from '../shared/shortcuts'
import type {
  ActivityEvent,
  ActivityKind,
  ActivityRuntimeState,
  ActivitySettingsPatch,
  AppInfo,
  AppLanguage,
  AppSettings,
  AppTheme,
  ChatMessage,
  OverlayAppearance,
  OverlayBounds,
  OverlayMode,
  OverlayRuntimeState,
  Platform,
  PopupStates,
  ShortcutAction,
  ShortcutsStatus,
  TikTokStatus,
  TwitchStatus,
  UpdateState,
  YouTubeStatus
} from '../shared/types'
import type { ActivityStore } from './activity-store'
import type { ChatStore } from './chat-store'
import type { ConfigStore } from './config'
import {
  getLogFilePath,
  getLogSize,
  readLogTail,
  sanitizeLogText
} from './diagnostics'
import type { ShortcutManager } from './shortcuts'
import type { TwitchService } from './twitch/service'
import type { WindowManager } from './windows'
import type { YouTubeService } from './youtube/service'
import type { TikTokService } from './tiktok/service'

export interface IpcDependencies {
  config: ConfigStore
  chatStore: ChatStore
  activityStore: ActivityStore
  windows: WindowManager
  shortcuts: ShortcutManager
  twitch: TwitchService
  youtube: YouTubeService
  tiktok: TikTokService
  setDemoMode: (enabled: boolean) => AppSettings
  setExcludeFromCapture: (enabled: boolean) => AppSettings
  setTwitchSharedChatIcons: (enabled: boolean) => AppSettings
  setStartTransparent: (enabled: boolean) => AppSettings
  setPlatformOverlay: (platform: Platform, overlayId: number) => AppSettings
  updateAppearance: (overlayId: number, patch: Partial<OverlayAppearance>) => AppSettings
  setOverlayMode: (overlayId: number, mode: OverlayMode) => AppSettings
  resetOverlayPosition: (overlayId: number) => AppSettings
  setActivityEnabled: (enabled: boolean) => AppSettings
  setActivityPlatform: (platform: Platform, activityId: number) => AppSettings
  updateActivitySettings: (activityId: number, patch: ActivitySettingsPatch) => AppSettings
  setActivityMode: (activityId: number, mode: OverlayMode) => AppSettings
  resetActivityPosition: (activityId: number) => AppSettings
  toggleActivity: (activityId?: number) => boolean
  togglePopupWindow: (overlayId?: number) => boolean
  toggleActivityPopup: (activityId?: number) => boolean
  setShortcut: (action: ShortcutAction, accelerator: string) => ShortcutsStatus
  resetShortcuts: () => ShortcutsStatus
  setTwitchChannel: (channel: string) => Promise<TwitchStatus>
  connectTwitch: () => Promise<TwitchStatus>
  disconnectTwitch: () => Promise<TwitchStatus>
  setYouTubeChannel: (channel: string) => Promise<YouTubeStatus>
  connectYouTube: () => Promise<YouTubeStatus>
  disconnectYouTube: () => Promise<YouTubeStatus>
  setTikTokUsername: (username: string) => Promise<TikTokStatus>
  connectTikTok: () => Promise<TikTokStatus>
  disconnectTikTok: () => Promise<TikTokStatus>
  getUpdateState: () => UpdateState
  checkForUpdates: () => Promise<UpdateState>
  installUpdate: () => void
  downloadUpdate: () => Promise<void>
  hideUpdatePrompt: () => void
  openOnboarding: () => void
  completeOnboarding: () => void
  notifySettingsChanged: () => void
  quit: () => void
}

function requireBoolean(value: unknown): boolean {
  if (typeof value !== 'boolean') {
    throw new Error('Valore non valido.')
  }
  return value
}

function requireTheme(value: unknown): AppTheme {
  if (value === 'dark' || value === 'light' || value === 'system') {
    return value
  }
  throw new Error('Tema non valido.')
}

function requireLanguage(value: unknown): AppLanguage {
  if (value === 'it') {
    return value
  }
  throw new Error('Lingua non disponibile.')
}

function parseTwitchChannel(value: unknown): string {
  if (typeof value !== 'string') {
    throw new Error('Nome del canale Twitch non valido.')
  }
  const trimmed = value.trim()
  if (trimmed === '') {
    return ''
  }
  const normalized = normalizeTwitchChannel(trimmed)
  if (normalized === '') {
    throw new Error(
      'Nome del canale non valido. Usa solo lettere, numeri e trattino basso, per esempio: iltuocanale.'
    )
  }
  return normalized
}

function parseYouTubeChannel(value: unknown): string {
  if (typeof value !== 'string') {
    throw new Error('Canale o link YouTube non valido.')
  }
  const trimmed = value.trim()
  if (trimmed === '') {
    return ''
  }
  const sources = normalizeYouTubeSources(trimmed)
  if (sources.length === 0) {
    throw new Error(
      'Canale o link YouTube non valido. Usa @nomecanale, il nome semplice, l’indirizzo del canale oppure il link di una diretta.'
    )
  }
  return sources.join('\n')
}

function parseTikTokUsername(value: unknown): string {
  if (typeof value !== 'string') {
    throw new Error('Username TikTok non valido.')
  }
  const trimmed = value.trim()
  if (trimmed === '') {
    return ''
  }
  const normalized = normalizeTikTokUsername(trimmed)
  if (normalized === '') {
    throw new Error(
      'Username TikTok non valido. Usa @iltuocanale, il nome semplice oppure l’indirizzo completo del canale.'
    )
  }
  return normalized
}

const PLATFORM_VALUES: Platform[] = ['twitch', 'youtube', 'tiktok']

function parsePlatform(value: unknown): Platform {
  if (typeof value !== 'string' || !PLATFORM_VALUES.includes(value as Platform)) {
    throw new Error('Piattaforma non valida.')
  }
  return value as Platform
}

function parseOverlayId(value: unknown): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > 3) {
    throw new Error('Overlay non valido: usa 1, 2 oppure 3.')
  }
  return value
}

function parseOptionalOverlayId(value: unknown): number | undefined {
  if (value === undefined || value === null) {
    return undefined
  }
  return parseOverlayId(value)
}

function parseActivityId(value: unknown): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > 3) {
    throw new Error('Finestra del feed non valida: usa 1, 2 oppure 3.')
  }
  return value
}

function parseOptionalActivityId(value: unknown): number | undefined {
  if (value === undefined || value === null) {
    return undefined
  }
  return parseActivityId(value)
}

function parseShortcutAction(value: unknown): ShortcutAction {
  if (typeof value !== 'string' || !SHORTCUT_ACTIONS.includes(value as ShortcutAction)) {
    throw new Error('Scorciatoia non riconosciuta.')
  }
  return value as ShortcutAction
}

function parseAccelerator(value: unknown): string {
  if (typeof value !== 'string' || value.trim() === '' || value.length > 60) {
    throw new Error('Scorciatoia non valida.')
  }
  return value.trim()
}

function parseOverlayMode(value: unknown): OverlayMode {
  if (value !== 'transparent' && value !== 'window') {
    throw new Error('Modalità overlay non valida.')
  }
  return value
}

function parseClipboardText(value: unknown): string {
  if (typeof value !== 'string' || value.length === 0 || value.length > 2000) {
    throw new Error('Testo non valido per gli appunti.')
  }
  return value
}

function parseAppearancePatch(value: unknown): Partial<OverlayAppearance> {
  if (typeof value !== 'object' || value === null) {
    throw new Error('Aspetto non valido.')
  }
  const raw = value as Record<string, unknown>
  const patch: Partial<OverlayAppearance> = {}

  for (const key of ['backgroundOpacity', 'fontSize', 'messageDurationSeconds'] as const) {
    if (!(key in raw)) {
      continue
    }
    const number = raw[key]
    if (typeof number !== 'number' || !Number.isFinite(number)) {
      throw new Error(`Valore non valido per ${key}.`)
    }
    patch[key] = number
  }

  if ('showMessageBackground' in raw) {
    const show = raw.showMessageBackground
    if (typeof show !== 'boolean') {
      throw new Error('Valore non valido per showMessageBackground.')
    }
    patch.showMessageBackground = show
  }

  if (Object.keys(patch).length === 0) {
    throw new Error('Nessuna impostazione dell’aspetto da aggiornare.')
  }
  return patch
}

function parseBounds(value: unknown): OverlayBounds {
  if (typeof value !== 'object' || value === null) {
    throw new Error('Dimensioni non valide.')
  }
  const raw = value as Record<string, unknown>
  const width = raw.width
  const height = raw.height
  if (typeof width !== 'number' || !Number.isFinite(width)) {
    throw new Error('Larghezza non valida.')
  }
  if (typeof height !== 'number' || !Number.isFinite(height)) {
    throw new Error('Altezza non valida.')
  }

  const bounds: OverlayBounds = { width, height }
  for (const key of ['x', 'y'] as const) {
    const number = raw[key]
    if (number === undefined) {
      continue
    }
    if (typeof number !== 'number' || !Number.isFinite(number)) {
      throw new Error(`Posizione ${key} non valida.`)
    }
    bounds[key] = number
  }
  return bounds
}

const ACTIVITY_KINDS: ActivityKind[] = ['sub', 'resub', 'subgift', 'raid', 'bits']

function parseActivityPatch(value: unknown): ActivitySettingsPatch {
  if (typeof value !== 'object' || value === null) {
    throw new Error('Impostazioni dell’activity feed non valide.')
  }
  const raw = value as Record<string, unknown>
  const patch: ActivitySettingsPatch = {}

  if ('maxEvents' in raw) {
    const maxEvents = raw.maxEvents
    if (typeof maxEvents !== 'number' || !Number.isFinite(maxEvents)) {
      throw new Error('Numero massimo di eventi non valido.')
    }
    const rounded = Math.round(maxEvents)
    if (rounded < 1 || rounded > 10) {
      throw new Error('Il numero massimo di eventi va da 1 a 10.')
    }
    patch.maxEvents = rounded
  }

  if ('events' in raw) {
    const events = raw.events
    if (typeof events !== 'object' || events === null) {
      throw new Error('Tipi di evento non validi.')
    }
    const selected: Partial<Record<ActivityKind, boolean>> = {}
    for (const kind of ACTIVITY_KINDS) {
      const flag = (events as Record<string, unknown>)[kind]
      if (flag === undefined) {
        continue
      }
      if (typeof flag !== 'boolean') {
        throw new Error('Tipi di evento non validi.')
      }
      selected[kind] = flag
    }
    if (Object.keys(selected).length > 0) {
      patch.events = selected
    }
  }

  if ('appearance' in raw) {
    patch.appearance = parseAppearancePatch(raw.appearance)
  }

  if (Object.keys(patch).length === 0) {
    throw new Error('Nessuna impostazione dell’activity feed da aggiornare.')
  }
  return patch
}

/**
 * Testo del pulsante «Copia diagnostica»: versioni, stato delle finestre,
 * delle connessioni e delle scorciatoie, più le ultime righe del log. Non
 * contiene nomi dei canali, password, token o chiavi.
 */
function buildDiagnosticsReport(dependencies: IpcDependencies): string {
  const settings = dependencies.config.get()
  const shortcuts = dependencies.shortcuts.getStatus()
  const update = dependencies.getUpdateState()
  const twitch = dependencies.twitch.getStatus()
  const youtube = dependencies.youtube.getStatus()
  const tiktok = dependencies.tiktok.getStatus()
  const logPath = getLogFilePath() ?? '(log non disponibile)'

  const popups = dependencies.windows.getPopupStates()
  const modeLabel = (mode: string): string => (mode === 'window' ? 'Edit Mode' : 'trasparente')
  const overlays = settings.overlays
    .map((slot) => {
      const popup = popups.overlays.find((item) => item.id === slot.id)
      return `Overlay ${slot.id}: ${slot.platforms.join(', ') || 'nessuna chat'} (${modeLabel(slot.mode)}) · Finestra: ${popup?.visible ? 'aperta' : 'chiusa'}`
    })
    .join('\n')
  const activities = settings.activity.activities
    .map((slot) => {
      const popup = popups.activities.find((item) => item.id === slot.id)
      return `Feed ${slot.id}: ${slot.platforms.join(', ') || 'nessuna piattaforma'} (${modeLabel(slot.mode)}) · Finestra: ${popup?.visible ? 'aperta' : 'chiusa'}`
    })
    .join('\n')
  const shortcutLines = Object.entries(shortcuts)
    .map(([action, info]) => `${action}: ${info.accelerator} (${info.registered ? 'attiva' : 'non attiva'})`)
    .join('\n')

  return sanitizeLogText(
    [
      `${app.getName()} ${app.getVersion()}`,
      `Electron ${process.versions.electron ?? '?'} · Chrome ${process.versions.chrome ?? '?'} · Node ${process.versions.node}`,
      `Sistema: ${process.platform} ${process.arch}`,
      `App installata: ${app.isPackaged ? 'sì' : 'no'}`,
      `Cartella dati: ${app.getPath('userData')}`,
      `File di log: ${logPath} (${Math.round(getLogSize() / 1024)} KB)`,
      '',
      `Demo: ${settings.demoMode ? 'attiva' : 'spenta'}`,
      `Tema: ${settings.theme} · Lingua: ${settings.language}`,
      `Overlay trasparenti all’avvio: ${settings.startTransparent ? 'sì' : 'no'}`,
      '',
      overlays,
      '',
      activities,
      '',
      `Twitch: ${twitch.state}${twitch.live ? ' · live' : ''}`,
      `YouTube: ${youtube.state}${youtube.live ? ' · live' : ''}`,
      `TikTok: ${tiktok.state}${tiktok.live ? ' · live' : ''}`,
      '',
      'Scorciatoie:',
      shortcutLines,
      '',
      `Aggiornamenti: ${update.phase}${update.version ? ` (${update.version})` : ''}`,
      '',
      'Ultime righe del log:',
      ...readLogTail(60)
    ].join('\n')
  )
}

export function registerIpc(dependencies: IpcDependencies): void {
  const handle = (
    channel: string,
    handler: (...args: unknown[]) => unknown | Promise<unknown>
  ): void => {
    ipcMain.handle(channel, (event, ...args: unknown[]) => {
      if (!dependencies.windows.isTrustedSender(event.sender.id)) {
        throw new Error('Mittente non autorizzato.')
      }
      return handler(...args)
    })
  }

  handle(IPC.getAppInfo, (): AppInfo => ({
    name: app.getName(),
    version: app.getVersion(),
    electron: process.versions.electron ?? 'sconosciuta',
    chrome: process.versions.chrome ?? 'sconosciuta',
    node: process.versions.node,
    platform: process.platform,
    isPackaged: app.isPackaged,
    userDataPath: app.getPath('userData'),
    logPath: getLogFilePath() ?? join(app.getPath('userData'), 'logs', 'chatdock.log')
  }))

  handle(IPC.getSettings, (): AppSettings => dependencies.config.get())

  handle(IPC.getRecentMessages, (): ChatMessage[] => dependencies.chatStore.getAll())

  handle(IPC.setDemoMode, (enabled): AppSettings =>
    dependencies.setDemoMode(requireBoolean(enabled))
  )

  handle(IPC.setStartWithWindows, (enabled): AppSettings => {
    const value = requireBoolean(enabled)
    if (!app.isPackaged) {
      throw new Error('L’avvio con Windows è disponibile solo nell’app installata.')
    }
    app.setLoginItemSettings({
      openAtLogin: value,
      path: process.execPath,
      args: []
    })
    dependencies.config.update({ startWithWindows: value })
    dependencies.notifySettingsChanged()
    return dependencies.config.get()
  })

  handle(IPC.setExcludeFromCapture, (enabled): AppSettings =>
    dependencies.setExcludeFromCapture(requireBoolean(enabled))
  )

  handle(IPC.setTwitchSharedChatIcons, (enabled): AppSettings =>
    dependencies.setTwitchSharedChatIcons(requireBoolean(enabled))
  )

  handle(IPC.setStartTransparent, (enabled): AppSettings =>
    dependencies.setStartTransparent(requireBoolean(enabled))
  )

  handle(IPC.setTheme, (theme): AppSettings => {
    const value = requireTheme(theme)
    dependencies.config.update({ theme: value })
    dependencies.notifySettingsChanged()
    return dependencies.config.get()
  })

  handle(IPC.setLanguage, (language): AppSettings => {
    const value = requireLanguage(language)
    dependencies.config.update({ language: value })
    dependencies.notifySettingsChanged()
    return dependencies.config.get()
  })

  handle(IPC.setPlatformOverlay, (platform, overlayId): AppSettings =>
    dependencies.setPlatformOverlay(parsePlatform(platform), parseOverlayId(overlayId))
  )

  handle(IPC.updateAppearance, (overlayId, patch): AppSettings =>
    dependencies.updateAppearance(parseOverlayId(overlayId), parseAppearancePatch(patch))
  )

  handle(IPC.getOverlayStates, (): OverlayRuntimeState[] => dependencies.windows.getOverlayStates())

  handle(IPC.setOverlayMode, (overlayId, mode): AppSettings =>
    dependencies.setOverlayMode(parseOverlayId(overlayId), parseOverlayMode(mode))
  )

  handle(IPC.getOverlayBounds, (overlayId): OverlayBounds =>
    dependencies.windows.getOverlayBounds(parseOverlayId(overlayId))
  )

  handle(IPC.setOverlayBounds, (overlayId, bounds): OverlayBounds =>
    dependencies.windows.setOverlayBounds(parseOverlayId(overlayId), parseBounds(bounds))
  )

  handle(IPC.setActivityEnabled, (enabled): AppSettings =>
    dependencies.setActivityEnabled(requireBoolean(enabled))
  )

  handle(IPC.setActivityPlatform, (platform, activityId): AppSettings =>
    dependencies.setActivityPlatform(parsePlatform(platform), parseActivityId(activityId))
  )

  handle(IPC.updateActivitySettings, (activityId, patch): AppSettings =>
    dependencies.updateActivitySettings(parseActivityId(activityId), parseActivityPatch(patch))
  )

  handle(IPC.setActivityMode, (activityId, mode): AppSettings =>
    dependencies.setActivityMode(parseActivityId(activityId), parseOverlayMode(mode))
  )

  handle(IPC.getActivityStates, (): ActivityRuntimeState[] =>
    dependencies.windows.getActivityStates()
  )

  handle(IPC.getActivityBounds, (activityId): OverlayBounds =>
    dependencies.windows.getActivityBounds(parseActivityId(activityId))
  )

  handle(IPC.setActivityBounds, (activityId, bounds): OverlayBounds =>
    dependencies.windows.setActivityBounds(parseActivityId(activityId), parseBounds(bounds))
  )

  handle(IPC.resetActivityPosition, (activityId): AppSettings =>
    dependencies.resetActivityPosition(parseActivityId(activityId))
  )

  handle(IPC.toggleActivity, (activityId): boolean =>
    dependencies.toggleActivity(parseOptionalActivityId(activityId))
  )

  handle(IPC.isActivityVisible, (activityId): boolean =>
    dependencies.windows.isActivityVisible(parseOptionalActivityId(activityId))
  )

  handle(IPC.togglePopupWindow, (overlayId): boolean =>
    dependencies.togglePopupWindow(parseOptionalOverlayId(overlayId))
  )

  handle(IPC.toggleActivityPopup, (activityId): boolean =>
    dependencies.toggleActivityPopup(parseOptionalActivityId(activityId))
  )

  handle(IPC.getPopupStates, (): PopupStates => dependencies.windows.getPopupStates())

  handle(IPC.getRecentActivity, (): ActivityEvent[] => dependencies.activityStore.getAll())

  handle(IPC.getShortcuts, (): ShortcutsStatus => dependencies.shortcuts.getStatus())

  handle(IPC.setShortcut, (action, accelerator): ShortcutsStatus =>
    dependencies.setShortcut(parseShortcutAction(action), parseAccelerator(accelerator))
  )

  handle(IPC.resetShortcuts, (): ShortcutsStatus => dependencies.resetShortcuts())

  handle(IPC.getTwitchStatus, (): TwitchStatus => dependencies.twitch.getStatus())

  handle(IPC.setTwitchChannel, (channel): Promise<TwitchStatus> =>
    dependencies.setTwitchChannel(parseTwitchChannel(channel))
  )

  handle(IPC.connectTwitch, (): Promise<TwitchStatus> => dependencies.connectTwitch())

  handle(IPC.disconnectTwitch, (): Promise<TwitchStatus> => dependencies.disconnectTwitch())

  handle(IPC.getYouTubeStatus, (): YouTubeStatus => dependencies.youtube.getStatus())

  handle(IPC.setYouTubeChannel, (channel): Promise<YouTubeStatus> =>
    dependencies.setYouTubeChannel(parseYouTubeChannel(channel))
  )

  handle(IPC.connectYouTube, (): Promise<YouTubeStatus> => dependencies.connectYouTube())

  handle(IPC.disconnectYouTube, (): Promise<YouTubeStatus> => dependencies.disconnectYouTube())

  handle(IPC.getTikTokStatus, (): TikTokStatus => dependencies.tiktok.getStatus())

  handle(IPC.setTikTokUsername, (username): Promise<TikTokStatus> =>
    dependencies.setTikTokUsername(parseTikTokUsername(username))
  )

  handle(IPC.connectTikTok, (): Promise<TikTokStatus> => dependencies.connectTikTok())

  handle(IPC.disconnectTikTok, (): Promise<TikTokStatus> => dependencies.disconnectTikTok())

  handle(IPC.copyText, (text): void => {
    clipboard.writeText(parseClipboardText(text))
  })

  handle(IPC.toggleOverlay, (overlayId): boolean => {
    const visible = dependencies.windows.toggleOverlay(parseOptionalOverlayId(overlayId))
    dependencies.notifySettingsChanged()
    return visible
  })

  handle(IPC.showOverlay, (overlayId): boolean => {
    dependencies.windows.showOverlay(parseOptionalOverlayId(overlayId))
    dependencies.notifySettingsChanged()
    return true
  })

  handle(IPC.hideOverlay, (overlayId): boolean => {
    dependencies.windows.hideOverlay(parseOptionalOverlayId(overlayId))
    dependencies.notifySettingsChanged()
    return false
  })

  handle(IPC.isOverlayVisible, (overlayId): boolean =>
    dependencies.windows.isOverlayVisible(parseOptionalOverlayId(overlayId))
  )

  handle(IPC.openSettings, (): void => {
    dependencies.windows.openSettings()
  })

  handle(IPC.resetOverlayPosition, (overlayId): AppSettings =>
    dependencies.resetOverlayPosition(parseOverlayId(overlayId))
  )

  handle(IPC.openDataFolder, async (): Promise<void> => {
    const error = await shell.openPath(app.getPath('userData'))
    if (error) {
      throw new Error(error)
    }
  })

  handle(IPC.openLogFolder, async (): Promise<void> => {
    const file = getLogFilePath()
    if (file && existsSync(file)) {
      shell.showItemInFolder(file)
      return
    }
    const directory = join(app.getPath('userData'), 'logs')
    mkdirSync(directory, { recursive: true })
    const error = await shell.openPath(directory)
    if (error) {
      throw new Error(error)
    }
  })

  handle(IPC.copyDiagnostics, (): void => {
    clipboard.writeText(buildDiagnosticsReport(dependencies))
  })

  handle(IPC.getUpdateState, (): UpdateState => dependencies.getUpdateState())

  handle(IPC.checkForUpdates, (): Promise<UpdateState> => dependencies.checkForUpdates())

  handle(IPC.installUpdate, (): void => {
    dependencies.installUpdate()
  })

  handle(IPC.downloadUpdate, (): Promise<void> => dependencies.downloadUpdate())

  handle(IPC.hideUpdatePrompt, (): void => {
    dependencies.hideUpdatePrompt()
  })

  handle(IPC.openOnboarding, (): void => {
    dependencies.openOnboarding()
  })

  handle(IPC.completeOnboarding, (): void => {
    dependencies.completeOnboarding()
  })

  handle(IPC.quit, (): void => {
    dependencies.quit()
  })
}
