import { contextBridge, ipcRenderer } from 'electron'
import { IPC } from '../shared/constants'
import type {
  ActivityEvent,
  ActivitySettingsPatch,
  AppInfo,
  AppSettings,
  ChatApi,
  ChatMessage,
  OverlayAppearance,
  OverlayBounds,
  OverlayMode,
  OverlayRuntimeState,
  Platform,
  SettingsChangedPayload,
  ShortcutsStatus,
  TikTokStatus,
  TwitchStatus,
  UpdateState,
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
  setTheme: (theme) => ipcRenderer.invoke(IPC.setTheme, theme) as Promise<AppSettings>,
  setLanguage: (language) => ipcRenderer.invoke(IPC.setLanguage, language) as Promise<AppSettings>,
  setPlatformOverlay: (platform, overlayId) =>
    ipcRenderer.invoke(IPC.setPlatformOverlay, platform, overlayId) as Promise<AppSettings>,
  updateAppearance: (overlayId, patch) =>
    ipcRenderer.invoke(IPC.updateAppearance, overlayId, patch) as Promise<AppSettings>,
  getOverlayStates: () =>
    ipcRenderer.invoke(IPC.getOverlayStates) as Promise<OverlayRuntimeState[]>,
  setOverlayMode: (overlayId, mode) =>
    ipcRenderer.invoke(IPC.setOverlayMode, overlayId, mode) as Promise<AppSettings>,
  getOverlayBounds: (overlayId) =>
    ipcRenderer.invoke(IPC.getOverlayBounds, overlayId) as Promise<OverlayBounds>,
  setOverlayBounds: (overlayId, bounds) =>
    ipcRenderer.invoke(IPC.setOverlayBounds, overlayId, bounds) as Promise<OverlayBounds>,
  setActivityEnabled: (enabled) =>
    ipcRenderer.invoke(IPC.setActivityEnabled, enabled) as Promise<AppSettings>,
  updateActivitySettings: (patch) =>
    ipcRenderer.invoke(IPC.updateActivitySettings, patch) as Promise<AppSettings>,
  setActivityMode: (mode) =>
    ipcRenderer.invoke(IPC.setActivityMode, mode) as Promise<AppSettings>,
  getActivityBounds: () => ipcRenderer.invoke(IPC.getActivityBounds) as Promise<OverlayBounds>,
  setActivityBounds: (bounds) =>
    ipcRenderer.invoke(IPC.setActivityBounds, bounds) as Promise<OverlayBounds>,
  resetActivityPosition: () =>
    ipcRenderer.invoke(IPC.resetActivityPosition) as Promise<AppSettings>,
  toggleActivity: () => ipcRenderer.invoke(IPC.toggleActivity) as Promise<boolean>,
  isActivityVisible: () => ipcRenderer.invoke(IPC.isActivityVisible) as Promise<boolean>,
  getRecentActivity: () => ipcRenderer.invoke(IPC.getRecentActivity) as Promise<ActivityEvent[]>,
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
  toggleOverlay: (overlayId) =>
    ipcRenderer.invoke(IPC.toggleOverlay, overlayId) as Promise<boolean>,
  showOverlay: (overlayId) =>
    ipcRenderer.invoke(IPC.showOverlay, overlayId) as Promise<boolean>,
  hideOverlay: (overlayId) =>
    ipcRenderer.invoke(IPC.hideOverlay, overlayId) as Promise<boolean>,
  isOverlayVisible: (overlayId) =>
    ipcRenderer.invoke(IPC.isOverlayVisible, overlayId) as Promise<boolean>,
  openSettings: () => ipcRenderer.invoke(IPC.openSettings) as Promise<void>,
  openOnboarding: () => ipcRenderer.invoke(IPC.openOnboarding) as Promise<void>,
  completeOnboarding: () => ipcRenderer.invoke(IPC.completeOnboarding) as Promise<void>,
  resetOverlayPosition: (overlayId) =>
    ipcRenderer.invoke(IPC.resetOverlayPosition, overlayId) as Promise<AppSettings>,
  openDataFolder: () => ipcRenderer.invoke(IPC.openDataFolder) as Promise<void>,
  quit: () => ipcRenderer.invoke(IPC.quit) as Promise<void>,
  getUpdateState: () => ipcRenderer.invoke(IPC.getUpdateState) as Promise<UpdateState>,
  checkForUpdates: () => ipcRenderer.invoke(IPC.checkForUpdates) as Promise<UpdateState>,
  installUpdate: () => ipcRenderer.invoke(IPC.installUpdate) as Promise<void>,
  downloadUpdate: () => ipcRenderer.invoke(IPC.downloadUpdate) as Promise<void>,
  hideUpdatePrompt: () => ipcRenderer.invoke(IPC.hideUpdatePrompt) as Promise<void>,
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
  onActivity: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, activity: ActivityEvent): void => {
      callback(activity)
    }
    ipcRenderer.on(IPC.activityEvent, listener)
    return () => ipcRenderer.removeListener(IPC.activityEvent, listener)
  },
  onActivityClear: (callback) => {
    const listener = (): void => callback()
    ipcRenderer.on(IPC.activityClear, listener)
    return () => ipcRenderer.removeListener(IPC.activityClear, listener)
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
  },
  onUpdateState: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, state: UpdateState): void => {
      callback(state)
    }
    ipcRenderer.on(IPC.updateState, listener)
    return () => ipcRenderer.removeListener(IPC.updateState, listener)
  }
}

contextBridge.exposeInMainWorld('api', api)
