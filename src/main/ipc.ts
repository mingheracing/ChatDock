import { app, clipboard, ipcMain, shell } from 'electron'
import { IPC } from '../shared/constants'
import type {
  AppInfo,
  AppSettings,
  ChatMessage,
  OverlayAppearance,
  OverlayBounds,
  ShortcutsStatus,
  TwitchStatus
} from '../shared/types'
import type { ChatStore } from './chat-store'
import type { ConfigStore } from './config'
import type { ShortcutManager } from './shortcuts'
import type { TwitchService } from './twitch/service'
import type { WindowManager } from './windows'

export interface IpcDependencies {
  config: ConfigStore
  chatStore: ChatStore
  windows: WindowManager
  shortcuts: ShortcutManager
  twitch: TwitchService
  setDemoMode: (enabled: boolean) => AppSettings
  setEditMode: (enabled: boolean) => boolean
  setExcludeFromCapture: (enabled: boolean) => AppSettings
  updateAppearance: (patch: Partial<OverlayAppearance>) => AppSettings
  setTwitchClientId: (clientId: string) => Promise<TwitchStatus>
  connectTwitch: () => Promise<TwitchStatus>
  disconnectTwitch: () => Promise<TwitchStatus>
  openTwitchVerification: () => Promise<void>
  notifySettingsChanged: () => void
  quit: () => void
}

function requireBoolean(value: unknown): boolean {
  if (typeof value !== 'boolean') {
    throw new Error('Valore non valido.')
  }
  return value
}

function parseClientId(value: unknown): string {
  if (typeof value !== 'string') {
    throw new Error('Client ID non valido.')
  }
  const trimmed = value.trim()
  if (trimmed === '') {
    return ''
  }
  if (!/^[A-Za-z0-9]{8,64}$/.test(trimmed)) {
    throw new Error(
      'Client ID non valido: deve contenere solo lettere e numeri, da 8 a 64 caratteri.'
    )
  }
  return trimmed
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
    userDataPath: app.getPath('userData')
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

  handle(IPC.updateAppearance, (patch): AppSettings =>
    dependencies.updateAppearance(parseAppearancePatch(patch))
  )

  handle(IPC.getEditMode, (): boolean => dependencies.windows.getEditMode())

  handle(IPC.setEditMode, (enabled): boolean =>
    dependencies.setEditMode(requireBoolean(enabled))
  )

  handle(IPC.getOverlayBounds, (): OverlayBounds => dependencies.windows.getOverlayBounds())

  handle(IPC.setOverlayBounds, (bounds): OverlayBounds =>
    dependencies.windows.setOverlayBounds(parseBounds(bounds))
  )

  handle(IPC.getShortcuts, (): ShortcutsStatus => dependencies.shortcuts.getStatus())

  handle(IPC.getTwitchStatus, (): TwitchStatus => dependencies.twitch.getStatus())

  handle(IPC.setTwitchClientId, (clientId): Promise<TwitchStatus> =>
    dependencies.setTwitchClientId(parseClientId(clientId))
  )

  handle(IPC.connectTwitch, (): Promise<TwitchStatus> => dependencies.connectTwitch())

  handle(IPC.disconnectTwitch, (): Promise<TwitchStatus> => dependencies.disconnectTwitch())

  handle(IPC.openTwitchVerification, (): Promise<void> =>
    dependencies.openTwitchVerification()
  )

  handle(IPC.copyText, (text): void => {
    clipboard.writeText(parseClipboardText(text))
  })

  handle(IPC.toggleOverlay, (): boolean => {
    const visible = dependencies.windows.toggleOverlay()
    dependencies.notifySettingsChanged()
    return visible
  })

  handle(IPC.showOverlay, (): boolean => {
    dependencies.windows.showOverlay()
    dependencies.notifySettingsChanged()
    return true
  })

  handle(IPC.hideOverlay, (): boolean => {
    dependencies.windows.hideOverlay()
    dependencies.notifySettingsChanged()
    return false
  })

  handle(IPC.isOverlayVisible, (): boolean => dependencies.windows.isOverlayVisible())

  handle(IPC.openSettings, (): void => {
    dependencies.windows.openSettings()
  })

  handle(IPC.resetOverlayPosition, (): AppSettings => {
    const settings = dependencies.windows.resetOverlayPosition()
    dependencies.notifySettingsChanged()
    return settings
  })

  handle(IPC.openDataFolder, async (): Promise<void> => {
    const error = await shell.openPath(app.getPath('userData'))
    if (error) {
      throw new Error(error)
    }
  })

  handle(IPC.quit, (): void => {
    dependencies.quit()
  })
}
