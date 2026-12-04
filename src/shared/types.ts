export type Platform = 'twitch' | 'youtube' | 'tiktok'

export type BadgeType = 'moderator' | 'subscriber' | 'owner' | 'verified'

export interface AuthorBadge {
  type: BadgeType
  label: string
}

export interface ChatAuthor {
  id: string
  name: string
  color: string
  avatarInitial: string
  badges: AuthorBadge[]
}

export interface ChatMessage {
  id: string
  platform: Platform
  channel: string
  author: ChatAuthor
  text: string
  timestamp: number
}

export interface OverlayBounds {
  x?: number
  y?: number
  width: number
  height: number
}

export interface AppSettings {
  demoMode: boolean
  startWithWindows: boolean
  overlayBounds: OverlayBounds
}

export interface AppInfo {
  name: string
  version: string
  electron: string
  chrome: string
  node: string
  platform: string
  isPackaged: boolean
  userDataPath: string
}

export interface SettingsChangedPayload {
  demoMode: boolean
  startWithWindows: boolean
  overlayVisible: boolean
}

export interface ChatApi {
  getAppInfo: () => Promise<AppInfo>
  getSettings: () => Promise<AppSettings>
  getRecentMessages: () => Promise<ChatMessage[]>
  setDemoMode: (enabled: boolean) => Promise<AppSettings>
  setStartWithWindows: (enabled: boolean) => Promise<AppSettings>
  toggleOverlay: () => Promise<boolean>
  showOverlay: () => Promise<boolean>
  hideOverlay: () => Promise<boolean>
  isOverlayVisible: () => Promise<boolean>
  openSettings: () => Promise<void>
  resetOverlayPosition: () => Promise<AppSettings>
  openDataFolder: () => Promise<void>
  quit: () => Promise<void>
  onMessage: (callback: (message: ChatMessage) => void) => () => void
  onClear: (callback: () => void) => () => void
  onSettingsChanged: (callback: (payload: SettingsChangedPayload) => void) => () => void
}
