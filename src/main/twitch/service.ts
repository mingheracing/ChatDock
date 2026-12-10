import type {
  ActivityEvent,
  ChatMessage,
  Platform,
  TwitchConnectionState,
  TwitchStatus
} from '../../shared/types'
import { normalizeTwitchChannel } from '../../shared/twitch-channel'
import type { ConfigStore } from '../config'
import { mapIrcActivity } from './activity'
import { fetchTwitchEmotes } from './emotes'
import { TwitchIrcConnection, type IrcMessage } from './irc'
import { fetchTwitchChannelInfo } from './live'
import { mapIrcMessage } from './mapper'
import { fetchTwitchChannelProfile, getCachedTwitchProfile } from './profiles'

const CONNECT_TIMEOUT_MS = 15000
const MAX_RECONNECT_DELAY_MS = 60000
const LIVE_POLL_MS = 60000
/** Attesa massima per le emote di terze parti prima di aprire la chat. */
const INITIAL_EMOTE_WAIT_MS = 1500

const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms))

export interface TwitchServiceHandlers {
  onMessage: (message: ChatMessage) => void
  /** Messaggio già mostrato, aggiornato con la foto del canale di origine. */
  onMessageUpdated: (message: ChatMessage) => void
  onMessageRemoved: (messageId: string) => void
  /** Evento per l'activity feed (abbonamenti, raid, bit). */
  onActivity: (event: ActivityEvent) => void
  onPlatformClear: (platform: Platform) => void
  onUserClear: (platform: Platform, authorId: string) => void
  onStatusChange: () => void
}

/**
 * Legge la chat pubblica di un canale Twitch in modo anonimo e in sola
 * lettura, tramite IRC su WebSocket. Non servono account, token o Client ID.
 */
export class TwitchService {
  private state: TwitchConnectionState = 'disconnected'
  private message: string | null = null
  private channel: string | null = null
  private live = false
  private connection: TwitchIrcConnection | null = null
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null
  private liveTimer: ReturnType<typeof setInterval> | null = null
  private reconnectAttempt = 0
  private generation = 0
  private stopped = false
  private disconnecting = false
  private emotes = new Map<string, string>()

  constructor(
    private readonly config: ConfigStore,
    private readonly handlers: TwitchServiceHandlers
  ) {
    this.channel = normalizeTwitchChannel(this.config.get().twitchChannel) || null
  }

