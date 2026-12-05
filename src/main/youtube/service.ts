import type {
  ChatMessage,
  Platform,
  YouTubeConnectionState,
  YouTubeStatus
} from '../../shared/types'
import { normalizeYouTubeChannel, youtubeChannelLabel } from '../../shared/youtube-channel'
import type { ConfigStore } from '../config'
import { fetchYouTubeChatPage } from './chat'
import { fetchYouTubeChannelInfo } from './live'
import { mapYouTubeAction } from './mapper'

const LIVE_POLL_MS = 60000
const MAX_RECONNECT_DELAY_MS = 60000
const MIN_CHAT_POLL_MS = 2000
const MAX_CHAT_POLL_MS = 15000
const DEFAULT_CHAT_POLL_MS = 5000
const MAX_CHAT_FAILURES = 2
/** Alla prima lettura YouTube restituisce anche messaggi vecchi: si scartano. */
const MAX_INITIAL_MESSAGE_AGE_MS = 120000

const DEMO_MESSAGE = 'Modalità demo attiva: disattivala per collegare YouTube.'
const OFFLINE_MESSAGE =
  'Il canale non è in diretta. La chat inizierà quando parte la diretta.'
const NO_CHAT_MESSAGE = 'La chat non è disponibile per questa diretta.'

export interface YouTubeServiceHandlers {
  onMessage: (message: ChatMessage) => void
  onMessageRemoved: (messageId: string) => void
  onPlatformClear: (platform: Platform) => void
  onUserClear: (platform: Platform, authorId: string) => void
  onStatusChange: () => void
}

/**
 * Legge la chat pubblica di una diretta YouTube usando il solo nome del
 * canale. Non serve un account Google, una chiave API personale o un login.
 *
 * L'app apre la pagina `/live` del canale, ricava il video in diretta e il
 * token della chat, poi chiede i nuovi messaggi all'endpoint pubblico usato
 * dal sito di YouTube.
 */
export class YouTubeService {
  private state: YouTubeConnectionState = 'disconnected'
  private message: string | null = null
  private channel: string | null = null
  private live = false
  private apiKey: string | null = null
  private clientVersion: string | null = null
  private pageUrl: string | null = null
  private videoId: string | null = null
  private continuation: string | null = null
  private chatTimer: ReturnType<typeof setTimeout> | null = null
  private liveTimer: ReturnType<typeof setInterval> | null = null
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null
  private reconnectAttempt = 0
  private chatFailures = 0
  private firstChatPage = true
  private generation = 0
  private stopped = false
  private disconnecting = false

  constructor(
    private readonly config: ConfigStore,
    private readonly handlers: YouTubeServiceHandlers
  ) {
    this.channel = normalizeYouTubeChannel(this.config.get().youtubeChannel) || null
  }

  getStatus(): YouTubeStatus {
    return {
      state: this.state,
      channel: this.channel,
      live: this.live,
      message: this.message
    }
  }

  /** Avvia il collegamento all'avvio dell'app, se c'è un canale salvato. */
  async start(): Promise<void> {
    this.stopped = false
    const channel = this.readChannel()
    if (!channel) {
      this.channel = null
      this.live = false
      this.setState('disconnected', null)
      return
    }
    if (this.config.get().demoMode) {
      this.channel = channel
      this.live = false
      this.state = 'disconnected'
      this.message = DEMO_MESSAGE
      this.emitStatus()
      return
    }
    await this.connect()
  }

  /** Salva il canale scelto e azzera il collegamento precedente. */
  setChannel(channel: string): YouTubeStatus {
    const normalized = normalizeYouTubeChannel(channel)
    const previous = this.config.get().youtubeChannel
    if (normalized !== previous) {
      this.config.update({ youtubeChannel: normalized })
    }

    this.generation += 1
    this.clearReconnectTimer()
    this.clearChatTimer()
    this.clearLiveTimer()
    this.continuation = null
    this.live = false
    this.channel = normalized || null
    this.handlers.onPlatformClear('youtube')

    if (!normalized) {
      this.setState('disconnected', null)
    } else if (this.config.get().demoMode) {
      this.state = 'disconnected'
      this.message = DEMO_MESSAGE
      this.emitStatus()
    } else {
      this.setState('disconnected', null)
    }
    return this.getStatus()
  }

  /** Collegamento al canale salvato. */
  async connect(): Promise<YouTubeStatus> {
    const channel = this.readChannel()
    if (!channel) {
      this.channel = null
      this.live = false
      this.setState('error', 'Inserisci il nome del canale YouTube e premi Connetti.')
      return this.getStatus()
    }

    if (this.state === 'connected' && this.live && this.chatTimer !== null) {
      return this.getStatus()
    }

    this.stopped = false
    this.disconnecting = false
    this.clearReconnectTimer()
    await this.open(channel)
    return this.getStatus()
  }

