export type Platform = 'twitch' | 'youtube' | 'tiktok'

/** Modalità dell'overlay: trasparente sopra le app oppure Edit Mode (nero con bordo). */
export type OverlayMode = 'transparent' | 'window'

/** Tema delle finestre dell'app (l'overlay resta sempre scuro). */
export type AppTheme = 'dark' | 'light' | 'system'

/** Lingua dell'interfaccia. Per ora è disponibile solo l'italiano. */
export type AppLanguage = 'it'

/** Stato del controllo aggiornamenti. */
export type UpdatePhase =
  | 'disabled'
  | 'idle'
  | 'checking'
  | 'available'
  | 'downloading'
  | 'downloaded'
  | 'up-to-date'
  | 'error'

export interface UpdateState {
  phase: UpdatePhase
  currentVersion: string
  /** Versione trovata sul server, se c'è. */
  version: string | null
  /** Avanzamento del download, da 0 a 100. */
  percent: number
  message: string | null
  /** Cosa cambia nella nuova versione, come scritto nella release di GitHub. */
  notes: string | null
  /** Ora dell'ultimo controllo riuscito (millisecondi). */
  lastCheck: number | null
  canCheck: boolean
  /** C'è una versione nuova da scaricare e installare. */
  canDownload: boolean
  /** Il download è finito e si può installare subito. */
  canInstall: boolean
}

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
  /** Mostra il riquadro stondato dietro ogni messaggio o evento. */
  showMessageBackground: boolean
}

/** Una finestra della chat. Le piattaforme sono divise tra gli overlay. */
export interface OverlaySlot {
  /** Numero dell'overlay: 1, 2 oppure 3. */
  id: number
  /** Piattaforme mostrate in questa finestra. */
  platforms: Platform[]
  /** Modalità scelta per questa finestra, ricordata al riavvio. */
  mode: OverlayMode
  /** Posizione e dimensione scelte per questa finestra. */
  bounds: OverlayBounds
  /** Posizione e dimensione della Finestra normale (stile chat popup) di questa chat. */
  popupBounds: OverlayBounds
  /** Opacità, testo e durata dei messaggi di questa finestra. */
  appearance: OverlayAppearance
}

/** Stato momentaneo di una finestra: se in questo momento è visibile. */
export interface OverlayRuntimeState {
  id: number
  visible: boolean
}

/** Tipo di evento mostrato nell'activity feed. */
export type ActivityKind =
  | 'sub'
  | 'resub'
  | 'subgift'
  | 'raid'
  | 'bits'
  | 'superchat'
  | 'member'
  | 'membergift'
  | 'gift'
  | 'subTiktok'

/** Un evento (abbonamento, regalo, raid, bit) mostrato nel feed separato. */
export interface ActivityEvent {
  id: string
  platform: Platform
  kind: ActivityKind
  /** Chi ha fatto l'evento (per i raid: il canale che arriva). */
  author: string
  /** Testo già pronto da mostrare, in italiano. */
  text: string
  /** Bit inviati oppure numero di abbonamenti regalati. */
  amount?: number
  /** Mesi di abbonamento per i rinnovi. */
  months?: number
  /** Spettatori che arrivano con un raid. */
  viewers?: number
  timestamp: number
}

/** Una finestra del feed attività. Le piattaforme sono divise tra le finestre. */
export interface ActivitySlot {
  /** Numero della finestra: 1, 2 oppure 3. */
  id: number
  /** Piattaforme di cui mostrare gli eventi in questa finestra. */
  platforms: Platform[]
  /** Modalità scelta per questa finestra, ricordata al riavvio. */
  mode: OverlayMode
  /** Posizione e dimensione scelte per questa finestra. */
  bounds: OverlayBounds
  /** Posizione e dimensione della Finestra normale (stile chat popup) del feed. */
  popupBounds: OverlayBounds
  /** Opacità, testo e durata degli eventi di questa finestra. */
  appearance: OverlayAppearance
  /** Quanti eventi restano visibili insieme, da 1 a 10. */
  maxEvents: number
  /** Tipi di evento da mostrare in questa finestra. */
  events: Record<ActivityKind, boolean>
}

/** Impostazioni del feed attività: acceso/spento e fino a tre finestre. */
export interface ActivitySettings {
  enabled: boolean
  /** Le tre finestre disponibili; quelle senza piattaforme non vengono create. */
  activities: ActivitySlot[]
}

/** Stato momentaneo di una finestra del feed: se in questo momento è visibile. */
export interface ActivityRuntimeState {
  id: number
  visible: boolean
}

/** Stato delle Finestre normali (stile chat popup) di chat e feed. */
export interface PopupStates {
  overlays: OverlayRuntimeState[]
  activities: ActivityRuntimeState[]
}

export interface ActivitySettingsPatch {
  maxEvents?: number
  events?: Partial<Record<ActivityKind, boolean>>
  appearance?: Partial<OverlayAppearance>
}

export interface AppSettings {
  demoMode: boolean
  startWithWindows: boolean
  excludeFromCapture: boolean
  /** Tema delle finestre dell'app: scuro, chiaro o come Windows. */
  theme: AppTheme
  /** Lingua dell'interfaccia; per ora solo italiano. */
  language: AppLanguage
  /** Mostra la foto del canale di origine nei messaggi della chat condivisa Twitch. */
  twitchSharedChatIcons: boolean
  /** All'avvio chat e feed partono in modalità trasparente, senza Edit Mode. */
  startTransparent: boolean
  /** Le tre finestre disponibili; quelle senza piattaforme non vengono create. */
  overlays: OverlaySlot[]
  /** Feed attività separato: eventi di Twitch, YouTube e TikTok in più finestre. */
  activity: ActivitySettings
  /** Scorciatoie globali scelte dall'utente, per azione. */
  shortcuts: ShortcutMap
  /** Canale Twitch di cui leggere la chat pubblica, senza login. */
  twitchChannel: string
  /** Canali e/o link di dirette YouTube, separati da una riga nuova. */
  youtubeChannel: string
  /** Username TikTok di cui leggere la chat pubblica, senza login. */
  tiktokUsername: string
  /** Guida al primo avvio già vista (o saltata). */
  onboardingDone: boolean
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
  logPath: string
}

