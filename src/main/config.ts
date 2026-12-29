import { app } from 'electron'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type {
  ActivityKind,
  ActivitySettings,
  ActivitySettingsPatch,
  ActivitySlot,
  AppLanguage,
  AppSettings,
  AppTheme,
  OverlayAppearance,
  OverlayBounds,
  OverlayMode,
  OverlaySlot,
  Platform,
  ShortcutAction,
  ShortcutMap
} from '../shared/types'
import { DEFAULT_SHORTCUTS, SHORTCUT_ACTIONS, normalizeAccelerator } from '../shared/shortcuts'
import { normalizeTwitchChannel } from '../shared/twitch-channel'
import { normalizeYouTubeSources } from '../shared/youtube-channel'
import { normalizeTikTokUsername } from '../shared/tiktok-username'

const DEFAULT_BOUNDS: OverlayBounds = { width: 420, height: 600 }
const DEFAULT_POPUP_BOUNDS: OverlayBounds = { width: 420, height: 640 }
const DEFAULT_ACTIVITY_POPUP_BOUNDS: OverlayBounds = { width: 380, height: 440 }

const PLATFORMS: Platform[] = ['twitch', 'youtube', 'tiktok']
const OVERLAY_IDS = [1, 2, 3]

export const DEFAULT_APPEARANCE: OverlayAppearance = {
  backgroundOpacity: 45,
  fontSize: 16,
  messageDurationSeconds: 60,
  showMessageBackground: true
}

export const DEFAULT_ACTIVITY_APPEARANCE: OverlayAppearance = {
  backgroundOpacity: 45,
  fontSize: 16,
  messageDurationSeconds: 20,
  showMessageBackground: true
}

export const ACTIVITY_KIND_VALUES: ActivityKind[] = [
  'sub',
  'resub',
  'subgift',
  'raid',
  'bits',
  'superchat',
  'member',
  'membergift',
  'gift',
  'subTiktok'
]

const ACTIVITY_IDS = [1, 2, 3]

function defaultActivityEvents(): Record<ActivityKind, boolean> {
  const events = {} as Record<ActivityKind, boolean>
  for (const kind of ACTIVITY_KIND_VALUES) {
    events[kind] = true
  }
  return events
}

function emptyActivitySlot(id: number): ActivitySlot {
  return {
    id,
    platforms: [],
    mode: 'transparent',
    bounds: { width: 380, height: 420 },
    popupBounds: { ...DEFAULT_ACTIVITY_POPUP_BOUNDS },
    appearance: { ...DEFAULT_ACTIVITY_APPEARANCE },
    maxEvents: 5,
    events: defaultActivityEvents()
  }
}

export function defaultActivities(): ActivitySlot[] {
  const slots = ACTIVITY_IDS.map((id) => emptyActivitySlot(id))
  slots[0].platforms = [...PLATFORMS]
  return slots
}

export const DEFAULT_ACTIVITY: ActivitySettings = {
  enabled: false,
  activities: defaultActivities()
}

interface LegacyOverlaySettings {
  overlayMode?: unknown
  appearance?: unknown
  overlayBounds?: unknown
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

/** La Finestra normale è ridimensionabile come qualsiasi finestra di Windows. */
function sanitizePopupBounds(value: unknown, fallback: OverlayBounds): OverlayBounds {
  const raw = (value ?? {}) as Partial<OverlayBounds>
  const width = clamp(Math.round(finiteNumber(raw.width) ?? fallback.width), 280, 3840)
  const height = clamp(Math.round(finiteNumber(raw.height) ?? fallback.height), 220, 2160)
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
      0,
      300
    ),
    showMessageBackground:
      typeof raw.showMessageBackground === 'boolean' ? raw.showMessageBackground : true
  }
}

function sanitizeOverlayMode(value: unknown): OverlayMode {
  return value === 'window' ? 'window' : 'transparent'
}

function sanitizeTheme(value: unknown): AppTheme {
  return value === 'light' || value === 'system' ? value : 'dark'
}

function sanitizeLanguage(value: unknown): AppLanguage {
  return value === 'it' ? value : 'it'
}

