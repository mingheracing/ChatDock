import { contextBridge, ipcRenderer } from 'electron'
import { IPC } from '../shared/constants'
import type {
  AppInfo,
  AppSettings,
  ChatApi,
  ChatMessage,
  OverlayAppearance,
  OverlayBounds,
  SettingsChangedPayload,
  ShortcutsStatus,
  TikTokStatus,
  TwitchStatus,
  YouTubeStatus
} from '../shared/types'

const api: ChatApi = {
  getAppInfo: () => ipcRenderer.invoke(IPC.getAppInfo) as Promise<AppInfo>,
  getSettings: () => ipcRenderer.invoke(IPC.getSettings) as Promise<AppSettings>,
  getRecentMessages: () => ipcRenderer.invoke(IPC.getRecentMessages) as Promise<ChatMessage[]>,
  setDemoMode: (enabled) => ipcRenderer.invoke(IPC.setDemoMode, enabled) as Promise<AppSettings>,
  setStartWithWindows: (enabled) =>
    ipcRenderer.invoke(IPC.setStartWithWindows, enabled) as Promise<AppSettings>,
  setExcludeFromCapture: (enabled) =>
    ipcRenderer.invoke(IPC.setExcludeFromCapture, enabled) as Promise<AppSettings>,
  setTwitchSharedChatIcons: (enabled) =>
    ipcRenderer.invoke(IPC.setTwitchSharedChatIcons, enabled) as Promise<AppSettings>,
  updateAppearance: (patch) =>
    ipcRenderer.invoke(IPC.updateAppearance, patch) as Promise<AppSettings>,
  getEditMode: () => ipcRenderer.invoke(IPC.getEditMode) as Promise<boolean>,
  setEditMode: (enabled) => ipcRenderer.invoke(IPC.setEditMode, enabled) as Promise<boolean>,
  getOverlayBounds: () => ipcRenderer.invoke(IPC.getOverlayBounds) as Promise<OverlayBounds>,
  setOverlayBounds: (bounds) =>
    ipcRenderer.invoke(IPC.setOverlayBounds, bounds) as Promise<OverlayBounds>,
  getShortcuts: () => ipcRenderer.invoke(IPC.getShortcuts) as Promise<ShortcutsStatus>,
  getTwitchStatus: () => ipcRenderer.invoke(IPC.getTwitchStatus) as Promise<TwitchStatus>,
  setTwitchChannel: (channel) =>
    ipcRenderer.invoke(IPC.setTwitchChannel, channel) as Promise<TwitchStatus>,
  connectTwitch: () => ipcRenderer.invoke(IPC.connectTwitch) as Promise<TwitchStatus>,
  disconnectTwitch: () => ipcRenderer.invoke(IPC.disconnectTwitch) as Promise<TwitchStatus>,
  getYouTubeStatus: () => ipcRenderer.invoke(IPC.getYouTubeStatus) as Promise<YouTubeStatus>,
  setYouTubeChannel: (channel) =>
    ipcRenderer.invoke(IPC.setYouTubeChannel, channel) as Promise<YouTubeStatus>,
  connectYouTube: () => ipcRenderer.invoke(IPC.connectYouTube) as Promise<YouTubeStatus>,
  disconnectYouTube: () => ipcRenderer.invoke(IPC.disconnectYouTube) as Promise<YouTubeStatus>,
  getTikTokStatus: () => ipcRenderer.invoke(IPC.getTikTokStatus) as Promise<TikTokStatus>,
  setTikTokUsername: (username) =>
    ipcRenderer.invoke(IPC.setTikTokUsername, username) as Promise<TikTokStatus>,
  connectTikTok: () => ipcRenderer.invoke(IPC.connectTikTok) as Promise<TikTokStatus>,
  disconnectTikTok: () => ipcRenderer.invoke(IPC.disconnectTikTok) as Promise<TikTokStatus>,
  copyText: (text) => ipcRenderer.invoke(IPC.copyText, text) as Promise<void>,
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
  onMessageUpdated: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, message: ChatMessage): void => {
      callback(message)
    }
    ipcRenderer.on(IPC.chatMessageUpdated, listener)
    return () => ipcRenderer.removeListener(IPC.chatMessageUpdated, listener)
  },
  onMessageRemoved: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, messageId: string): void => {
      callback(messageId)
    }
    ipcRenderer.on(IPC.chatMessageRemoved, listener)
    return () => ipcRenderer.removeListener(IPC.chatMessageRemoved, listener)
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
