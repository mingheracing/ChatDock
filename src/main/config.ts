import { app } from 'electron'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { AppSettings, OverlayAppearance, OverlayBounds } from '../shared/types'
import { normalizeTwitchChannel } from '../shared/twitch-channel'
import { normalizeYouTubeSources } from '../shared/youtube-channel'
import { normalizeTikTokUsername } from '../shared/tiktok-username'

const DEFAULT_BOUNDS: OverlayBounds = { width: 420, height: 600 }

export const DEFAULT_APPEARANCE: OverlayAppearance = {
  backgroundOpacity: 45,
  fontSize: 16,
  messageDurationSeconds: 60
}

const DEFAULT_SETTINGS: AppSettings = {
  demoMode: true,
  startWithWindows: false,
  excludeFromCapture: false,
  overlayMode: 'transparent',
  twitchSharedChatIcons: true,
  appearance: DEFAULT_APPEARANCE,
  overlayBounds: DEFAULT_BOUNDS,
  twitchChannel: '',
  youtubeChannel: '',
  tiktokUsername: ''
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

function finiteNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

function sanitizeBounds(value: unknown): OverlayBounds {
  const raw = (value ?? {}) as Partial<OverlayBounds>
  const width = clamp(Math.round(finiteNumber(raw.width) ?? DEFAULT_BOUNDS.width), 280, 1000)
  const height = clamp(Math.round(finiteNumber(raw.height) ?? DEFAULT_BOUNDS.height), 220, 1400)
  const x = finiteNumber(raw.x)
  const y = finiteNumber(raw.y)
  return {
    width,
    height,
    ...(x !== undefined ? { x: Math.round(x) } : {}),
    ...(y !== undefined ? { y: Math.round(y) } : {})
  }
}

function sanitizeAppearance(value: unknown): OverlayAppearance {
  const raw = (value ?? {}) as Partial<OverlayAppearance>
  return {
    backgroundOpacity: clamp(
      Math.round(finiteNumber(raw.backgroundOpacity) ?? DEFAULT_APPEARANCE.backgroundOpacity),
      0,
      100
    ),
    fontSize: clamp(
      Math.round(finiteNumber(raw.fontSize) ?? DEFAULT_APPEARANCE.fontSize),
      12,
      56
    ),
    messageDurationSeconds: clamp(
      Math.round(
        finiteNumber(raw.messageDurationSeconds) ?? DEFAULT_APPEARANCE.messageDurationSeconds
      ),
      10,
      300
    )
  }
}

function sanitizeOverlayMode(value: unknown): 'transparent' | 'window' {
  return value === 'window' ? 'window' : 'transparent'
}

export class ConfigStore {
  private readonly filePath: string
  private data: AppSettings

  constructor() {
    this.filePath = join(app.getPath('userData'), 'config.json')
    this.data = this.load()
  }

  get(): AppSettings {
    return clone(this.data)
  }

  update(patch: Partial<AppSettings>): AppSettings {
    const nextBounds = patch.overlayBounds
      ? sanitizeBounds({ ...this.data.overlayBounds, ...patch.overlayBounds })
      : this.data.overlayBounds
    const nextAppearance = patch.appearance
      ? sanitizeAppearance({ ...this.data.appearance, ...patch.appearance })
      : this.data.appearance

    this.data = {
      ...this.data,
      ...patch,
      overlayMode: sanitizeOverlayMode(patch.overlayMode ?? this.data.overlayMode),
      overlayBounds: nextBounds,
      appearance: nextAppearance
    }
    this.save()
    return this.get()
  }

  updateAppearance(patch: Partial<OverlayAppearance>): AppSettings {
    return this.update({
      appearance: sanitizeAppearance({ ...this.data.appearance, ...patch })
    })
  }

  private load(): AppSettings {
    try {
      if (!existsSync(this.filePath)) {
        return clone(DEFAULT_SETTINGS)
      }
      const parsed = JSON.parse(readFileSync(this.filePath, 'utf8')) as Partial<AppSettings>
      return {
        demoMode: typeof parsed.demoMode === 'boolean' ? parsed.demoMode : DEFAULT_SETTINGS.demoMode,
        startWithWindows:
          typeof parsed.startWithWindows === 'boolean'
            ? parsed.startWithWindows
            : DEFAULT_SETTINGS.startWithWindows,
        excludeFromCapture:
          typeof parsed.excludeFromCapture === 'boolean'
            ? parsed.excludeFromCapture
            : DEFAULT_SETTINGS.excludeFromCapture,
        overlayMode: sanitizeOverlayMode(parsed.overlayMode),
        twitchSharedChatIcons:
          typeof parsed.twitchSharedChatIcons === 'boolean'
            ? parsed.twitchSharedChatIcons
            : DEFAULT_SETTINGS.twitchSharedChatIcons,
        appearance: sanitizeAppearance(parsed.appearance),
        overlayBounds: sanitizeBounds(parsed.overlayBounds),
        twitchChannel: normalizeTwitchChannel(parsed.twitchChannel),
        youtubeChannel: normalizeYouTubeSources(parsed.youtubeChannel).join('\n'),
        tiktokUsername: normalizeTikTokUsername(parsed.tiktokUsername)
      }
    } catch (error) {
      console.error('Impossibile leggere config.json; uso i valori predefiniti.', error)
      return clone(DEFAULT_SETTINGS)
    }
  }

  private save(): void {
    try {
      mkdirSync(dirname(this.filePath), { recursive: true })
      writeFileSync(this.filePath, JSON.stringify(this.data, null, 2), 'utf8')
    } catch (error) {
      console.error('Impossibile salvare config.json.', error)
    }
  }
}
