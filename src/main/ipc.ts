import { app, ipcMain, shell } from 'electron'
import { IPC } from '../shared/constants'
import type { AppInfo, AppSettings, ChatMessage } from '../shared/types'
import type { ChatStore } from './chat-store'
import type { ConfigStore } from './config'
import type { WindowManager } from './windows'

export interface IpcDependencies {
  config: ConfigStore
  chatStore: ChatStore
  windows: WindowManager
  setDemoMode: (enabled: boolean) => AppSettings
  notifySettingsChanged: () => void
  quit: () => void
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

  handle(IPC.setDemoMode, (enabled): AppSettings => {
    if (typeof enabled !== 'boolean') {
      throw new Error('Valore non valido.')
    }
    return dependencies.setDemoMode(enabled)
  })

  handle(IPC.setStartWithWindows, (enabled): AppSettings => {
    if (typeof enabled !== 'boolean') {
      throw new Error('Valore non valido.')
    }
    if (!app.isPackaged) {
      throw new Error('L’avvio con Windows è disponibile solo nell’app installata.')
    }
    app.setLoginItemSettings({
      openAtLogin: enabled,
      path: process.execPath,
      args: []
    })
    dependencies.config.update({ startWithWindows: enabled })
    dependencies.notifySettingsChanged()
    return dependencies.config.get()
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
