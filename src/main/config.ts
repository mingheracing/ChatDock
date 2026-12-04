import { app } from 'electron'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { AppSettings, OverlayBounds } from '../shared/types'

const DEFAULT_BOUNDS: OverlayBounds = { width: 420, height: 600 }

const DEFAULT_SETTINGS: AppSettings = {
  demoMode: true,
  startWithWindows: false,
  overlayBounds: DEFAULT_BOUNDS
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

function finiteNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

function sanitizeBounds(value: unknown): OverlayBounds {
  const raw = (value ?? {}) as Partial<OverlayBounds>
  const width = Math.max(320, Math.min(900, Math.round(finiteNumber(raw.width) ?? DEFAULT_BOUNDS.width)))
  const height = Math.max(240, Math.min(1200, Math.round(finiteNumber(raw.height) ?? DEFAULT_BOUNDS.height)))
  const x = finiteNumber(raw.x)
  const y = finiteNumber(raw.y)
  return {
    width,
    height,
    ...(x !== undefined ? { x } : {}),
    ...(y !== undefined ? { y } : {})
  }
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

    this.data = {
      ...this.data,
      ...patch,
      overlayBounds: nextBounds
    }
    this.save()
    return this.get()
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
        overlayBounds: sanitizeBounds(parsed.overlayBounds)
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
