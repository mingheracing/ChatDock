export type Platform = 'twitch' | 'youtube' | 'tiktok'

/** Modalità dell'overlay: trasparente sopra le app oppure finestra nera con bordi. */
export type OverlayMode = 'transparent' | 'window'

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

/** Canale Twitch da cui arriva un messaggio durante una chat condivisa. */
export interface ChatSourceChannel {
  id: string
  name?: string
  avatarUrl?: string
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
  /** Fonte della chat (per YouTube può essere il canale o il link della diretta). */
  source?: string
  /** Presente solo per i messaggi di una chat condivisa Twitch. */
  sourceChannel?: ChatSourceChannel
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
  /** Dimensione del testo dei messaggi in pixel, da 12 a 56. */
  fontSize: number
  /** Dopo quanti secondi un messaggio scompare, da 10 a 300. */
  messageDurationSeconds: number
}

export interface AppSettings {
  demoMode: boolean
  startWithWindows: boolean
  excludeFromCapture: boolean
  /** Modalità scelta per l'overlay; viene ricordata al riavvio. */
  overlayMode: OverlayMode
  /** Mostra la foto del canale di origine nei messaggi della chat condivisa Twitch. */
  twitchSharedChatIcons: boolean
  appearance: OverlayAppearance
  overlayBounds: OverlayBounds
  /** Canale Twitch di cui leggere la chat pubblica, senza login. */
  twitchChannel: string
  /** Canali e/o link di dirette YouTube, separati da una riga nuova. */
  youtubeChannel: string
  /** Username TikTok di cui leggere la chat pubblica, senza login. */
  tiktokUsername: string
}

export type TwitchConnectionState = 'disconnected' | 'connecting' | 'connected' | 'error'

export interface TwitchStatus {
  state: TwitchConnectionState
  channel: string | null
  live: boolean
  message: string | null
}

export type YouTubeConnectionState = 'disconnected' | 'connecting' | 'connected' | 'error'

export interface YouTubeStatus {
  state: YouTubeConnectionState
  channel: string | null
  live: boolean
  message: string | null
}

export type TikTokConnectionState = 'disconnected' | 'connecting' | 'connected' | 'error'

export interface TikTokStatus {
  state: TikTokConnectionState
  channel: string | null
  live: boolean
  message: string | null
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
  youtube: YouTubeStatus
  tiktok: TikTokStatus
}

export interface ChatApi {
  getAppInfo: () => Promise<AppInfo>
  getSettings: () => Promise<AppSettings>
  getRecentMessages: () => Promise<ChatMessage[]>
  setDemoMode: (enabled: boolean) => Promise<AppSettings>
  setStartWithWindows: (enabled: boolean) => Promise<AppSettings>
  setExcludeFromCapture: (enabled: boolean) => Promise<AppSettings>
  setTwitchSharedChatIcons: (enabled: boolean) => Promise<AppSettings>
  updateAppearance: (patch: Partial<OverlayAppearance>) => Promise<AppSettings>
  getEditMode: () => Promise<boolean>
  setEditMode: (enabled: boolean) => Promise<boolean>
  getOverlayBounds: () => Promise<OverlayBounds>
  setOverlayBounds: (bounds: OverlayBounds) => Promise<OverlayBounds>
  getShortcuts: () => Promise<ShortcutsStatus>
  getTwitchStatus: () => Promise<TwitchStatus>
  setTwitchChannel: (channel: string) => Promise<TwitchStatus>
  connectTwitch: () => Promise<TwitchStatus>
  disconnectTwitch: () => Promise<TwitchStatus>
  getYouTubeStatus: () => Promise<YouTubeStatus>
  setYouTubeChannel: (channel: string) => Promise<YouTubeStatus>
  connectYouTube: () => Promise<YouTubeStatus>
  disconnectYouTube: () => Promise<YouTubeStatus>
  getTikTokStatus: () => Promise<TikTokStatus>
  setTikTokUsername: (username: string) => Promise<TikTokStatus>
  connectTikTok: () => Promise<TikTokStatus>
  disconnectTikTok: () => Promise<TikTokStatus>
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
  onMessageUpdated: (callback: (message: ChatMessage) => void) => () => void
  onMessageRemoved: (callback: (messageId: string) => void) => () => void
  onClear: (callback: () => void) => () => void
  onSettingsChanged: (callback: (payload: SettingsChangedPayload) => void) => () => void
}
