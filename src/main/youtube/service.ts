import type {
  ActivityEvent,
  ChatMessage,
  Platform,
  YouTubeConnectionState,
  YouTubeStatus
} from '../../shared/types'
import { normalizeYouTubeSources, extractYouTubeVideoId } from '../../shared/youtube-channel'
import type { ConfigStore } from '../config'
import { YouTubeChannelReader, YouTubeReader } from './reader'

const DEMO_MESSAGE = 'Modalità demo attiva: disattivala per collegare YouTube.'
const ERROR_MESSAGE = 'Nessuna diretta YouTube raggiungibile.'

export interface YouTubeServiceHandlers {
  onMessage: (message: ChatMessage) => void
  onMessageRemoved: (messageId: string) => void
  onPlatformClear: (platform: Platform) => void
  /** Cancella i messaggi di un autore solo nella diretta indicata. */
  onUserClear: (platform: Platform, authorId: string, source: string) => void
  onActivity: (event: ActivityEvent) => void
  onStatusChange: () => void
}

/**
 * Legge la chat pubblica di una o più dirette YouTube. L'utente può indicare
 * un canale (tutte le sue dirette attive), più canali oppure i link diretti
 * delle dirette. Non serve un account Google, una chiave API personale o un
 * login.
 */
interface YouTubeSourceReader {
  connect(): Promise<YouTubeStatus>
  disconnect(): YouTubeStatus
  shutdown(): void
  getStatus(): YouTubeStatus
}

export class YouTubeService {
  private sources: string[] = []
  private readers: YouTubeSourceReader[] = []
  private forcedState: YouTubeConnectionState | null = null
  private forcedMessage: string | null = null

  constructor(
    private readonly config: ConfigStore,
    private readonly handlers: YouTubeServiceHandlers
  ) {
    this.sources = this.readSources()
    this.buildReaders()
  }

  getStatus(): YouTubeStatus {
    const channel = this.sources.length > 0 ? this.sources.join('\n') : null

    if (this.sources.length === 0) {
      return { state: 'disconnected', channel: null, live: false, message: null }
    }

    if (this.forcedState !== null) {
      return {
        state: this.forcedState,
        channel,
        live: false,
        message: this.forcedMessage
      }
    }

    const snapshots = this.readers.map((reader) => reader.getStatus())
    const states = snapshots.map((snapshot) => snapshot.state)

    let state: YouTubeConnectionState = 'disconnected'
    if (states.includes('connected')) {
      state = 'connected'
    } else if (states.includes('connecting')) {
      state = 'connecting'
    } else if (states.includes('error')) {
      state = 'error'
    }

    const live = snapshots.some((snapshot) => snapshot.live)

    let message: string | null = null
    if (state === 'error') {
      message =
        snapshots.find((snapshot) => snapshot.state === 'error' && snapshot.message)?.message ??
        ERROR_MESSAGE
    } else if (state === 'connecting') {
      message =
        snapshots.find((snapshot) => snapshot.state === 'connecting' && snapshot.message)
          ?.message ?? null
    } else if (state === 'connected' && !live) {
      message =
        snapshots.find((snapshot) => snapshot.state === 'connected' && snapshot.message)
          ?.message ?? null
    }

    return { state, channel, live, message }
  }

  /** Avvia il collegamento all'avvio dell'app, se ci sono fonti salvate. */
  async start(): Promise<void> {
    this.sources = this.readSources()

    if (this.sources.length === 0) {
      this.forcedState = 'disconnected'
      this.forcedMessage = null
      this.emitStatus()
      return
    }

    if (this.config.get().demoMode) {
      this.forcedState = 'disconnected'
      this.forcedMessage = DEMO_MESSAGE
      this.emitStatus()
      return
    }

    await this.connect()
  }

  /** Salva le fonti scelte e azzera i collegamenti precedenti. */
  setChannel(value: string): YouTubeStatus {
    const nextSources = normalizeYouTubeSources(value)
    const canonical = nextSources.join('\n')
    const previous = this.config.get().youtubeChannel
    if (canonical !== previous) {
      this.config.update({ youtubeChannel: canonical })
    }

    this.stopReaders()
    this.sources = nextSources
    this.buildReaders()
    this.handlers.onPlatformClear('youtube')

    this.forcedState = 'disconnected'
    this.forcedMessage = this.config.get().demoMode ? DEMO_MESSAGE : null
    this.emitStatus()
    return this.getStatus()
  }

  /** Collegamento a tutte le fonti salvate. */
  async connect(): Promise<YouTubeStatus> {
    this.sources = this.readSources()
    if (this.sources.length === 0) {
      this.forcedState = 'error'
      this.forcedMessage = 'Inserisci un canale o un link di una diretta YouTube e premi Connetti.'
      this.emitStatus()
      return this.getStatus()
    }

    this.ensureReaders()
    this.forcedState = null
    this.forcedMessage = null

    await Promise.all(this.readers.map((reader) => reader.connect()))
    this.emitStatus()
    return this.getStatus()
  }

  /** Interrompe i collegamenti senza cancellare le fonti salvate. */
  disconnect(): YouTubeStatus {
    for (const reader of this.readers) {
      reader.disconnect()
    }
    this.forcedState = 'disconnected'
    this.forcedMessage = null
    this.handlers.onPlatformClear('youtube')
    this.emitStatus()
    return this.getStatus()
  }

  /** Sospende tutto senza perdere le fonti, usato dalla modalità demo. */
  suspend(): void {
    this.stopReaders()
    this.forcedState = 'disconnected'
    this.forcedMessage = DEMO_MESSAGE
    this.handlers.onPlatformClear('youtube')
    this.emitStatus()
  }

  /** Toglie il messaggio della modalità demo quando viene disattivata. */
  clearDemoMessage(): void {
    if (this.forcedState === 'disconnected' && this.forcedMessage === DEMO_MESSAGE) {
      this.forcedMessage = null
      if (this.sources.length === 0) {
        this.forcedState = null
      }
      this.emitStatus()
    }
  }

  shutdown(): void {
    this.stopReaders()
  }

  private readSources(): string[] {
    return normalizeYouTubeSources(this.config.get().youtubeChannel)
  }

  private buildReaders(): void {
    this.readers = this.sources.map((source) => {
      const handlers = {
        onMessage: (message: ChatMessage): void => this.handlers.onMessage(message),
        onMessageRemoved: (messageId: string): void =>
          this.handlers.onMessageRemoved(messageId),
        onUserClear: (authorId: string, liveSource: string): void =>
          this.handlers.onUserClear('youtube', authorId, liveSource),
        onActivity: (event: ActivityEvent): void => this.handlers.onActivity(event),
        onStatusChange: (): void => this.emitStatus()
      }

      // Un link diretto ha una sola chat; un canale può avere più dirette.
      return extractYouTubeVideoId(source)
        ? new YouTubeReader(source, handlers)
        : new YouTubeChannelReader(source, handlers)
    })
  }

  private ensureReaders(): void {
    const current = this.readers.map((reader) => reader.getStatus().channel)
    const matches =
      current.length === this.sources.length &&
      current.every((source, index) => source === this.sources[index])
    if (!matches) {
      this.stopReaders()
      this.buildReaders()
    }
  }

  private stopReaders(): void {
    for (const reader of this.readers) {
      reader.shutdown()
    }
  }

  private emitStatus(): void {
    this.handlers.onStatusChange()
  }
}
