import {
  ControlEvent,
  TikTokLiveConnection,
  UserOfflineError,
  WebcastEvent
} from 'tiktok-live-connector'
import type {
  ActivityEvent,
  ChatMessage,
  Platform,
  TikTokConnectionState,
  TikTokStatus
} from '../../shared/types'
import { normalizeTikTokUsername, tiktokUsernameLabel } from '../../shared/tiktok-username'
import type { ConfigStore } from '../config'
import { mapTikTokGift, mapTikTokSubscribe } from './activity'
import { mapTikTokChat, mapTikTokDelete } from './mapper'

const LIVE_POLL_MS = 60000
const MAX_RECONNECT_DELAY_MS = 60000
const MAX_PROBE_FAILURES = 3
const PROBE_TIMEOUT_MS = 20000
const CONNECT_TIMEOUT_MS = 45000
/** TikTok invia anche messaggi recenti all'apertura: si scartano i più vecchi. */
const MAX_INITIAL_MESSAGE_AGE_MS = 120000

const DEMO_MESSAGE = 'Modalità demo attiva: disattivala per collegare TikTok.'

export interface TikTokServiceHandlers {
  onMessage: (message: ChatMessage) => void
  onMessageRemoved: (messageId: string) => void
  onPlatformClear: (platform: Platform) => void
  onUserClear: (platform: Platform, authorId: string) => void
  onActivity: (event: ActivityEvent) => void
  onStatusChange: () => void
}

/**
 * Legge la chat pubblica di una diretta TikTok usando il solo username.
 *
 * La libreria `tiktok-live-connector` si collega al servizio Webcast di TikTok
 * e usa un servizio esterno di firma (Euler Stream). Non serve un account
 * TikTok: l'app legge soltanto i messaggi della chat.
 */
export class TikTokService {
  private state: TikTokConnectionState = 'disconnected'
  private message: string | null = null
  private channel: string | null = null
  private live = false
  private connection: TikTokLiveConnection | null = null
  private probe: TikTokLiveConnection | null = null
  private probeChannel: string | null = null
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null
  private liveTimer: ReturnType<typeof setInterval> | null = null
  private reconnectAttempt = 0
  private probeFailures = 0
  private generation = 0
  private stopped = false
  private disconnecting = false

  constructor(
    private readonly config: ConfigStore,
    private readonly handlers: TikTokServiceHandlers
  ) {
    this.channel = normalizeTikTokUsername(this.config.get().tiktokUsername) || null
  }

  getStatus(): TikTokStatus {
    return {
      state: this.state,
      channel: this.channel,
      live: this.live,
      message: this.message
    }
  }

  /** Avvia il collegamento all'avvio dell'app, se c'è uno username salvato. */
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

