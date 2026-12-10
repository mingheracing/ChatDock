import type { Platform } from './types'

export const APP_NAME = 'Chat Unificata'
export const APP_ID = 'com.streamchat.overlay'
export const APP_VERSION = '0.8.0'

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

export const IPC = {
  getAppInfo: 'app:get-info',
  getSettings: 'settings:get',
  setDemoMode: 'demo:set',
  setStartWithWindows: 'settings:set-start-with-windows',
  setExcludeFromCapture: 'settings:set-exclude-from-capture',
  setTwitchSharedChatIcons: 'settings:set-twitch-shared-chat-icons',
  setPlatformOverlay: 'settings:set-platform-overlay',
  updateAppearance: 'settings:update-appearance',
  getOverlayStates: 'overlay:get-states',
  setOverlayMode: 'overlay:set-mode',
  getOverlayBounds: 'overlay:get-bounds',
  setOverlayBounds: 'overlay:set-bounds',
  getShortcuts: 'shortcuts:get',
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
  settingsChanged: 'settings:changed',
  toggleOverlay: 'overlay:toggle',
  showOverlay: 'overlay:show',
  hideOverlay: 'overlay:hide',
  isOverlayVisible: 'overlay:is-visible',
  openSettings: 'settings:open',
  resetOverlayPosition: 'overlay:reset-position',
  openDataFolder: 'app:open-data-folder',
  quit: 'app:quit'
} as const