function sanitizeActivitySlot(value: unknown, id: number): ActivitySlot {
  const raw = (value ?? {}) as Partial<ActivitySlot>
  const fallback = emptyActivitySlot(id)
  const rawEvents = (raw.events ?? {}) as Partial<Record<ActivityKind, unknown>>
  const events = {} as Record<ActivityKind, boolean>
  for (const kind of ACTIVITY_KIND_VALUES) {
    events[kind] = typeof rawEvents[kind] === 'boolean' ? rawEvents[kind] : true
  }
  return {
    id,
    platforms: Array.isArray(raw.platforms)
      ? PLATFORMS.filter((platform) => raw.platforms?.includes(platform))
      : [],
    mode: sanitizeOverlayMode(raw.mode),
    bounds: sanitizeBounds(raw.bounds ?? fallback.bounds),
    popupBounds: sanitizePopupBounds(raw.popupBounds, DEFAULT_ACTIVITY_POPUP_BOUNDS),
    appearance: sanitizeAppearance(raw.appearance ?? fallback.appearance),
    maxEvents: clamp(Math.round(finiteNumber(raw.maxEvents) ?? fallback.maxEvents), 1, 10),
    events
  }
}

/**
 * Legge le finestre del feed. Le configurazioni precedenti avevano una sola
 * finestra: in quel caso tutti gli eventi finiscono nella finestra 1 con le
 * stesse scelte già fatte (acceso/spento, modalità, posizione, aspetto, tipi).
 */
function sanitizeActivities(value: unknown): ActivitySlot[] {
  const raw = (value ?? {}) as Partial<ActivitySettings> & Partial<ActivitySlot>
  const rawSlots: unknown[] | null = Array.isArray(raw.activities) ? raw.activities : null
  const used = new Set<Platform>()

  const slots = ACTIVITY_IDS.map((id) => {
    const source = rawSlots
      ? rawSlots.find(
          (item): item is Partial<ActivitySlot> =>
            typeof item === 'object' && item !== null && (item as Partial<ActivitySlot>).id === id
        )
      : id === 1
        ? raw
        : undefined
    const slot = sanitizeActivitySlot(source, id)
    if (!rawSlots && id === 1) {
      slot.platforms = [...PLATFORMS]
    }
    slot.platforms = slot.platforms.filter((platform) => {
      if (used.has(platform)) {
        return false
      }
      used.add(platform)
      return true
    })
    return slot
  })

  // Una piattaforma non può sparire: se la configurazione è incompleta
  // viene mostrata nella finestra 1.
  const missing = PLATFORMS.filter((platform) => !used.has(platform))
  if (missing.length > 0) {
    slots[0].platforms = [...slots[0].platforms, ...missing].sort(
      (a, b) => PLATFORMS.indexOf(a) - PLATFORMS.indexOf(b)
    )
  }

  return slots
}

function sanitizeActivity(value: unknown): ActivitySettings {
  const raw = (value ?? {}) as Partial<ActivitySettings>
  return {
    enabled: typeof raw.enabled === 'boolean' ? raw.enabled : DEFAULT_ACTIVITY.enabled,
    activities: sanitizeActivities(raw)
  }
}

function sanitizeShortcuts(value: unknown): ShortcutMap {
  const raw = (value ?? {}) as Partial<Record<ShortcutAction, unknown>>
  const shortcuts = {} as ShortcutMap
  for (const action of SHORTCUT_ACTIONS) {
    const normalized =
      typeof raw[action] === 'string' ? normalizeAccelerator(raw[action]) : null
    shortcuts[action] = normalized ?? DEFAULT_SHORTCUTS[action]
  }
  return shortcuts
}

function emptySlot(id: number): OverlaySlot {
  return {
    id,
    platforms: [],
    mode: 'transparent',
    bounds: { ...DEFAULT_BOUNDS },
    popupBounds: { ...DEFAULT_POPUP_BOUNDS },
    appearance: { ...DEFAULT_APPEARANCE }
  }
}

function defaultOverlays(): OverlaySlot[] {
  const slots = OVERLAY_IDS.map((id) => emptySlot(id))
  slots[0].platforms = [...PLATFORMS]
  return slots
}

/**
 * Legge le tre finestre dalla configurazione. Se il file è della versione
 * precedente (una sola finestra) tutte le chat vanno nell'Overlay 1 con la
 * vecchia modalità, posizione e aspetto.
 */
