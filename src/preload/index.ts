import { contextBridge, ipcRenderer } from 'electron'
import { IPC } from '../shared/constants'
import type {
  ActivityEvent,
  ActivityRuntimeState,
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
  PopupStates,
  SettingsChangedPayload,
  ShortcutAction,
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
  setStartTransparent: (enabled) =>
    ipcRenderer.invoke(IPC.setStartTransparent, enabled) as Promise<AppSettings>,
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
  setActivityPlatform: (platform, activityId) =>
    ipcRenderer.invoke(IPC.setActivityPlatform, platform, activityId) as Promise<AppSettings>,
  updateActivitySettings: (activityId, patch) =>
    ipcRenderer.invoke(IPC.updateActivitySettings, activityId, patch) as Promise<AppSettings>,
  setActivityMode: (activityId, mode) =>
    ipcRenderer.invoke(IPC.setActivityMode, activityId, mode) as Promise<AppSettings>,
  getActivityStates: () =>
    ipcRenderer.invoke(IPC.getActivityStates) as Promise<ActivityRuntimeState[]>,
  getActivityBounds: (activityId) =>
    ipcRenderer.invoke(IPC.getActivityBounds, activityId) as Promise<OverlayBounds>,
  setActivityBounds: (activityId, bounds) =>
    ipcRenderer.invoke(IPC.setActivityBounds, activityId, bounds) as Promise<OverlayBounds>,
  resetActivityPosition: (activityId) =>
    ipcRenderer.invoke(IPC.resetActivityPosition, activityId) as Promise<AppSettings>,
  toggleActivity: (activityId) =>
    ipcRenderer.invoke(IPC.toggleActivity, activityId) as Promise<boolean>,
  isActivityVisible: (activityId) =>
    ipcRenderer.invoke(IPC.isActivityVisible, activityId) as Promise<boolean>,
  togglePopupWindow: (overlayId) =>
    ipcRenderer.invoke(IPC.togglePopupWindow, overlayId) as Promise<boolean>,
  toggleActivityPopup: (activityId) =>
    ipcRenderer.invoke(IPC.toggleActivityPopup, activityId) as Promise<boolean>,
  getPopupStates: () => ipcRenderer.invoke(IPC.getPopupStates) as Promise<PopupStates>,
  getRecentActivity: () => ipcRenderer.invoke(IPC.getRecentActivity) as Promise<ActivityEvent[]>,
  getShortcuts: () => ipcRenderer.invoke(IPC.getShortcuts) as Promise<ShortcutsStatus>,
  setShortcut: (action, accelerator) =>
    ipcRenderer.invoke(IPC.setShortcut, action, accelerator) as Promise<ShortcutsStatus>,
  resetShortcuts: () => ipcRenderer.invoke(IPC.resetShortcuts) as Promise<ShortcutsStatus>,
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
  openLogFolder: () => ipcRenderer.invoke(IPC.openLogFolder) as Promise<void>,
  copyDiagnostics: () => ipcRenderer.invoke(IPC.copyDiagnostics) as Promise<void>,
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