  /** Interrompe il collegamento senza cancellare il canale salvato. */
  disconnect(): YouTubeStatus {
    this.disconnecting = true
    this.generation += 1
    this.clearReconnectTimer()
    this.clearChatTimer()
    this.clearLiveTimer()
    this.continuation = null
    this.live = false
    this.handlers.onPlatformClear('youtube')
    this.setState('disconnected', null)
    this.disconnecting = false
    return this.getStatus()
  }

  /** Sospende tutto senza perdere il canale, usato dalla modalità demo. */
  suspend(): void {
    this.stopped = true
    this.generation += 1
    this.clearReconnectTimer()
    this.clearChatTimer()
    this.clearLiveTimer()
    this.continuation = null
    this.live = false
    this.handlers.onPlatformClear('youtube')
    this.state = 'disconnected'
    this.message = DEMO_MESSAGE
    this.emitStatus()
  }

  /** Toglie il messaggio della modalità demo quando viene disattivata. */
  clearDemoMessage(): void {
    if (this.state === 'disconnected' && this.message === DEMO_MESSAGE) {
      this.message = null
      this.emitStatus()
    }
  }

  shutdown(): void {
    this.stopped = true
    this.disconnecting = true
    this.generation += 1
    this.clearReconnectTimer()
    this.clearChatTimer()
    this.clearLiveTimer()
  }

  private readChannel(): string {
    return normalizeYouTubeChannel(this.config.get().youtubeChannel)
  }

  private async open(channel: string): Promise<void> {
    this.generation += 1
    const generation = this.generation
    this.clearReconnectTimer()
    this.clearChatTimer()
    this.clearLiveTimer()
    this.continuation = null

    this.channel = channel
    this.live = false
    this.setState('connecting', 'Connessione al canale YouTube…')

    const info = await fetchYouTubeChannelInfo(channel)
    if (generation !== this.generation || this.stopped || this.disconnecting) {
      return
    }

    if (!info) {
      this.setState('connecting', 'YouTube non ha risposto. Riconnessione…')
      this.scheduleReconnect()
      return
    }

    if (!info.exists) {
      this.setState(
        'error',
        `Canale YouTube “${youtubeChannelLabel(channel)}” non trovato. Controlla il nome.`
      )
      return
    }

    this.reconnectAttempt = 0
    this.chatFailures = 0
    this.live = info.live
    this.videoId = info.videoId
    this.pageUrl = info.pageUrl
    this.apiKey = info.apiKey
    this.clientVersion = info.clientVersion

    if (!info.live) {
      this.setState('connected', OFFLINE_MESSAGE)
      this.startLivePoll(channel)
      return
    }

    if (!info.chatContinuation || !info.apiKey || !info.clientVersion) {
      this.setState('connected', NO_CHAT_MESSAGE)
      this.startLivePoll(channel)
      return
    }

    this.continuation = info.chatContinuation
    this.firstChatPage = true
    this.setState('connected', null)
    this.startLivePoll(channel)
    this.scheduleChatPoll(0)
  }

  private scheduleChatPoll(delayMs: number): void {
    this.clearChatTimer()
    if (
      this.stopped ||
      this.disconnecting ||
      this.state !== 'connected' ||
      !this.continuation
    ) {
      return
    }

    this.chatTimer = setTimeout(() => {
      this.chatTimer = null
      void this.pollChat()
    }, delayMs)
  }

