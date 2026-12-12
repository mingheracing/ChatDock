import { app } from 'electron'
import { existsSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { autoUpdater, type ProgressInfo, type UpdateInfo } from 'electron-updater'
import {
  APP_VERSION,
  UPDATER_CACHE_DIR,
  UPDATE_REPO,
  UPDATE_REPO_PLACEHOLDER_OWNER
} from '../shared/constants'
import type { UpdateState } from '../shared/types'

/** Primo controllo poco dopo l'avvio: non rallenta l'apertura dell'app. */
const STARTUP_DELAY_MS = 15_000
/** Controllo periodico mentre l'app resta aperta nella tray (4 ore). */
const CHECK_INTERVAL_MS = 4 * 60 * 60 * 1000

type UpdateListener = (state: UpdateState) => void

/**
 * Il repository è configurato solo quando il nome utente è stato sostituito.
 * Il confronto passa da `string` perché TypeScript conosce il valore letterale.
 */
const isRepoConfigured = (): boolean =>
  (UPDATE_REPO.owner as string) !== UPDATE_REPO_PLACEHOLDER_OWNER

function compareVersions(a: string, b: string): number {
  const left = a.split('.').map((part) => Number.parseInt(part, 10) || 0)
  const right = b.split('.').map((part) => Number.parseInt(part, 10) || 0)
  for (let index = 0; index < Math.max(left.length, right.length); index += 1) {
    const difference = (left[index] ?? 0) - (right[index] ?? 0)
    if (difference !== 0) {
      return difference
    }
  }
  return 0
}

function versionInFileName(fileName: string): string | null {
  return /(\d+\.\d+\.\d+)/.exec(fileName)?.[1] ?? null
}

/**
 * Controlla e scarica gli aggiornamenti da GitHub Releases.
 *
 * Regole:
 * - nessun dato personale: solo una richiesta HTTPS al repository pubblico;
 * - il download parte da solo, ma l'installazione avviene solo se l'utente
 *   preme "Riavvia e installa" (chiudere l'app non installa nulla);
 * - in sviluppo e finché il repository non è configurato non parte nessuna
 *   richiesta e lo stato resta "non disponibile".
 */
export class UpdateManager {
  private state: UpdateState
  private startupTimer: ReturnType<typeof setTimeout> | null = null
  private intervalTimer: ReturnType<typeof setInterval> | null = null
  private checking = false
  private started = false

  constructor(private readonly onStateChange: UpdateListener) {
    this.state = this.buildInitialState()
  }

  private buildInitialState(): UpdateState {
    const configured =
      app.isPackaged && isRepoConfigured() && process.env.SMOKE_TEST !== '1'
    let message: string | null = null
    if (!app.isPackaged) {
      message = 'Gli aggiornamenti funzionano solo nell’app installata.'
    } else if (!isRepoConfigured()) {
      message =
        'Gli aggiornamenti non sono ancora attivi: manca il repository GitHub pubblico da cui scaricarli.'
    }

    return {
      phase: configured ? 'idle' : 'disabled',
      currentVersion: APP_VERSION,
      version: null,
      percent: 0,
      message,
      lastCheck: null,
      canCheck: configured,
      canInstall: false
    }
  }

  start(): void {
    if (this.started) {
      return
    }
    this.started = true
    this.publish()

    if (!app.isPackaged || !isRepoConfigured() || process.env.SMOKE_TEST === '1') {
      return
    }

    this.cleanOldDownloads()

    autoUpdater.autoDownload = true
    autoUpdater.autoInstallOnAppQuit = false
    autoUpdater.allowDowngrade = false
    // Niente download differenziale: evita l'identificativo casuale di staging
    // e le richieste dei file .blockmap. Si scarica solo il programma completo.
    autoUpdater.disableDifferentialDownload = true

    autoUpdater.on('checking-for-update', () => {
      this.update({
        phase: 'checking',
        message: 'Controllo degli aggiornamenti…',
        canCheck: false,
        canInstall: false
      })
    })

    autoUpdater.on('update-available', (info: UpdateInfo) => {
      this.update({
        phase: 'available',
        version: info.version,
        percent: 0,
        message: `Nuova versione ${info.version} trovata. Download in corso…`,
        lastCheck: Date.now(),
        canCheck: false,
        canInstall: false
      })
    })

    autoUpdater.on('update-not-available', () => {
      this.update({
        phase: 'up-to-date',
        version: null,
        percent: 0,
        message: 'Hai già l’ultima versione.',
        lastCheck: Date.now(),
        canCheck: true,
        canInstall: false
      })
    })

    autoUpdater.on('download-progress', (progress: ProgressInfo) => {
      const percent = Math.max(0, Math.min(100, Math.round(progress.percent)))
      this.update({
        phase: 'downloading',
        percent,
        message: `Download dell’aggiornamento: ${percent}%.`,
        canCheck: false,
        canInstall: false
      })
    })

    autoUpdater.on('update-downloaded', (info: UpdateInfo) => {
      this.update({
        phase: 'downloaded',
        version: info.version,
        percent: 100,
        message: `La versione ${info.version} è pronta. Riavvia l’app per installarla.`,
        lastCheck: Date.now(),
        canCheck: false,
        canInstall: true
      })
    })

    autoUpdater.on('error', (error: Error) => {
      this.fail(error)
    })

    this.startupTimer = setTimeout(() => {
      this.startupTimer = null
      void this.check()
    }, STARTUP_DELAY_MS)
    this.intervalTimer = setInterval(() => {
      void this.check()
    }, CHECK_INTERVAL_MS)
  }

  stop(): void {
    if (this.startupTimer) {
      clearTimeout(this.startupTimer)
      this.startupTimer = null
    }
    if (this.intervalTimer) {
      clearInterval(this.intervalTimer)
      this.intervalTimer = null
    }
  }

  getState(): UpdateState {
    return { ...this.state }
  }

  /**
   * Toglie dalla cache gli installer delle versioni già installate: senza
   * questa pulizia resterebbero circa 124 MB per ogni aggiornamento.
   */
  private cleanOldDownloads(): void {
    const localAppData = process.env.LOCALAPPDATA
    if (!localAppData) {
      return
    }
    const root = join(localAppData, UPDATER_CACHE_DIR)
    const pending = join(root, 'pending')

    try {
      rmSync(join(root, 'installer.exe'), { force: true })
    } catch {
      // File in uso: si riprova al prossimo avvio.
    }
    if (!existsSync(pending)) {
      return
    }

    for (const entry of readdirSync(pending)) {
      const path = join(pending, entry)
      try {
        if (entry === 'update-info.json') {
          const info = JSON.parse(readFileSync(path, 'utf8')) as { fileName?: string }
          const version = info.fileName ? versionInFileName(info.fileName) : null
          if (!version || compareVersions(version, APP_VERSION) <= 0) {
            rmSync(path, { force: true })
          }
          continue
        }
        const version = versionInFileName(entry)
        if (version && compareVersions(version, APP_VERSION) <= 0) {
          rmSync(path, { force: true })
        }
      } catch {
        // Un file illeggibile non deve impedire l'avvio dell'app.
      }
    }
  }

  async check(): Promise<UpdateState> {
    if (!this.state.canCheck || this.checking) {
      return this.getState()
    }

    this.checking = true
    try {
      await autoUpdater.checkForUpdates()
    } catch (error) {
      this.fail(error)
    } finally {
      this.checking = false
    }
    return this.getState()
  }

  install(): void {
    if (this.state.phase !== 'downloaded') {
      return
    }
    // isSilent = true: l'installer non chiede nulla e non apre finestre.
    // isForceRunAfter = true: al termine ChatDock riparte da solo.
    setImmediate(() => {
      autoUpdater.quitAndInstall(true, true)
    })
  }

  private fail(error: unknown): void {
    const detail = error instanceof Error ? error.message : String(error)
    console.warn('Controllo aggiornamenti non riuscito:', detail)
    this.update({
      phase: 'error',
      message: 'Controllo degli aggiornamenti non riuscito. Riprova più tardi.',
      canCheck: true,
      canInstall: false
    })
  }

  private update(patch: Partial<UpdateState>): void {
    this.state = { ...this.state, ...patch }
    this.publish()
  }

  private publish(): void {
    this.onStateChange(this.getState())
  }
}