function sanitizeOverlays(value: unknown, legacy: LegacyOverlaySettings = {}): OverlaySlot[] {
  const rawSlots = Array.isArray(value) ? value : null
  const migrating = rawSlots === null
  const used = new Set<Platform>()

  const slots = OVERLAY_IDS.map((id) => {
    const raw = rawSlots?.find(
      (item): item is Partial<OverlaySlot> =>
        typeof item === 'object' && item !== null && (item as Partial<OverlaySlot>).id === id
    )
    const isLegacySlot = migrating && id === 1
    const rawPlatforms = isLegacySlot ? PLATFORMS : Array.isArray(raw?.platforms) ? raw.platforms : []
    const platforms: Platform[] = []
    for (const platform of PLATFORMS) {
      if (rawPlatforms.includes(platform) && !used.has(platform)) {
        platforms.push(platform)
        used.add(platform)
      }
    }

    return {
      id,
      platforms,
      mode: sanitizeOverlayMode(raw?.mode ?? (isLegacySlot ? legacy.overlayMode : undefined)),
      bounds: sanitizeBounds(raw?.bounds ?? (isLegacySlot ? legacy.overlayBounds : undefined)),
      popupBounds: sanitizePopupBounds(raw?.popupBounds, DEFAULT_POPUP_BOUNDS),
      appearance: sanitizeAppearance(
        raw?.appearance ?? (isLegacySlot ? legacy.appearance : undefined)
      )
    }
  })

  // Una piattaforma non può sparire: se la configurazione è incompleta
  // viene mostrata nell'Overlay 1.
  const missing = PLATFORMS.filter((platform) => !used.has(platform))
  if (missing.length > 0) {
    const rest = slots[0].platforms.filter((platform) => !missing.includes(platform))
    slots[0].platforms = [...rest, ...missing].sort(
      (a, b) => PLATFORMS.indexOf(a) - PLATFORMS.indexOf(b)
    )
  }

  return slots
}

function defaultSettings(): AppSettings {
  return {
    demoMode: true,
    startWithWindows: false,
    excludeFromCapture: false,
    theme: 'dark',
    language: 'it',
    twitchSharedChatIcons: true,
    startTransparent: true,
    overlays: defaultOverlays(),
    activity: sanitizeActivity(DEFAULT_ACTIVITY),
    shortcuts: { ...DEFAULT_SHORTCUTS },
    twitchChannel: '',
    youtubeChannel: '',
    tiktokUsername: '',
    onboardingDone: false
  }
}

export class ConfigStore {
  private readonly filePath: string
  private data: AppSettings
  private migrated = false

  constructor() {
    this.filePath = join(app.getPath('userData'), 'config.json')
    this.data = this.load()
    // Riscrive una sola volta il file della versione precedente (una sola
    // finestra) nel nuovo formato a tre overlay.
    if (this.migrated) {
      this.save()
    }
  }

  get(): AppSettings {
    return clone(this.data)
  }

  update(patch: Partial<AppSettings>): AppSettings {
    this.data = sanitizeSettings({ ...this.data, ...patch })
    this.save()
    return this.get()
  }

  /** Ricorda che la guida al primo avvio è stata vista o saltata. */
  setOnboardingDone(done: boolean): AppSettings {
    return this.update({ onboardingDone: done })
  }

  getOverlay(id: number): OverlaySlot | null {
    return this.data.overlays.find((slot) => slot.id === id) ?? null
  }

  /** Sposta una piattaforma in un altro overlay: ogni chat ha una sola finestra. */
  setPlatformOverlay(platform: Platform, overlayId: number): AppSettings {
    if (!PLATFORMS.includes(platform)) {
      throw new Error('Piattaforma non valida.')
    }
    const slots = this.data.overlays.map((slot) => ({
      ...slot,
      platforms: slot.platforms.filter((item) => item !== platform)
    }))
    const target = slots.find((slot) => slot.id === overlayId)
    if (!target) {
      throw new Error('Overlay non valido.')
    }
    target.platforms = PLATFORMS.filter(
      (item) => item === platform || target.platforms.includes(item)
    )
    this.data = { ...this.data, overlays: slots }
    this.save()
    return this.get()
  }