  private async pollChat(): Promise<void> {
    const generation = this.generation
    const channel = this.channel
    const continuation = this.continuation
    const apiKey = this.apiKey
    const clientVersion = this.clientVersion
    const pageUrl = this.pageUrl

    if (
      !channel ||
      !continuation ||
      !apiKey ||
      !clientVersion ||
      !pageUrl ||
      this.stopped ||
      this.disconnecting ||
      this.state !== 'connected'
    ) {
      return
    }

    const page = await fetchYouTubeChatPage({
      apiKey,
      clientVersion,
      continuation,
      pageUrl
    })

    if (
      generation !== this.generation ||
      this.stopped ||
      this.disconnecting ||
      this.state !== 'connected'
    ) {
      return
    }

    if (!page) {
      this.chatFailures += 1
      if (this.chatFailures >= MAX_CHAT_FAILURES) {
        this.chatFailures = 0
        this.continuation = null
        this.setState('connecting', 'Connessione alla chat di YouTube interrotta. Riconnessione…')
        this.scheduleReconnect()
        return
      }
      this.scheduleChatPoll(DEFAULT_CHAT_POLL_MS)
      return
    }

    this.chatFailures = 0
    const displayName = youtubeChannelLabel(channel)
    const isFirstPage = this.firstChatPage
    this.firstChatPage = false
    const oldestAllowed = Date.now() - MAX_INITIAL_MESSAGE_AGE_MS

    for (const action of page.actions) {
      const event = mapYouTubeAction(action, displayName)
      if (!event) {
        continue
      }
      if (event.type === 'message') {
        if (isFirstPage && event.message.timestamp < oldestAllowed) {
          continue
        }
        this.handlers.onMessage(event.message)
      } else if (event.type === 'remove') {
        this.handlers.onMessageRemoved(event.id)
      } else {
        this.handlers.onUserClear('youtube', event.authorId)
      }
    }

    this.continuation = page.continuation
    if (!this.continuation) {
      this.setState('connecting', 'La chat di YouTube si è chiusa. Riconnessione…')
      this.scheduleReconnect()
      return
    }

    const delay = Math.min(
      MAX_CHAT_POLL_MS,
      Math.max(MIN_CHAT_POLL_MS, page.timeoutMs ?? DEFAULT_CHAT_POLL_MS)
    )
    this.scheduleChatPoll(delay)
  }

  private startLivePoll(channel: string): void {
    this.clearLiveTimer()
    this.liveTimer = setInterval(() => {
      void this.pollLive(channel)
    }, LIVE_POLL_MS)
  }

  private async pollLive(channel: string): Promise<void> {
    const generation = this.generation
    if (
      this.stopped ||
      this.disconnecting ||
      this.channel !== channel ||
      this.state !== 'connected'
    ) {
      return
    }

    const info = await fetchYouTubeChannelInfo(channel)
    if (
      generation !== this.generation ||
      this.stopped ||
      this.disconnecting ||
      this.channel !== channel ||
      this.state !== 'connected'
    ) {
      return
    }

    if (!info) {
      return
    }

    if (!info.exists) {
      this.clearChatTimer()
      this.clearLiveTimer()
      this.continuation = null
      this.live = false
      this.setState(
        'error',
        `Canale YouTube “${youtubeChannelLabel(channel)}” non trovato. Controlla il nome.`
      )
      return
    }

    const wasLive = this.live
    this.live = info.live
    if (wasLive !== this.live) {
      this.emitStatus()
    }

    if (!info.live) {
      this.clearChatTimer()
      this.continuation = null
      this.videoId = null
      if (this.message !== OFFLINE_MESSAGE) {
        this.setState('connected', OFFLINE_MESSAGE)
      }
      return
    }

    if (!info.chatContinuation || !info.apiKey || !info.clientVersion) {
      this.clearChatTimer()
      this.continuation = null
      if (this.message !== NO_CHAT_MESSAGE) {
        this.setState('connected', NO_CHAT_MESSAGE)
      }
      return
    }

    const videoChanged = info.videoId !== this.videoId
    if (!this.continuation || videoChanged) {
      this.pageUrl = info.pageUrl
      this.apiKey = info.apiKey
      this.clientVersion = info.clientVersion
      this.videoId = info.videoId
      this.continuation = info.chatContinuation
      this.chatFailures = 0
      this.firstChatPage = true
      if (this.message !== null) {
        this.setState('connected', null)
      }
      this.scheduleChatPoll(0)
    }
  }

  private scheduleReconnect(): void {
    if (this.stopped || this.disconnecting || this.reconnectTimer) {
      return
    }
    const delayMs = Math.min(
      MAX_RECONNECT_DELAY_MS,
      1000 * 2 ** Math.min(this.reconnectAttempt, 6)
    )
    this.reconnectAttempt += 1
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null
      if (this.stopped || this.disconnecting) {
        return
      }
      const channel = this.readChannel()
      if (!channel) {
        this.setState('disconnected', null)
        return
      }
      void this.open(channel)
    }, delayMs)
  }

  private clearChatTimer(): void {
    if (this.chatTimer) {
      clearTimeout(this.chatTimer)
      this.chatTimer = null
    }
  }

  private clearLiveTimer(): void {
    if (this.liveTimer) {
      clearInterval(this.liveTimer)
      this.liveTimer = null
    }
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
  }

  private setState(state: YouTubeConnectionState, message: string | null): void {
    this.state = state
    this.message = message
    this.emitStatus()
  }

  private emitStatus(): void {
    this.handlers.onStatusChange()
  }
}