export type ShortcutAction =
  | 'editMode'
  | 'window'
  | 'toggleOverlay'
  | 'openSettings'
  | 'overlay1'
  | 'overlay2'
  | 'overlay3'
  | 'activity'

/** Acceleratore scelto per ogni scorciatoia, per esempio "Control+Alt+H". */
export type ShortcutMap = Record<ShortcutAction, string>

export interface ShortcutInfo {
  action: ShortcutAction
  accelerator: string
  registered: boolean
}

export type ShortcutsStatus = Record<ShortcutAction, ShortcutInfo>

export interface SettingsChangedPayload {
  settings: AppSettings
  overlayStates: OverlayRuntimeState[]
  /** Stato delle Finestre normali (stile chat popup) delle chat. */
  overlayPopups: OverlayRuntimeState[]
  /** Stato delle Finestre normali (stile chat popup) del feed attività. */
  activityPopups: ActivityRuntimeState[]
  activityStates: ActivityRuntimeState[]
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
  setStartTransparent: (enabled: boolean) => Promise<AppSettings>
  setTheme: (theme: AppTheme) => Promise<AppSettings>
  setLanguage: (language: AppLanguage) => Promise<AppSettings>
  /** Sposta una piattaforma in un altro overlay (1, 2 o 3). */
  setPlatformOverlay: (platform: Platform, overlayId: number) => Promise<AppSettings>
  updateAppearance: (overlayId: number, patch: Partial<OverlayAppearance>) => Promise<AppSettings>
  getOverlayStates: () => Promise<OverlayRuntimeState[]>
  /** Apre, mostra o nasconde la Finestra normale (stile chat popup) di una chat. */
  togglePopupWindow: (overlayId?: number) => Promise<boolean>
  /** Apre, mostra o nasconde la Finestra normale (stile chat popup) del feed. */
  toggleActivityPopup: (activityId?: number) => Promise<boolean>
  getPopupStates: () => Promise<PopupStates>
  setOverlayMode: (overlayId: number, mode: OverlayMode) => Promise<AppSettings>
  getOverlayBounds: (overlayId: number) => Promise<OverlayBounds>
  setOverlayBounds: (overlayId: number, bounds: OverlayBounds) => Promise<OverlayBounds>
  /** Attiva o spegne il feed attività. */
  setActivityEnabled: (enabled: boolean) => Promise<AppSettings>
  /** Sposta una piattaforma in un'altra finestra del feed (1, 2 o 3). */
  setActivityPlatform: (platform: Platform, activityId: number) => Promise<AppSettings>
  /** Cambia eventi mostrati, massimo eventi e aspetto di una finestra del feed. */
  updateActivitySettings: (activityId: number, patch: ActivitySettingsPatch) => Promise<AppSettings>
  setActivityMode: (activityId: number, mode: OverlayMode) => Promise<AppSettings>
  getActivityStates: () => Promise<ActivityRuntimeState[]>
  getActivityBounds: (activityId: number) => Promise<OverlayBounds>
  setActivityBounds: (activityId: number, bounds: OverlayBounds) => Promise<OverlayBounds>
  resetActivityPosition: (activityId: number) => Promise<AppSettings>
  toggleActivity: (activityId?: number) => Promise<boolean>
  isActivityVisible: (activityId?: number) => Promise<boolean>
  getRecentActivity: () => Promise<ActivityEvent[]>
  getShortcuts: () => Promise<ShortcutsStatus>
  /** Cambia una scorciatoia; restituisce lo stato aggiornato. */
  setShortcut: (action: ShortcutAction, accelerator: string) => Promise<ShortcutsStatus>
  /** Riporta tutte le scorciatoie ai valori predefiniti. */
  resetShortcuts: () => Promise<ShortcutsStatus>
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
  toggleOverlay: (overlayId?: number) => Promise<boolean>
  showOverlay: (overlayId?: number) => Promise<boolean>
  hideOverlay: (overlayId?: number) => Promise<boolean>
  isOverlayVisible: (overlayId?: number) => Promise<boolean>
  openSettings: () => Promise<void>
  openOnboarding: () => Promise<void>
  completeOnboarding: () => Promise<void>
  resetOverlayPosition: (overlayId: number) => Promise<AppSettings>
  openDataFolder: () => Promise<void>
  openLogFolder: () => Promise<void>
  copyDiagnostics: () => Promise<void>
  quit: () => Promise<void>
  getUpdateState: () => Promise<UpdateState>
  checkForUpdates: () => Promise<UpdateState>
  downloadUpdate: () => Promise<void>
  installUpdate: () => Promise<void>
  hideUpdatePrompt: () => Promise<void>
  onUpdateState: (callback: (state: UpdateState) => void) => () => void
  onMessage: (callback: (message: ChatMessage) => void) => () => void
  onMessageUpdated: (callback: (message: ChatMessage) => void) => () => void
  onMessageRemoved: (callback: (messageId: string) => void) => () => void
  onClear: (callback: () => void) => () => void
  onActivity: (callback: (event: ActivityEvent) => void) => () => void
  onActivityClear: (callback: () => void) => () => void
  onSettingsChanged: (callback: (payload: SettingsChangedPayload) => void) => () => void
}