  updateOverlayAppearance(id: number, patch: Partial<OverlayAppearance>): AppSettings {
    const slots = this.data.overlays.map((slot) =>
      slot.id === id
        ? { ...slot, appearance: sanitizeAppearance({ ...slot.appearance, ...patch }) }
        : slot
    )
    this.data = { ...this.data, overlays: slots }
    this.save()
    return this.get()
  }

  setOverlayMode(id: number, mode: OverlayMode): AppSettings {
    const slots = this.data.overlays.map((slot) =>
      slot.id === id ? { ...slot, mode: sanitizeOverlayMode(mode) } : slot
    )
    this.data = { ...this.data, overlays: slots }
    this.save()
    return this.get()
  }

  setAllOverlayModes(mode: OverlayMode): AppSettings {
    const slots = this.data.overlays.map((slot) => ({
      ...slot,
      mode: sanitizeOverlayMode(mode)
    }))
    this.data = { ...this.data, overlays: slots }
    this.save()
    return this.get()
  }

  /**
   * Riporta chat e feed in modalità trasparente all'avvio senza riscrivere
   * subito il file di configurazione.
   */
  applyStartupTransparency(): AppSettings {
    this.data = {
      ...this.data,
      overlays: this.data.overlays.map((slot) => ({ ...slot, mode: 'transparent' })),
      activity: {
        ...this.data.activity,
        activities: this.data.activity.activities.map((slot) => ({
          ...slot,
          mode: 'transparent'
        }))
      }
    }
    return this.get()
  }

  setOverlayBounds(id: number, bounds: OverlayBounds): AppSettings {
    const slots = this.data.overlays.map((slot) =>
      slot.id === id ? { ...slot, bounds: sanitizeBounds(bounds) } : slot
    )
    this.data = { ...this.data, overlays: slots }
    this.save()
    return this.get()
  }

  setOverlayPopupBounds(id: number, bounds: OverlayBounds): AppSettings {
    const slots = this.data.overlays.map((slot) =>
      slot.id === id
        ? { ...slot, popupBounds: sanitizePopupBounds(bounds, DEFAULT_POPUP_BOUNDS) }
        : slot
    )
    this.data = { ...this.data, overlays: slots }
    this.save()
    return this.get()
  }

  getActivity(id: number): ActivitySlot | null {
    return this.data.activity.activities.find((slot) => slot.id === id) ?? null
  }

  /** Sposta una piattaforma in un'altra finestra del feed. */
  setActivityPlatform(platform: Platform, activityId: number): AppSettings {
    if (!PLATFORMS.includes(platform)) {
      throw new Error('Piattaforma non valida.')
    }
    const slots = this.data.activity.activities.map((slot) => ({
      ...slot,
      platforms: slot.platforms.filter((item) => item !== platform)
    }))
    const target = slots.find((slot) => slot.id === activityId)
    if (!target) {
      throw new Error('Finestra del feed non valida.')
    }
    target.platforms = PLATFORMS.filter(
      (item) => item === platform || target.platforms.includes(item)
    )
    this.data = { ...this.data, activity: { ...this.data.activity, activities: slots } }
    this.save()
    return this.get()
  }

  setActivityEnabled(enabled: boolean): AppSettings {
    this.data = {
      ...this.data,
      activity: sanitizeActivity({ ...this.data.activity, enabled })
    }
    this.save()
    return this.get()
  }

  updateActivity(id: number, patch: ActivitySettingsPatch): AppSettings {
    const activities = this.data.activity.activities.map((slot) =>
      slot.id === id
        ? sanitizeActivitySlot(
            {
              ...slot,
              ...patch,
              events: { ...slot.events, ...(patch.events ?? {}) },
              appearance: { ...slot.appearance, ...(patch.appearance ?? {}) }
            },
            id
          )
        : slot
    )
    this.data = { ...this.data, activity: { ...this.data.activity, activities } }
    this.save()
    return this.get()
  }

  setActivityMode(id: number, mode: OverlayMode): AppSettings {
    const activities = this.data.activity.activities.map((slot) =>
      slot.id === id ? { ...slot, mode: sanitizeOverlayMode(mode) } : slot
    )
    this.data = { ...this.data, activity: { ...this.data.activity, activities } }
    this.save()
    return this.get()
  }

