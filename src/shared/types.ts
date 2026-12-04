export type Platform = 'twitch' | 'youtube' | 'tiktok'

export type BadgeType = 'moderator' | 'subscriber' | 'owner' | 'verified' | 'vip'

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

export type ChatPart =
  | { type: 'text'; text: string }
  | { type: 'emote'; name: string; url: string }

export interface ChatMessage {
  id: string
  platform: Platform
  channel: string
  author: ChatAuthor
  text: string
  /** Parti strutturate (testo ed emote). Se assenti si usa `text`. */
  parts?: ChatPart[]
  timestamp: number
}

export interface OverlayBounds {
  x?: number
  y?: number
  width: number
  height: number
}

export interface OverlayAppearance {
  /** Opacità dello sfondo dell'overlay, da 0 a 100. */
  backgroundOpacity: number
  /** Dimensione del testo dei messaggi in pixel, da 12 a 24. */
  fontSize: number
  /** Dopo quanti secondi un messaggio scompare, da 10 a 300. */
  messageDurationSeconds: number
}

export interface AppSettings {
  demoMode: boolean
  startWithWindows: boolean
  excludeFromCapture: boolean
  appearance: OverlayAppearance
  overlayBounds: OverlayBounds
  /** Client ID dell'app Twitch creata dall'utente (non è un segreto). */
  twitchClientId: string
}

export type TwitchConnectionState =
  | 'disconnected'
  | 'waiting-for-user'
  | 'connecting'
  | 'connected'
  | 'error'

export interface TwitchStatus {
  state: TwitchConnectionState
  login: string | null
  live: boolean
  message: string | null
  deviceCode: string | null
  verificationUri: string | null
  hasToken: boolean
  clientId: string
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

export type ShortcutAction = 'editMode' | 'toggleOverlay' | 'openSettings'

export interface ShortcutInfo {
  action: ShortcutAction
  accelerator: string
  registered: boolean
}

export type ShortcutsStatus = Record<ShortcutAction, ShortcutInfo>

export interface SettingsChangedPayload {
  settings: AppSettings
  overlayVisible: boolean
  editMode: boolean
  shortcuts: ShortcutsStatus
  twitch: TwitchStatus
}

export interface ChatApi {
  getAppInfo: () => Promise<AppInfo>
  getSettings: () => Promise<AppSettings>
  getRecentMessages: () => Promise<ChatMessage[]>
  setDemoMode: (enabled: boolean) => Promise<AppSettings>
  setStartWithWindows: (enabled: boolean) => Promise<AppSettings>
  setExcludeFromCapture: (enabled: boolean) => Promise<AppSettings>
  updateAppearance: (patch: Partial<OverlayAppearance>) => Promise<AppSettings>
  getEditMode: () => Promise<boolean>
  setEditMode: (enabled: boolean) => Promise<boolean>
  getOverlayBounds: () => Promise<OverlayBounds>
  setOverlayBounds: (bounds: OverlayBounds) => Promise<OverlayBounds>
  getShortcuts: () => Promise<ShortcutsStatus>
  getTwitchStatus: () => Promise<TwitchStatus>
  setTwitchClientId: (clientId: string) => Promise<TwitchStatus>
  connectTwitch: () => Promise<TwitchStatus>
  disconnectTwitch: () => Promise<TwitchStatus>
  openTwitchVerification: () => Promise<void>
  copyText: (text: string) => Promise<void>
  toggleOverlay: () => Promise<boolean>
  showOverlay: () => Promise<boolean>
  hideOverlay: () => Promise<boolean>
  isOverlayVisible: () => Promise<boolean>
  openSettings: () => Promise<void>
  resetOverlayPosition: () => Promise<AppSettings>
  openDataFolder: () => Promise<void>
  quit: () => Promise<void>
  onMessage: (callback: (message: ChatMessage) => void) => () => void
  onMessageRemoved: (callback: (messageId: string) => void) => () => void
  onClear: (callback: () => void) => () => void
  onSettingsChanged: (callback: (payload: SettingsChangedPayload) => void) => () => void
}