  getStatus(): TwitchStatus {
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
      this.message = 'Modalità demo attiva: disattivala per collegare Twitch.'
      this.emitStatus()
      return
    }
    await this.connect()
  }

  /** Salva il canale scelto e azzera il collegamento precedente. */
  setChannel(channel: string): TwitchStatus {
    const normalized = normalizeTwitchChannel(channel)
    const previous = this.config.get().twitchChannel
    if (normalized !== previous) {
      this.config.update({ twitchChannel: normalized })
    }

    this.generation += 1
    this.clearReconnectTimer()
    this.clearLiveTimer()
    this.closeConnection()
    this.handlers.onPlatformClear('twitch')
    this.live = false
    this.channel = normalized || null

    if (!normalized) {
      this.setState('disconnected', null)
    } else if (this.config.get().demoMode) {
      this.state = 'disconnected'
      this.message = 'Modalità demo attiva: disattivala per collegare Twitch.'
      this.emitStatus()
    } else {
      this.setState('disconnected', null)
    }
    return this.getStatus()
  }

  /** Collegamento al canale salvato. */
  async connect(): Promise<TwitchStatus> {
    const channel = this.readChannel()
    if (!channel) {
      this.channel = null
      this.live = false
      this.setState('error', 'Inserisci il nome del canale Twitch e premi Connetti.')
      return this.getStatus()
    }

    if (
      this.state === 'connected' ||
      (this.state === 'connecting' && this.connection !== null)
    ) {
      return this.getStatus()
    }

    this.stopped = false
    this.disconnecting = false
    this.clearReconnectTimer()
    await this.open(channel)
    return this.getStatus()
  }

  /** Interrompe il collegamento senza cancellare il canale salvato. */
  disconnect(): TwitchStatus {
    this.disconnecting = true
    this.generation += 1
    this.clearReconnectTimer()
    this.clearLiveTimer()
    this.closeConnection()
    this.live = false
    this.handlers.onPlatformClear('twitch')
    this.setState('disconnected', null)
    this.disconnecting = false
    return this.getStatus()
  }

  /** Sospende tutto senza perdere il canale, usato dalla modalità demo. */
  suspend(): void {
    this.stopped = true
    this.generation += 1
    this.clearReconnectTimer()
    this.clearLiveTimer()
    this.closeConnection()
    this.live = false
    this.handlers.onPlatformClear('twitch')
    this.state = 'disconnected'
    this.message = 'Modalità demo attiva: disattivala per collegare Twitch.'
    this.emitStatus()
  }

  /** Toglie il messaggio della modalità demo quando viene disattivata. */
  clearDemoMessage(): void {
    if (this.state === 'disconnected' && this.message?.startsWith('Modalità demo')) {
      this.message = null
      this.emitStatus()
    }
  }

  shutdown(): void {
    this.stopped = true
    this.disconnecting = true
    this.generation += 1
    this.clearReconnectTimer()
    this.clearLiveTimer()
    this.closeConnection()
  }

  private readChannel(): string {
    return normalizeTwitchChannel(this.config.get().twitchChannel)
  }

  private async open(channel: string): Promise<void> {
    this.generation += 1
    const generation = this.generation
    this.clearLiveTimer()
    this.closeConnection()

    this.channel = channel
    this.live = false
    this.setState('connecting', 'Connessione al canale Twitch…')

    const info = await fetchTwitchChannelInfo(channel)
    if (generation !== this.generation || this.stopped || this.disconnecting) {
      return
    }

    if (info && !info.exists) {
      this.setState('error', `Canale Twitch “${channel}” non trovato. Controlla il nome.`)
      return
    }

    this.live = info?.live ?? false
    this.emitStatus()

    // Le emote di terze parti non devono ritardare troppo la connessione:
    // si aspetta al massimo un breve intervallo, poi si aggiornano in background.
    this.emotes = new Map()
    if (info?.id) {
      const emotePromise = fetchTwitchEmotes(info.id).catch(() => new Map<string, string>())
      const quick = await Promise.race([
        emotePromise,
        wait(INITIAL_EMOTE_WAIT_MS).then(() => null)
      ])
      if (generation !== this.generation || this.stopped || this.disconnecting) {
        return
      }
      if (quick) {
        this.emotes = quick
      }
      void emotePromise.then((map) => {
        if (generation === this.generation && !this.stopped && !this.disconnecting) {
          this.emotes = map
        }
      })
    }

    try {
      await this.openIrc(channel, generation)
    } catch (error) {
      if (generation !== this.generation || this.stopped || this.disconnecting) {
        return
      }
      this.closeConnection()
      const text = error instanceof Error ? error.message : String(error)
      this.setState('connecting', `${text} Riconnessione…`)
      this.scheduleReconnect()
      return
    }

    if (generation !== this.generation || this.stopped || this.disconnecting) {
      return
    }

    this.reconnectAttempt = 0
    this.setState('connected', null)
    this.startLivePoll(channel)
  }

  private openIrc(channel: string, generation: number): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      let settled = false
      let connection: TwitchIrcConnection | null = null

      const timeout = setTimeout(() => {
        finish(new Error('Twitch non ha risposto in tempo.'))
      }, CONNECT_TIMEOUT_MS)

      const finish = (error?: Error): void => {
        if (settled) {
          return
        }
        settled = true
        clearTimeout(timeout)
        if (error) {
          reject(error)
        } else {
          resolve()
        }
      }

      connection = new TwitchIrcConnection(channel, {
        onReady: () => {
          if (generation !== this.generation) {
            return
          }
          finish()
        },
        onLine: (message) => {
          if (generation === this.generation) {
            this.handleIrcMessage(message)
          }
        },
        onClosed: (info) => {
          if (!settled) {
            finish(
              new Error(
                info.code > 0
                  ? `Connessione a Twitch chiusa (${info.code}).`
                  : 'Connessione a Twitch chiusa.'
              )
            )
          }
          if (connection) {
            this.handleClosed(connection, info.intentional)
          }
        },
        onError: (message) => {
          console.warn('Twitch IRC:', message)
        }
      })

      this.connection = connection
      connection.connect()
    })
  }

  private handleClosed(connection: TwitchIrcConnection, intentional: boolean): void {
    if (this.connection !== connection) {
      return
    }
    this.connection = null
    if (intentional || this.stopped || this.disconnecting) {
      return
    }

    this.clearLiveTimer()
    this.setState('connecting', 'Connessione a Twitch interrotta. Riconnessione…')
    this.scheduleReconnect()
  }

  private handleIrcMessage(message: IrcMessage): void {
    switch (message.command) {
      case 'PRIVMSG': {
        const chat = mapIrcMessage(message, this.channel ?? 'twitch', this.emotes)
        if (chat) {
          this.handleChatMessage(chat)
        }
        this.handleActivity(message)
        break
      }
      case 'USERNOTICE': {
        this.handleActivity(message)
        break
      }
      case 'CLEARCHAT': {
        const targetUserId = message.tags['target-user-id']
        if (typeof targetUserId === 'string' && targetUserId.length > 0) {
          this.handlers.onUserClear('twitch', targetUserId)
        } else if (message.params.length < 2) {
          this.handlers.onPlatformClear('twitch')
        }
        break
      }
      case 'CLEARMSG': {
        const targetMessageId = message.tags['target-msg-id']
        if (typeof targetMessageId === 'string' && targetMessageId.length > 0) {
          this.handlers.onMessageRemoved(`twitch-${targetMessageId}`)
        }
        break
      }
      case 'NOTICE': {
        this.handleNotice(message)
        break
      }
      default:
        break
    }
  }

  private handleChatMessage(chat: ChatMessage): void {
    const source = chat.sourceChannel
    if (!source || !this.config.get().twitchSharedChatIcons) {
      this.handlers.onMessage(chat)
      return
    }

    const cached = getCachedTwitchProfile(source.id)
    if (cached !== undefined) {
      if (cached) {
        chat.sourceChannel = {
          id: source.id,
          ...(cached.displayName ? { name: cached.displayName } : {}),
          ...(cached.avatarUrl ? { avatarUrl: cached.avatarUrl } : {})
        }
      }
      this.handlers.onMessage(chat)
      return
    }

    // Il messaggio parte subito; la foto del canale arriva dopo e aggiorna
    // lo stesso messaggio, senza rallentare la chat.
    this.handlers.onMessage(chat)
    const generation = this.generation
    void fetchTwitchChannelProfile(source.id).then((profile) => {
      if (
        !profile ||
        generation !== this.generation ||
        this.stopped ||
        this.disconnecting ||
        !this.config.get().twitchSharedChatIcons
      ) {
        return
      }
      this.handlers.onMessageUpdated({
        ...chat,
        sourceChannel: {
          id: source.id,
          ...(profile.displayName ? { name: profile.displayName } : {}),
          ...(profile.avatarUrl ? { avatarUrl: profile.avatarUrl } : {})
        }
      })
    })
  }

  private handleActivity(message: IrcMessage): void {
    const event = mapIrcActivity(message)
    if (event) {
      this.handlers.onActivity(event)
    }
  }

  private handleNotice(message: IrcMessage): void {
    const text = message.params[message.params.length - 1] ?? ''
    if (
      text.includes('msg_banned') ||
      text.includes('msg_channel_suspended') ||
      text.toLowerCase().includes('suspended')
    ) {
      this.setState('error', 'Twitch non permette di leggere la chat di questo canale.')
      return
    }
    if (text.toLowerCase().includes('login authentication failed')) {
      this.setState('error', 'Twitch ha rifiutato la connessione anonima.')
      return
    }
    if (text.length > 0) {
      console.warn('Avviso Twitch:', text)
    }
  }

  private startLivePoll(channel: string): void {
    this.clearLiveTimer()
    this.liveTimer = setInterval(() => {
      void this.pollLive(channel)
    }, LIVE_POLL_MS)
  }

  private async pollLive(channel: string): Promise<void> {
    if (
      this.stopped ||
      this.disconnecting ||
      this.channel !== channel ||
      this.state !== 'connected'
    ) {
      return
    }

    const info = await fetchTwitchChannelInfo(channel)
    if (!info || this.channel !== channel || this.state !== 'connected') {
      return
    }
    if (this.live !== info.live) {
      this.live = info.live
      this.emitStatus()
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

  private closeConnection(): void {
    const connection = this.connection
    this.connection = null
    this.emotes = new Map()
    if (connection) {
      connection.close()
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

  private setState(state: TwitchConnectionState, message: string | null): void {
    this.state = state
    this.message = message
    this.emitStatus()
  }

  private emitStatus(): void {
    this.handlers.onStatusChange()
  }
}
