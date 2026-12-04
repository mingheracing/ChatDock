const DEFAULT_EVENTSUB_URL = 'wss://eventsub.wss.twitch.tv/ws'
const RECONNECT_WELCOME_TIMEOUT_MS = 15000

interface EventSubEnvelope {
  metadata?: {
    message_type?: string
  }
  payload?: Record<string, unknown>
}

export interface EventSubClosedInfo {
  intentional: boolean
  code: number
  reason: string
}

export interface EventSubHandlers {
  onWelcome: (sessionId: string) => void
  onNotification: (type: string, event: unknown) => void
  onRevoked: (type: string) => void
  onClosed: (info: EventSubClosedInfo) => void
  onError: (message: string) => void
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : null
}

function asString(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null
}

function asNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

/**
 * Connessione a EventSub via WebSocket.
 * Gestisce keepalive, riconnessione richiesta da Twitch e chiusura.
 * Le sottoscrizioni restano responsabilità del chiamante.
 */
export class EventSubConnection {
  private current: WebSocket | null = null
  private reconnectSocket: WebSocket | null = null
  private intentional = false
  private keepaliveSeconds = 0
  private keepaliveTimer: ReturnType<typeof setTimeout> | null = null
  private reconnectWelcomeTimer: ReturnType<typeof setTimeout> | null = null

  constructor(private readonly handlers: EventSubHandlers) {}

  connect(url = DEFAULT_EVENTSUB_URL): void {
    this.intentional = false
    this.open(url, false)
  }

  close(): void {
    this.intentional = true
    this.clearTimers()
    const sockets = [this.current, this.reconnectSocket]
    this.current = null
    this.reconnectSocket = null
    for (const socket of sockets) {
      if (socket) {
        this.safeClose(socket)
      }
    }
  }

  private open(url: string, isReconnect: boolean): void {
    let socket: WebSocket
    try {
      socket = new WebSocket(url)
    } catch (error) {
      this.handlers.onError(
        error instanceof Error ? error.message : 'Impossibile aprire la connessione a Twitch.'
      )
      if (!isReconnect) {
        this.handlers.onClosed({ intentional: false, code: 0, reason: 'open failed' })
      }
      return
    }

    if (isReconnect) {
      this.reconnectSocket = socket
    } else {
      this.current = socket
    }

    socket.addEventListener('message', (event) => {
      this.handleMessage(socket, event.data)
    })

    socket.addEventListener('error', () => {
      if (!this.intentional) {
        this.handlers.onError('Errore di rete con Twitch.')
      }
    })

    socket.addEventListener('close', (event) => {
      this.handleClose(socket, event.code, event.reason)
    })

    if (isReconnect) {
      this.reconnectWelcomeTimer = setTimeout(() => {
        if (this.reconnectSocket === socket) {
          this.reconnectSocket = null
          this.safeClose(socket)
          if (!this.intentional) {
            this.handlers.onError('La connessione di riserva a Twitch non ha risposto.')
          }
        }
      }, RECONNECT_WELCOME_TIMEOUT_MS)
    }
  }

  private handleMessage(socket: WebSocket, rawData: unknown): void {
    if (socket !== this.current && socket !== this.reconnectSocket) {
      return
    }

    let text: string | null = null
    if (typeof rawData === 'string') {
      text = rawData
    } else if (rawData instanceof ArrayBuffer) {
      text = Buffer.from(rawData).toString('utf8')
    } else if (Buffer.isBuffer(rawData)) {
      text = rawData.toString('utf8')
    }
    if (!text) {
      return
    }

    let envelope: EventSubEnvelope
    try {
      envelope = JSON.parse(text) as EventSubEnvelope
    } catch {
      return
    }

    const messageType = envelope.metadata?.message_type
    const payload = asRecord(envelope.payload)
    if (!messageType || !payload) {
      return
    }

    if (socket === this.reconnectSocket && messageType !== 'session_welcome') {
      return
    }

    this.resetKeepalive()

    switch (messageType) {
      case 'session_welcome': {
        const session = asRecord(payload.session)
        const sessionId = asString(session?.id)
        if (!sessionId) {
          return
        }

        if (socket === this.reconnectSocket) {
          const oldSocket = this.current
          this.current = socket
          this.reconnectSocket = null
          if (this.reconnectWelcomeTimer) {
            clearTimeout(this.reconnectWelcomeTimer)
            this.reconnectWelcomeTimer = null
          }
          if (oldSocket) {
            this.safeClose(oldSocket)
          }
        }

        const keepalive = asNumber(session?.keepalive_timeout_seconds) ?? 10
        this.startKeepalive(keepalive)
        this.handlers.onWelcome(sessionId)
        break
      }
      case 'session_keepalive':
        break
      case 'session_reconnect': {
        const session = asRecord(payload.session)
        const reconnectUrl = asString(session?.reconnect_url)
        if (
          reconnectUrl &&
          reconnectUrl.startsWith('wss://') &&
          !this.reconnectSocket
        ) {
          this.open(reconnectUrl, true)
        }
        break
      }
      case 'revocation': {
        const subscription = asRecord(payload.subscription)
        const type = asString(subscription?.type)
        if (type) {
          this.handlers.onRevoked(type)
        }
        break
      }
      case 'notification': {
        if (socket !== this.current) {
          break
        }
        const subscription = asRecord(payload.subscription)
        const type = asString(subscription?.type)
        if (type) {
          this.handlers.onNotification(type, payload.event)
        }
        break
      }
      default:
        break
    }
  }

  private handleClose(socket: WebSocket, code: number, reason: string): void {
    if (socket === this.reconnectSocket) {
      this.reconnectSocket = null
      if (this.reconnectWelcomeTimer) {
        clearTimeout(this.reconnectWelcomeTimer)
        this.reconnectWelcomeTimer = null
      }
      if (!this.intentional) {
        this.handlers.onError('La connessione di riserva a Twitch si è chiusa.')
      }
      return
    }

    if (socket !== this.current) {
      return
    }

    this.current = null
    this.clearTimers()
    this.handlers.onClosed({
      intentional: this.intentional,
      code,
      reason
    })
  }

  private startKeepalive(seconds: number): void {
    this.keepaliveSeconds = seconds
    this.resetKeepalive()
  }

  private resetKeepalive(): void {
    this.clearKeepalive()
    if (this.keepaliveSeconds <= 0) {
      return
    }
    const timeout = Math.max(20, this.keepaliveSeconds + 10) * 1000
    this.keepaliveTimer = setTimeout(() => {
      this.keepaliveTimer = null
      const socket = this.current
      this.current = null
      if (socket) {
        this.safeClose(socket)
      }
      if (!this.intentional) {
        this.handlers.onError('Twitch non invia più dati. Riconnessione…')
        this.handlers.onClosed({ intentional: false, code: 0, reason: 'keepalive timeout' })
      }
    }, timeout)
  }

  private clearKeepalive(): void {
    if (this.keepaliveTimer) {
      clearTimeout(this.keepaliveTimer)
      this.keepaliveTimer = null
    }
  }

  private clearTimers(): void {
    this.clearKeepalive()
    if (this.reconnectWelcomeTimer) {
      clearTimeout(this.reconnectWelcomeTimer)
      this.reconnectWelcomeTimer = null
    }
  }

  private safeClose(socket: WebSocket): void {
    try {
      socket.close(1000, 'chiusura')
    } catch {
      // Il socket potrebbe essere già chiuso.
    }
  }
}
