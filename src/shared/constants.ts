import type { Platform } from './types'

export const APP_NAME = 'Chat Unificata'
export const APP_ID = 'com.streamchat.overlay'
export const APP_VERSION = '0.2.1'

export const PLATFORM_META: Record<
  Platform,
  { label: string; color: string; softColor: string; short: string }
> = {
  twitch: {
    label: 'Twitch',
    color: '#a970ff',
    softColor: 'rgba(145, 70, 255, 0.16)',
    short: 'TW'
  },
  youtube: {
    label: 'YouTube',
    color: '#ff4d6d',
    softColor: 'rgba(255, 0, 51, 0.16)',
    short: 'YT'
  },
  tiktok: {
    label: 'TikTok',
    color: '#25f4ee',
    softColor: 'rgba(37, 244, 238, 0.14)',
    short: 'TT'
  }
}

export const IPC = {
  getAppInfo: 'app:get-info',
  getSettings: 'settings:get',
  setDemoMode: 'demo:set',
  setStartWithWindows: 'settings:set-start-with-windows',
  setExcludeFromCapture: 'settings:set-exclude-from-capture',
  updateAppearance: 'settings:update-appearance',
  getEditMode: 'overlay:get-edit-mode',
  setEditMode: 'overlay:set-edit-mode',
  getOverlayBounds: 'overlay:get-bounds',
  setOverlayBounds: 'overlay:set-bounds',
  getShortcuts: 'shortcuts:get',
  getRecentMessages: 'chat:get-recent',
  chatMessage: 'chat:message',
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