  /** Salva lo username scelto e azzera il collegamento precedente. */
  setChannel(channel: string): TikTokStatus {
    const normalized = normalizeTikTokUsername(channel)
    const previous = this.config.get().tiktokUsername
    if (normalized !== previous) {
      this.config.update({ tiktokUsername: normalized })
    }

    this.generation += 1
    this.clearReconnectTimer()
    this.clearLiveTimer()
    this.teardown()
    this.live = false
    this.channel = normalized || null
    this.handlers.onPlatformClear('tiktok')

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
  async connect(): Promise<TikTokStatus> {
    const channel = this.readChannel()
    if (!channel) {
      this.channel = null
      this.live = false
      this.setState('error', 'Inserisci lo username TikTok e premi Connetti.')
      return this.getStatus()
    }

    if (this.state === 'connected' && this.live && this.connection) {
      return this.getStatus()
    }

    this.stopped = false
    this.disconnecting = false
    this.clearReconnectTimer()
    await this.open(channel)
    return this.getStatus()
  }

  /** Interrompe il collegamento senza cancellare lo username salvato. */
  disconnect(): TikTokStatus {
    this.disconnecting = true
    this.generation += 1
    this.clearReconnectTimer()
    this.clearLiveTimer()
    this.teardown()
    this.live = false
    this.handlers.onPlatformClear('tiktok')
    this.setState('disconnected', null)
    this.disconnecting = false
    return this.getStatus()
  }

  /** Sospende tutto senza perdere lo username, usato dalla modalità demo. */
  suspend(): void {
    this.stopped = true
    this.generation += 1
    this.clearReconnectTimer()
    this.clearLiveTimer()
    this.teardown()
    this.live = false
    this.handlers.onPlatformClear('tiktok')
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
    this.clearLiveTimer()
    this.teardown()
  }

  private readChannel(): string {
    return normalizeTikTokUsername(this.config.get().tiktokUsername)
  }

  private async open(channel: string): Promise<void> {
    this.generation += 1
    const generation = this.generation
    this.clearReconnectTimer()
    this.clearLiveTimer()
    this.teardown()

    this.channel = channel
    this.live = false
    this.setState('connecting', `Connessione a TikTok (${tiktokUsernameLabel(channel)})…`)

    let live: boolean
    try {
      live = await this.probeLive(channel)
    } catch (error) {
      if (generation !== this.generation || this.stopped || this.disconnecting) {
        return
      }
      console.error('Controllo dello stato live TikTok fallito.', error)
      this.probeFailures += 1
      if (this.probeFailures >= MAX_PROBE_FAILURES) {
        this.probeFailures = 0
        this.setState(
          'error',
          `Canale TikTok “${tiktokUsernameLabel(channel)}” non trovato o non raggiungibile. Controlla lo username.`
        )
        return
      }
      this.setState('connecting', 'TikTok non ha risposto. Riconnessione…')
      this.scheduleReconnect()
      return
    }

    if (generation !== this.generation || this.stopped || this.disconnecting) {
      return
    }

    this.probeFailures = 0
    if (!live) {
      this.setState('connected', null)
      this.startLivePoll(channel)
      return
    }

    await this.connectLive(channel, generation)
  }

  private getProbe(channel: string): TikTokLiveConnection {
    if (!this.probe || this.probeChannel !== channel) {
      this.probe = new TikTokLiveConnection(channel, {
        processInitialData: false,
        fetchRoomInfoOnConnect: false
      })
      this.probeChannel = channel
    }
    return this.probe
  }

  private async probeLive(channel: string): Promise<boolean> {
    let timer: ReturnType<typeof setTimeout> | undefined
    try {
      return await Promise.race([
        this.getProbe(channel).fetchIsLive(),
        new Promise<boolean>((_resolve, reject) => {
          timer = setTimeout(
            () => reject(new Error('TikTok non ha risposto al controllo live.')),
            PROBE_TIMEOUT_MS
          )
        })
      ])
    } finally {
      if (timer) {
        clearTimeout(timer)
      }
    }
  }

  private async connectLive(channel: string, generation: number): Promise<void> {
    const connection = new TikTokLiveConnection(channel, {
      processInitialData: false,
      enableExtendedGiftInfo: false
    })
    this.connection = connection
    const channelLabel = tiktokUsernameLabel(channel)

    let connectTimer: ReturnType<typeof setTimeout> | null = null
    const clearConnectTimer = (): void => {
      if (connectTimer) {
        clearTimeout(connectTimer)
        connectTimer = null
      }
    }

    // Se TikTok non risponde, il pulsante non deve restare bloccato per sempre.
    connectTimer = setTimeout(() => {
      connectTimer = null
      if (
        generation !== this.generation ||
        this.stopped ||
        this.disconnecting ||
        this.connection !== connection
      ) {
        return
      }
      this.generation += 1
      this.connection = null
      void connection.disconnect().catch(() => {
        // La connessione potrebbe essere già chiusa.
      })
      this.live = false
      this.setState('connecting', 'TikTok non ha risposto. Riconnessione…')
      this.scheduleReconnect()
    }, CONNECT_TIMEOUT_MS)

    connection.on(ControlEvent.CONNECTED, () => {
      if (generation !== this.generation || this.stopped || this.disconnecting) {
        return
      }
      clearConnectTimer()
      this.reconnectAttempt = 0
      this.probeFailures = 0
      this.clearLiveTimer()
      this.live = true
      this.setState('connected', null)
    })

    connection.on(WebcastEvent.CHAT, (data) => {
      if (generation !== this.generation || this.stopped || this.disconnecting) {
        return
      }
      const message = mapTikTokChat(data, channelLabel)
      if (message) {
        if (Date.now() - message.timestamp > MAX_INITIAL_MESSAGE_AGE_MS) {
          return
        }
        this.handlers.onMessage(message)
      }
    })

    connection.on(WebcastEvent.IM_DELETE, (data) => {
      if (generation !== this.generation || this.stopped || this.disconnecting) {
        return
      }
      const deletion = mapTikTokDelete(data)
      for (const id of deletion.ids) {
        this.handlers.onMessageRemoved(id)
      }
      for (const authorId of deletion.authorIds) {
        this.handlers.onUserClear('tiktok', authorId)
      }
    })

    connection.on(WebcastEvent.GIFT, (data) => {
      if (generation !== this.generation || this.stopped || this.disconnecting) {
        return
      }
      const event = mapTikTokGift(data)
      if (event) {
        this.handlers.onActivity(event)
      }
    })

    connection.on(WebcastEvent.SUB_NOTIFY, (data) => {
      if (generation !== this.generation || this.stopped || this.disconnecting) {
        return
      }
      const event = mapTikTokSubscribe(data)
      if (event) {
        this.handlers.onActivity(event)
      }
    })

    connection.on(WebcastEvent.STREAM_END, () => {
      this.handleDrop(
        generation,
        'La diretta TikTok è terminata. Attendo una nuova diretta.'
      )
    })

    connection.on(ControlEvent.DISCONNECTED, () => {
      this.handleDrop(generation, 'Connessione a TikTok interrotta. Riconnessione…')
    })

    connection.on(ControlEvent.ERROR, ({ info, exception }) => {
      if (generation !== this.generation) {
        return
      }
      console.error('Errore TikTok:', info?.name ?? info, exception?.message ?? '')
    })

    try {
      await connection.connect()
    } catch (error) {
      clearConnectTimer()
      if (generation !== this.generation || this.stopped || this.disconnecting) {
        return
      }
      if (this.connection === connection) {
        this.connection = null
      }

      if (error instanceof UserOfflineError) {
        this.live = false
        this.setState('connected', null)
        this.startLivePoll(channel)
        return
      }

      console.error('Collegamento alla chat TikTok fallito.', error)
      this.live = false
      this.setState('connecting', 'Connessione alla chat TikTok non riuscita. Riconnessione…')
      this.scheduleReconnect()
    }
  }

  private handleDrop(generation: number, message: string): void {
    if (generation !== this.generation || this.stopped || this.disconnecting) {
      return
    }
    this.live = false
    this.connection = null
    this.setState('connecting', message)
    this.scheduleReconnect()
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
      this.state !== 'connected' ||
      this.live
    ) {
      return
    }

    let live: boolean
    try {
      live = await this.probeLive(channel)
    } catch {
      this.probe = null
      this.probeChannel = null
      return
    }

    if (
      generation !== this.generation ||
      this.stopped ||
      this.disconnecting ||
      this.channel !== channel ||
      this.state !== 'connected' ||
      this.live
    ) {
      return
    }

    if (live) {
      this.clearLiveTimer()
      await this.connectLive(channel, generation)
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

  private teardown(): void {
    const connection = this.connection
    this.connection = null
    if (connection) {
      void connection.disconnect().catch(() => {
        // La connessione potrebbe essere già chiusa.
      })
    }
    this.probe = null
    this.probeChannel = null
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

  private setState(state: TikTokConnectionState, message: string | null): void {
    this.state = state
    this.message = message
    this.emitStatus()
  }

  private emitStatus(): void {
    this.handlers.onStatusChange()
  }
}
