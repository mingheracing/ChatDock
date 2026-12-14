import type {
  ActivityEvent,
  ChatMessage,
  YouTubeConnectionState,
  YouTubeStatus
} from '../../shared/types'
import { youtubeChannelLabel } from '../../shared/youtube-channel'
import { fetchYouTubeChatPage } from './chat'
import { discoverYouTubeChannelLives } from './discover'
import { fetchYouTubeSourceInfo } from './live'
import { mapYouTubeAction, mapYouTubeActivity } from './mapper'

const LIVE_POLL_MS = 60000
const MAX_RECONNECT_DELAY_MS = 60000
const MIN_CHAT_POLL_MS = 2000
const MAX_CHAT_POLL_MS = 15000
const DEFAULT_CHAT_POLL_MS = 5000
const MAX_CHAT_FAILURES = 2
/** Alla prima lettura YouTube restituisce anche messaggi vecchi: si scartano. */
const MAX_INITIAL_MESSAGE_AGE_MS = 120000

const NO_CHAT_MESSAGE = 'La chat non è disponibile per questa diretta.'

export interface YouTubeReaderHandlers {
  onMessage: (message: ChatMessage) => void
  onMessageRemoved: (messageId: string) => void
  onUserClear: (authorId: string, source: string) => void
  onActivity: (event: ActivityEvent) => void
  onStatusChange: () => void
}

/**
 * Legge la chat pubblica di una singola fonte YouTube: un canale oppure il
 * link diretto di una diretta. Non serve un account Google, una chiave API
 * personale o un login.
 */
