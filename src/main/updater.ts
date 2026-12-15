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
 * Testo delle novità scritto nella release di GitHub, senza tag HTML.
 * Serve a mostrare nell'avviso che cosa cambia nella nuova versione.
 */
function normalizeNotes(info: UpdateInfo): string | null {
  const raw = info.releaseNotes
  if (!raw) {
    return null
  }
  const text = Array.isArray(raw)
    ? raw.map((entry) => entry.note ?? '').join('\n')
    : String(raw)
  const clean = text
    .replace(/<[^>]+>/g, ' ')
    .replace(/\r/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
  return clean.length > 0 ? clean.slice(0, 700) : null
}

/**
 * Controlla gli aggiornamenti da GitHub Releases.
 *
 * Regole:
 * - controllo a ogni apertura dell'app, prima di mostrare le finestre, e ogni 4 ore;
 * - **niente download automatico**: quando c'è una versione nuova l'app chiede
 *   se installarla; solo dopo un "sì" scarica e installa;
 * - nessun dato personale: solo una richiesta HTTPS al repository pubblico;
 * - in sviluppo e finché il repository non è configurato non parte nessuna
 *   richiesta e lo stato resta "non disponibile".
 */
export class UpdateManager {
  private state: UpdateState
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
      notes: null,
      lastCheck: null,
      canCheck: configured,
      canDownload: false,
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

    autoUpdater.autoDownload = false
    autoUpdater.autoInstallOnAppQuit = false
    autoUpdater.allowDowngrade = false
    // Solo per le prove: permette di puntare a un server locale con
    // `CHATDOCK_UPDATE_URL`. In uso normale la variabile non esiste.
    const testFeed = process.env.CHATDOCK_UPDATE_URL
    if (testFeed) {
      autoUpdater.setFeedURL({ provider: 'generic', url: testFeed })
    }
    // Niente download differenziale: evita l'identificativo casuale di staging
    // e le richieste dei file .blockmap. Si scarica solo il programma completo.
    autoUpdater.disableDifferentialDownload = true

    autoUpdater.on('checking-for-update', () => {
      this.update({
        phase: 'checking',
        message: 'Controllo degli aggiornamenti…',
        canCheck: false,
        canDownload: false,
        canInstall: false
      })
    })

    autoUpdater.on('update-available', (info: UpdateInfo) => {
      const notes = normalizeNotes(info)
      this.update({
        phase: 'available',
        version: info.version,
        percent: 0,
        message: `La versione ${info.version} è disponibile. Vuoi installarla?`,
        notes,
        lastCheck: Date.now(),
        canCheck: false,
        canDownload: true,
        canInstall: false
      })
    })

    autoUpdater.on('update-not-available', () => {
      this.update({
        phase: 'up-to-date',
        version: null,
        percent: 0,
        message: 'Hai già l’ultima versione.',
        notes: null,
        lastCheck: Date.now(),
        canCheck: true,
        canDownload: false,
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
        canDownload: false,
        canInstall: false
      })
    })

    autoUpdater.on('update-downloaded', (info: UpdateInfo) => {
      this.update({
        phase: 'downloaded',
        version: info.version,
        percent: 100,
        message: `La versione ${info.version} è pronta: l’app si riavvia e la installa.`,
        lastCheck: Date.now(),
        canCheck: false,
        canDownload: false,
        canInstall: true
      })
    })

    autoUpdater.on('error', (error: Error) => {
      this.fail(error)
    })

    this.intervalTimer = setInterval(() => {
      void this.check()
    }, CHECK_INTERVAL_MS)
  }

  stop(): void {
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

  /**
   * Controllo eseguito all'apertura dell'app, prima di mostrare le finestre.
   * Restituisce lo stato appena il controllo finisce, oppure dopo `timeoutMs`
   * per non bloccare l'avvio quando Internet è lento.
   */
  async checkAtStartup(timeoutMs = 6000): Promise<UpdateState> {
    if (!this.state.canCheck || this.checking) {
      return this.getState()
    }

    let timer: ReturnType<typeof setTimeout> | null = null
    const timeout = new Promise<null>((resolve) => {
      timer = setTimeout(() => resolve(null), timeoutMs)
    })
    try {
      await Promise.race([this.check(), timeout])
    } finally {
      if (timer) {
        clearTimeout(timer)
      }
    }
    return this.getState()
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

  /**
   * Scarica la nuova versione dopo che l'utente ha risposto "sì" all'avviso.
   * Al termine l'app si riavvia da sola e installa (vedi `install()`).
   */
  async download(): Promise<void> {
    if (this.state.phase !== 'available') {
      return
    }
    this.update({
      phase: 'downloading',
      percent: 0,
      message: 'Download dell’aggiornamento…',
      canCheck: false,
      canDownload: false,
      canInstall: false
    })
    try {
      await autoUpdater.downloadUpdate()
    } catch (error) {
      this.fail(error)
    }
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
      canDownload: false,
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
