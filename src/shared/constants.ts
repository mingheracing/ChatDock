import type { ActivityKind, Platform } from './types'

export const APP_NAME = 'ChatDock'
export const APP_FULL_NAME = 'ChatDock - MultiChat Overlay'
export const APP_ID = 'com.streamchat.overlay'
export const APP_VERSION = '1.2.0'
// Repository GitHub pubblico da cui l'app scarica gli aggiornamenti.
// Se cambia il nome utente o il nome del repository, aggiornare anche
// publish.owner / publish.repo in electron-builder.yml.
// Finché owner vale UPDATE_REPO_PLACEHOLDER_OWNER l'app non contatta Internet.
export const UPDATE_REPO = {
  owner: 'mingheracing',
  repo: 'ChatDock'
} as const
export const UPDATE_REPO_PLACEHOLDER_OWNER = 'YOUR-GITHUB-NAME'
// Cartella della cache degli aggiornamenti sotto %LOCALAPPDATA%.
export const UPDATER_CACHE_DIR = 'chatdock-updater'
// Vecchi nomi usati per la cartella dati: servono a importare la configurazione
// salvata prima del cambio nome, così l'utente non perde le impostazioni.
export const LEGACY_APP_NAMES = ['Chat Unificata']

export const PLATFORM_META: Record<
  Platform,
  { label: string; color: string; softColor: string; short: string }
> = {
  twitch: {
    label: 'Twitch',
    color: '#9146ff',
    softColor: 'rgba(145, 70, 255, 0.16)',
    short: 'TW'
  },
  youtube: {
    label: 'YouTube',
    color: '#d92d20',
    softColor: 'rgba(217, 45, 32, 0.16)',
    short: 'YT'
  },
  tiktok: {
    label: 'TikTok',
    color: '#14c8c2',
    softColor: 'rgba(20, 200, 194, 0.14)',
    short: 'TT'
  }
}

export const ACTIVITY_KIND_META: Record<
  ActivityKind,
  { label: string; description: string }
> = {
  sub: {
    label: 'Nuovi abbonamenti',
    description: 'Quando qualcuno si abbona al canale.'
  },
  resub: {
    label: 'Rinnovi',
    description: 'Quando un abbonato rinnova, con i mesi raggiunti.'
  },
  subgift: {
    label: 'Abbonamenti regalati',
    description: 'Regali singoli e regali multipli alla community.'
  },
  raid: {
    label: 'Raid',
    description: 'Quando un altro canale arriva con i suoi spettatori.'
  },
  bits: {
    label: 'Bit (cheer)',
    description: 'Quando qualcuno invia bit con un messaggio.'
  },
  superchat: {
    label: 'Super Chat',
    description: 'Super Chat e Super Sticker su YouTube.'
  },
  member: {
    label: 'Nuovi membri',
    description: 'Quando qualcuno diventa membro del canale YouTube.'
  },
  membergift: {
    label: 'Abbonamenti regalati',
    description: 'Quando qualcuno regala abbonamenti alla community YouTube.'
  },
  gift: {
    label: 'Regali',
    description: 'Quando qualcuno invia un regalo su TikTok.'
  },
  subTiktok: {
    label: 'Abbonamenti',
    description: 'Quando qualcuno si abbona al canale TikTok (Super Fan).'
  }
}

/** Raggruppamento degli eventi per piattaforma nella scheda Feed attività. */
export const ACTIVITY_KIND_GROUPS: Array<{ label: string; kinds: ActivityKind[] }> = [
  { label: 'Twitch', kinds: ['sub', 'resub', 'subgift', 'raid', 'bits'] },
  { label: 'YouTube', kinds: ['superchat', 'member', 'membergift'] },
  { label: 'TikTok', kinds: ['gift', 'subTiktok'] }
]

export const IPC = {
  getAppInfo: 'app:get-info',
  getSettings: 'settings:get',
  setDemoMode: 'demo:set',
  setStartWithWindows: 'settings:set-start-with-windows',
  setExcludeFromCapture: 'settings:set-exclude-from-capture',
  setTheme: 'settings:set-theme',
  setLanguage: 'settings:set-language',
  setTwitchSharedChatIcons: 'settings:set-twitch-shared-chat-icons',
  setStartTransparent: 'settings:set-start-transparent',
  setPlatformOverlay: 'settings:set-platform-overlay',
  updateAppearance: 'settings:update-appearance',
  getOverlayStates: 'overlay:get-states',
  togglePopupWindow: 'popup:toggle',
  toggleActivityPopup: 'popup:toggle-activity',
  getPopupStates: 'popup:get-states',
  setOverlayMode: 'overlay:set-mode',
  getOverlayBounds: 'overlay:get-bounds',
  setOverlayBounds: 'overlay:set-bounds',
  setActivityEnabled: 'activity:set-enabled',
  setActivityPlatform: 'activity:set-platform',
  updateActivitySettings: 'activity:update-settings',
  setActivityMode: 'activity:set-mode',
  getActivityStates: 'activity:get-states',
  getActivityBounds: 'activity:get-bounds',
  setActivityBounds: 'activity:set-bounds',
  resetActivityPosition: 'activity:reset-position',
  toggleActivity: 'activity:toggle',
  isActivityVisible: 'activity:is-visible',
  getRecentActivity: 'activity:get-recent',
  getShortcuts: 'shortcuts:get',
  setShortcut: 'shortcuts:set',
  resetShortcuts: 'shortcuts:reset',
  getTwitchStatus: 'twitch:get-status',
  setTwitchChannel: 'twitch:set-channel',
  connectTwitch: 'twitch:connect',
  disconnectTwitch: 'twitch:disconnect',
  getYouTubeStatus: 'youtube:get-status',
  setYouTubeChannel: 'youtube:set-channel',
  connectYouTube: 'youtube:connect',
  disconnectYouTube: 'youtube:disconnect',
  getTikTokStatus: 'tiktok:get-status',
  setTikTokUsername: 'tiktok:set-username',
  connectTikTok: 'tiktok:connect',
  disconnectTikTok: 'tiktok:disconnect',
  copyText: 'app:copy-text',
  getRecentMessages: 'chat:get-recent',
  chatMessage: 'chat:message',
  chatMessageUpdated: 'chat:message-updated',
  chatMessageRemoved: 'chat:message-removed',
  chatClear: 'chat:clear',
  activityEvent: 'activity:event',
  activityClear: 'activity:clear',
  settingsChanged: 'settings:changed',
  toggleOverlay: 'overlay:toggle',
  showOverlay: 'overlay:show',
  hideOverlay: 'overlay:hide',
  isOverlayVisible: 'overlay:is-visible',
  openSettings: 'settings:open',
  openOnboarding: 'app:open-onboarding',
  completeOnboarding: 'app:complete-onboarding',
  resetOverlayPosition: 'overlay:reset-position',
  openDataFolder: 'app:open-data-folder',
  openLogFolder: 'diagnostics:open-log-folder',
  copyDiagnostics: 'diagnostics:copy',
  quit: 'app:quit',
  getUpdateState: 'updates:get-state',
  checkForUpdates: 'updates:check',
  downloadUpdate: 'updates:download',
  installUpdate: 'updates:install',
  hideUpdatePrompt: 'updates:hide-prompt',
  updateState: 'updates:state'
} as const