export class YouTubeReader {
  private state: YouTubeConnectionState = 'disconnected'
  private message: string | null = null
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
    private readonly source: string,
    private readonly handlers: YouTubeReaderHandlers
  ) {}

  getStatus(): YouTubeStatus {
    return {
      state: this.state,
      channel: this.source,
      live: this.live,
      message: this.message
    }
  }

  /** Collegamento alla fonte. */
  async connect(): Promise<YouTubeStatus> {
    if (this.state === 'connected' && this.live && this.chatTimer !== null) {
      return this.getStatus()
    }

    this.stopped = false
    this.disconnecting = false
    this.clearReconnectTimer()
    await this.open()
    return this.getStatus()
  }

  /** Interrompe il collegamento. */
  disconnect(): YouTubeStatus {
    this.disconnecting = true
    this.generation += 1
    this.clearReconnectTimer()
    this.clearChatTimer()
    this.clearLiveTimer()
    this.continuation = null
    this.live = false
    this.setState('disconnected', null)
    this.disconnecting = false
    return this.getStatus()
  }

  /** Ferma tutto senza emettere stati, usato quando la fonte viene rimossa. */
  shutdown(): void {
    this.stopped = true
    this.disconnecting = true
    this.generation += 1
    this.clearReconnectTimer()
    this.clearChatTimer()
    this.clearLiveTimer()
    this.continuation = null
    this.live = false
  }

  private async open(): Promise<void> {
    this.generation += 1
    const generation = this.generation
    this.clearReconnectTimer()
    this.clearChatTimer()
    this.clearLiveTimer()
    this.continuation = null

    this.live = false
    this.setState('connecting', 'Connessione alla diretta YouTube…')

    const info = await fetchYouTubeSourceInfo(this.source)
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
        `Diretta o canale YouTube “${youtubeChannelLabel(this.source)}” non trovato.`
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
      this.setState('connected', null)
      this.startLivePoll()
      return
    }

    if (!info.chatContinuation || !info.apiKey || !info.clientVersion) {
      this.setState('connected', NO_CHAT_MESSAGE)
      this.startLivePoll()
      return
    }

    this.continuation = info.chatContinuation
    this.firstChatPage = true
    this.setState('connected', null)
    this.startLivePoll()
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
    const continuation = this.continuation
    const apiKey = this.apiKey
    const clientVersion = this.clientVersion
    const pageUrl = this.pageUrl

    if (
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
    const displayName = youtubeChannelLabel(this.source)
    const isFirstPage = this.firstChatPage
    this.firstChatPage = false
    const oldestAllowed = Date.now() - MAX_INITIAL_MESSAGE_AGE_MS

    for (const action of page.actions) {
      const event = mapYouTubeAction(action, displayName)
      if (event) {
        if (event.type === 'message') {
          if (isFirstPage && event.message.timestamp < oldestAllowed) {
            continue
          }
          this.handlers.onMessage({ ...event.message, source: this.source })
        } else if (event.type === 'remove') {
          this.handlers.onMessageRemoved(event.id)
        } else {
          this.handlers.onUserClear(event.authorId, this.source)
        }
      }

      const activity = mapYouTubeActivity(action)
      if (activity && (!isFirstPage || activity.timestamp >= oldestAllowed)) {
        this.handlers.onActivity(activity)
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

  private startLivePoll(): void {
    this.clearLiveTimer()
    this.liveTimer = setInterval(() => {
      void this.pollLive()
    }, LIVE_POLL_MS)
  }

  private async pollLive(): Promise<void> {
    const generation = this.generation
    if (this.stopped || this.disconnecting || this.state !== 'connected') {
      return
    }

    const info = await fetchYouTubeSourceInfo(this.source)
    if (
      generation !== this.generation ||
      this.stopped ||
      this.disconnecting ||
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
        `Diretta o canale YouTube “${youtubeChannelLabel(this.source)}” non trovato.`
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
      if (this.message !== null) {
        this.setState('connected', null)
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
      void this.open()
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

const CHANNEL_REFRESH_MS = 60000
const CHANNEL_RETRY_MS = 15000

/**
 * Legge tutte le dirette attive di un canale YouTube (fino a
 * `MAX_YOUTUBE_SOURCES`) con un lettore separato per ciascuna. La scheda
 * "Live" del canale viene ricontrollata ogni minuto, così una nuova diretta
 * viene aggiunta senza dover riconnettere il canale.
 */
export class YouTubeChannelReader {
  private state: YouTubeConnectionState = 'disconnected'
  private message: string | null = null
  private readonly readers = new Map<string, YouTubeReader>()
  private refreshTimer: ReturnType<typeof setInterval> | null = null
  private retryTimer: ReturnType<typeof setTimeout> | null = null
  private generation = 0
  private stopped = false
  private disconnecting = false
  private refreshing = false

  constructor(
    private readonly source: string,
    private readonly handlers: YouTubeReaderHandlers
  ) {}

  getStatus(): YouTubeStatus {
    const snapshots = [...this.readers.values()].map((reader) => reader.getStatus())
    const live = snapshots.some((snapshot) => snapshot.live)

    let message = this.message
    if (!live) {
      message =
        snapshots.find((snapshot) => snapshot.message !== null)?.message ?? this.message
    } else if (this.message === null) {
      const liveChats = snapshots.filter((snapshot) => snapshot.live)
      if (
        liveChats.length > 0 &&
        liveChats.every((snapshot) => snapshot.message !== null)
      ) {
        message = liveChats[0]?.message ?? null
      }
    }

    return {
      state: this.state,
      channel: this.source,
      live,
      message
    }
  }

  /** Collegamento al canale e a tutte le sue dirette attive. */
  async connect(): Promise<YouTubeStatus> {
    if (this.state === 'connected' && this.readers.size > 0) {
      return this.getStatus()
    }

    this.stopped = false
    this.disconnecting = false
    this.generation += 1
    this.clearRetryTimer()
    this.state = 'connecting'
    this.message = 'Connessione alle dirette YouTube…'
    this.emitStatus()

    await this.refresh()
    return this.getStatus()
  }

  /** Interrompe il collegamento al canale e a tutte le sue dirette. */
  disconnect(): YouTubeStatus {
    this.disconnecting = true
    this.generation += 1
    this.clearTimers()
    this.stopReaders()
    this.state = 'disconnected'
    this.message = null
    this.emitStatus()
    this.disconnecting = false
    return this.getStatus()
  }

  /** Ferma tutto senza emettere stati, quando la fonte viene rimossa. */
  shutdown(): void {
    this.stopped = true
    this.disconnecting = true
    this.generation += 1
    this.clearTimers()
    this.stopReaders()
    this.message = null
  }

  private async refresh(): Promise<void> {
    if (this.refreshing || this.stopped || this.disconnecting) {
      return
    }

    this.refreshing = true
    const generation = this.generation
    try {
      const discovered = await discoverYouTubeChannelLives(this.source)
      if (generation !== this.generation || this.stopped || this.disconnecting) {
        return
      }

      if (!discovered) {
        if (this.readers.size === 0) {
          this.state = 'connecting'
          this.message = 'YouTube non ha risposto. Riconnessione…'
          this.emitStatus()
          this.scheduleRetry()
        }
        return
      }

      if (!discovered.exists) {
        this.clearTimers()
        this.stopReaders()
        this.state = 'error'
        this.message = `Diretta o canale YouTube “${youtubeChannelLabel(this.source)}” non trovato.`
        this.emitStatus()
        return
      }

      let videoIds = discovered.videoIds
      if (videoIds.length === 0) {
        const info = await fetchYouTubeSourceInfo(this.source)
        if (generation !== this.generation || this.stopped || this.disconnecting) {
          return
        }
        if (info === null) {
          if (this.readers.size === 0) {
            this.state = 'connecting'
            this.message = 'YouTube non ha risposto. Riconnessione…'
            this.emitStatus()
            this.scheduleRetry()
          }
          return
        }
        if (!info.exists) {
          this.clearTimers()
          this.stopReaders()
          this.state = 'error'
          this.message = `Diretta o canale YouTube “${youtubeChannelLabel(this.source)}” non trovato.`
          this.emitStatus()
          return
        }
        if (info.live && info.videoId) {
          videoIds = [info.videoId]
        }
      }

      this.clearRetryTimer()
      this.syncReaders(videoIds)
      this.state = 'connected'
      this.message = null
      this.emitStatus()
      this.startRefreshTimer()
    } finally {
      this.refreshing = false
    }
  }

  private syncReaders(videoIds: string[]): void {
    for (const [videoId, reader] of this.readers) {
      if (!videoIds.includes(videoId)) {
        reader.shutdown()
        this.readers.delete(videoId)
      }
    }

    for (const videoId of videoIds) {
      if (this.readers.has(videoId)) {
        continue
      }
      const reader = new YouTubeReader(
        `https://www.youtube.com/watch?v=${videoId}`,
        {
          onMessage: (message) => this.handlers.onMessage(message),
          onMessageRemoved: (messageId) => this.handlers.onMessageRemoved(messageId),
          onUserClear: (authorId, source) => this.handlers.onUserClear(authorId, source),
          onActivity: (event) => this.handlers.onActivity(event),
          onStatusChange: () => this.emitStatus()
        }
      )
      this.readers.set(videoId, reader)
      void reader.connect()
    }
  }

  private startRefreshTimer(): void {
    if (this.refreshTimer) {
      return
    }
    this.refreshTimer = setInterval(() => {
      void this.refresh()
    }, CHANNEL_REFRESH_MS)
  }

  private scheduleRetry(): void {
    if (this.stopped || this.disconnecting || this.retryTimer) {
      return
    }
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null
      if (this.stopped || this.disconnecting) {
        return
      }
      void this.refresh()
    }, CHANNEL_RETRY_MS)
  }

  private clearRetryTimer(): void {
    if (this.retryTimer) {
      clearTimeout(this.retryTimer)
      this.retryTimer = null
    }
  }

  private clearTimers(): void {
    this.clearRetryTimer()
    if (this.refreshTimer) {
      clearInterval(this.refreshTimer)
      this.refreshTimer = null
    }
  }

  private stopReaders(): void {
    for (const reader of this.readers.values()) {
      reader.shutdown()
    }
    this.readers.clear()
  }

  private emitStatus(): void {
    this.handlers.onStatusChange()
  }
}