  setAllActivityModes(mode: OverlayMode): AppSettings {
    const activities = this.data.activity.activities.map((slot) => ({
      ...slot,
      mode: sanitizeOverlayMode(mode)
    }))
    this.data = { ...this.data, activity: { ...this.data.activity, activities } }
    this.save()
    return this.get()
  }

  setActivityBounds(id: number, bounds: OverlayBounds): AppSettings {
    const activities = this.data.activity.activities.map((slot) =>
      slot.id === id ? { ...slot, bounds: sanitizeBounds(bounds) } : slot
    )
    this.data = { ...this.data, activity: { ...this.data.activity, activities } }
    this.save()
    return this.get()
  }

  setActivityPopupBounds(id: number, bounds: OverlayBounds): AppSettings {
    const activities = this.data.activity.activities.map((slot) =>
      slot.id === id
        ? { ...slot, popupBounds: sanitizePopupBounds(bounds, DEFAULT_ACTIVITY_POPUP_BOUNDS) }
        : slot
    )
    this.data = { ...this.data, activity: { ...this.data.activity, activities } }
    this.save()
    return this.get()
  }

  setShortcuts(shortcuts: ShortcutMap): AppSettings {
    this.data = { ...this.data, shortcuts: sanitizeShortcuts(shortcuts) }
    this.save()
    return this.get()
  }

  private load(): AppSettings {
    try {
      if (!existsSync(this.filePath)) {
        return defaultSettings()
      }
      const parsed = JSON.parse(readFileSync(this.filePath, 'utf8')) as Partial<AppSettings> &
        LegacyOverlaySettings
      const parsedActivity = parsed.activity as Partial<ActivitySettings> | undefined
      this.migrated =
        !Array.isArray(parsed.overlays) || !Array.isArray(parsedActivity?.activities)
      const defaults = defaultSettings()
      return {
        demoMode: typeof parsed.demoMode === 'boolean' ? parsed.demoMode : defaults.demoMode,
        startWithWindows:
          typeof parsed.startWithWindows === 'boolean'
            ? parsed.startWithWindows
            : defaults.startWithWindows,
        excludeFromCapture:
          typeof parsed.excludeFromCapture === 'boolean'
            ? parsed.excludeFromCapture
            : defaults.excludeFromCapture,
        theme: sanitizeTheme(parsed.theme),
        language: sanitizeLanguage(parsed.language),
        twitchSharedChatIcons:
          typeof parsed.twitchSharedChatIcons === 'boolean'
            ? parsed.twitchSharedChatIcons
            : defaults.twitchSharedChatIcons,
        startTransparent:
          typeof parsed.startTransparent === 'boolean'
            ? parsed.startTransparent
            : defaults.startTransparent,
        overlays: sanitizeOverlays(parsed.overlays, {
          overlayMode: parsed.overlayMode,
          appearance: parsed.appearance,
          overlayBounds: parsed.overlayBounds
        }),
        activity: sanitizeActivity(parsed.activity),
        shortcuts: sanitizeShortcuts(parsed.shortcuts),
        twitchChannel: normalizeTwitchChannel(parsed.twitchChannel),
        youtubeChannel: normalizeYouTubeSources(parsed.youtubeChannel).join('\n'),
        tiktokUsername: normalizeTikTokUsername(parsed.tiktokUsername),
        onboardingDone: parsed.onboardingDone === true
      }
    } catch (error) {
      console.error('Impossibile leggere config.json; uso i valori predefiniti.', error)
      return defaultSettings()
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

/** Applica i limiti e i tipi a tutte le impostazioni lette o modificate. */
function sanitizeSettings(settings: AppSettings): AppSettings {
  return {
    ...settings,
    startTransparent: settings.startTransparent !== false,
    overlays: sanitizeOverlays(settings.overlays),
    activity: sanitizeActivity(settings.activity),
    shortcuts: sanitizeShortcuts(settings.shortcuts),
    onboardingDone: settings.onboardingDone === true
  }
}

export { DEFAULT_BOUNDS, DEFAULT_POPUP_BOUNDS, DEFAULT_ACTIVITY_POPUP_BOUNDS }
