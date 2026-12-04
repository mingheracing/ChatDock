import { contextBridge, ipcRenderer } from 'electron'
import { IPC } from '../shared/constants'
import type {
  AppInfo,
  AppSettings,
  ChatApi,
  ChatMessage,
  SettingsChangedPayload
} from '../shared/types'

const api: ChatApi = {
  getAppInfo: () => ipcRenderer.invoke(IPC.getAppInfo) as Promise<AppInfo>,
  getSettings: () => ipcRenderer.invoke(IPC.getSettings) as Promise<AppSettings>,
  getRecentMessages: () => ipcRenderer.invoke(IPC.getRecentMessages) as Promise<ChatMessage[]>,
  setDemoMode: (enabled) => ipcRenderer.invoke(IPC.setDemoMode, enabled) as Promise<AppSettings>,
  setStartWithWindows: (enabled) =>
    ipcRenderer.invoke(IPC.setStartWithWindows, enabled) as Promise<AppSettings>,
  toggleOverlay: () => ipcRenderer.invoke(IPC.toggleOverlay) as Promise<boolean>,
  showOverlay: () => ipcRenderer.invoke(IPC.showOverlay) as Promise<boolean>,
  hideOverlay: () => ipcRenderer.invoke(IPC.hideOverlay) as Promise<boolean>,
  isOverlayVisible: () => ipcRenderer.invoke(IPC.isOverlayVisible) as Promise<boolean>,
  openSettings: () => ipcRenderer.invoke(IPC.openSettings) as Promise<void>,
  resetOverlayPosition: () =>
    ipcRenderer.invoke(IPC.resetOverlayPosition) as Promise<AppSettings>,
  openDataFolder: () => ipcRenderer.invoke(IPC.openDataFolder) as Promise<void>,
  quit: () => ipcRenderer.invoke(IPC.quit) as Promise<void>,
  onMessage: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, message: ChatMessage): void => {
      callback(message)
    }
    ipcRenderer.on(IPC.chatMessage, listener)
    return () => ipcRenderer.removeListener(IPC.chatMessage, listener)
  },
  onClear: (callback) => {
    const listener = (): void => callback()
    ipcRenderer.on(IPC.chatClear, listener)
    return () => ipcRenderer.removeListener(IPC.chatClear, listener)
  },
  onSettingsChanged: (callback) => {
    const listener = (
      _event: Electron.IpcRendererEvent,
      payload: SettingsChangedPayload
    ): void => {
      callback(payload)
    }
    ipcRenderer.on(IPC.settingsChanged, listener)
    return () => ipcRenderer.removeListener(IPC.settingsChanged, listener)
  }
}

contextBridge.exposeInMainWorld('api', api)
