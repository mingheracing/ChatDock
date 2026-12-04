import { shell } from 'electron'
import type {
  ChatMessage,
  Platform,
  TwitchConnectionState,
  TwitchStatus
} from '../../shared/types'
import type { ConfigStore } from '../config'
import {
  createEventSubSubscription,
  getStreamLive,
  pollDeviceCode,
  refreshAccessToken,
  requestDeviceCode,
  revokeToken,
  TwitchHttpError,
  TWITCH_CHAT_SCOPE,
  TWITCH_SCOPES,
  validateToken
} from './api'
import { EventSubConnection } from './eventsub'
import { mapTwitchMessage } from './mapper'
import { TwitchTokenStore, type TwitchToken } from './token-store'

const DEVICE_CODE_POLL_DEFAULT_MS = 5000
const TOKEN_REFRESH_MARGIN_MS = 5 * 60 * 1000
const MIN_REFRESH_DELAY_MS = 60 * 1000
const CONNECT_TIMEOUT_MS = 20000
const MAX_RECONNECT_DELAY_MS = 60000
const REVOKE_TIMEOUT_MS = 3000

export interface TwitchServiceHandlers {
  onMessage: (message: ChatMessage) => void
  onMessageRemoved: (messageId: string) => void
  onPlatformClear: (platform: Platform) => void
  onUserClear: (platform: Platform, authorId: string) => void
  onStatusChange: () => void
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : null
}

function asString(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Collegamento a Twitch: Device Code Flow, rinnovo del token,
 * EventSub WebSocket, chat, cancellazioni e riconnessione.
 */
export class TwitchService {
  private readonly tokenStore: TwitchTokenStore
  private token: TwitchToken | null
  private state: TwitchConnectionState = 'disconnected'
  private message: string | null = null
  private login: string | null = null
  private live = false
  private deviceCode: string | null = null
  private verificationUri: string | null = null
  private deviceExpiresAt = 0
  private pollIntervalMs = DEVICE_CODE_POLL_DEFAULT_MS
  private pollTimer: ReturnType<typeof setTimeout> | null = null
  private devicePollCancelled = false
  private deviceFlowId = 0
  private refreshTimer: ReturnType<typeof setTimeout> | null = null
  private refreshPromise: Promise<void> | null = null
  private connection: EventSubConnection | null = null
  private pendingEventSubReject: ((error: Error) => void) | null = null
  private subscribedSessionId: string | null = null
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null
  private reconnectAttempt = 0
  private stopped = false
  private disconnecting = false

  constructor(
    private readonly config: ConfigStore,
    private readonly handlers: TwitchServiceHandlers
  ) {
    this.tokenStore = new TwitchTokenStore()
    this.token = this.tokenStore.load()
    this.login = this.token?.login ?? null
  }

  getStatus(): TwitchStatus {
    return {
      state: this.state,
      login: this.login,
      live: this.live,
      message: this.message,
      deviceCode: this.deviceCode,
      verificationUri: this.verificationUri,
      hasToken: this.token !== null,
      clientId: this.config.get().twitchClientId
    }
  }

  async start(): Promise<void> {
    this.stopped = false
    const clientId = this.config.get().twitchClientId
    if (!clientId) {
      if (this.token) {
        this.token = null
        this.tokenStore.clear()
      }
      this.setState('disconnected', null)
      return
    }
    if (this.config.get().demoMode) {
      this.state = 'disconnected'
      this.message = 'Modalità demo attiva: disattivala per collegare Twitch.'
      this.emitStatus()
      return
    }
    if (!this.token) {
      this.setState('disconnected', null)
      return
    }
    const result = await this.connectWithToken()
    if (result === 'auth') {
      this.handleAuthFailure('La sessione Twitch è scaduta. Ricollega l’account.')
    }
  }

  async connect(): Promise<TwitchStatus> {
    const clientId = this.config.get().twitchClientId
    if (!clientId) {
      throw new Error(
        'Inserisci il Client ID di Twitch e salvalo prima di collegare l’account.'
      )
    }
    if (
      this.state === 'waiting-for-user' ||
      this.state === 'connecting' ||
      this.state === 'connected'
    ) {
      return this.getStatus()
    }

    this.stopped = false
    this.clearReconnectTimer()

    if (this.token) {
      const result = await this.connectWithToken()
      if (result === 'ok' || result === 'transient') {
        return this.getStatus()
      }
      // Token non più valido: si passa al Device Code Flow.
      this.token = null
      this.tokenStore.clear()
      this.login = null
      this.live = false
    }

    await this.startDeviceFlow()
    return this.getStatus()
  }

  async disconnect(): Promise<TwitchStatus> {
    this.disconnecting = true
    this.cancelDeviceFlow()
    this.clearReconnectTimer()
    this.clearRefreshTimer()
    this.closeConnection()

    const token = this.token
    const clientId = this.config.get().twitchClientId
    this.token = null
    this.tokenStore.clear()
    this.login = null
    this.live = false

    if (token && clientId) {
      try {
        await Promise.race([
          revokeToken(clientId, token.accessToken),
          delay(REVOKE_TIMEOUT_MS)
        ])
      } catch (error) {
        console.warn(
          'Revoca del token Twitch non riuscita.',
          error instanceof Error ? error.message : error
        )
      }
    }

    this.handlers.onPlatformClear('twitch')
    this.setState('disconnected', null)
    this.disconnecting = false
    return this.getStatus()
  }

  shutdown(): void {
    this.stopped = true
    this.disconnecting = true
    this.cancelDeviceFlow()
    this.clearReconnectTimer()
    this.clearRefreshTimer()
    this.closeConnection()
  }

  /**
   * Sospende la connessione senza cancellare il token, usato quando si
   * attiva la modalità demo. Al ritorno si può riprendere con `start()`.
   */
  suspend(): void {
    this.stopped = true
    this.cancelDeviceFlow()
    this.clearReconnectTimer()
    this.clearRefreshTimer()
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

  async openVerificationPage(): Promise<void> {
    const uri = this.verificationUri ?? 'https://www.twitch.tv/activate'
    let parsed: URL
    try {
      parsed = new URL(uri)
    } catch {
      throw new Error('Indirizzo di verifica Twitch non valido.')
    }
    if (
      parsed.protocol !== 'https:' ||
      !['twitch.tv', 'www.twitch.tv', 'dev.twitch.tv'].includes(parsed.hostname)
    ) {
      throw new Error('Indirizzo di verifica Twitch non valido.')
    }
    await shell.openExternal(parsed.toString())
  }

  private async startDeviceFlow(): Promise<void> {
    this.cancelDeviceFlow()
    const flowId = this.deviceFlowId
    const clientId = this.config.get().twitchClientId
    if (!clientId) {
      throw new Error('Client ID di Twitch mancante.')
    }

    this.setState('waiting-for-user', 'Richiesta del codice a Twitch…')
    try {
      const response = await requestDeviceCode(clientId)
      if (flowId !== this.deviceFlowId || this.stopped || this.disconnecting) {
        return
      }
      this.deviceCode = response.user_code
      this.verificationUri = response.verification_uri
      this.deviceExpiresAt = Date.now() + response.expires_in * 1000
      this.pollIntervalMs = Math.max(2000, response.interval * 1000)
      this.devicePollCancelled = false
      this.setState(
        'waiting-for-user',
        'Apri la pagina Twitch e inserisci il codice mostrato qui sotto.'
      )
      this.schedulePoll()
    } catch (error) {
      if (flowId !== this.deviceFlowId || this.stopped || this.disconnecting) {
        return
      }
      this.failDeviceFlow(this.describeError(error))
    }
  }

  private schedulePoll(): void {
    if (this.devicePollCancelled || !this.deviceCode) {
      return
    }
    if (Date.now() >= this.deviceExpiresAt) {
      this.failDeviceFlow('Il codice è scaduto. Premi Collega Twitch per riprovare.')
      return
    }
    this.pollTimer = setTimeout(() => {
      this.pollTimer = null
      void this.pollOnce()
    }, this.pollIntervalMs)
  }

  private async pollOnce(): Promise<void> {
    if (this.devicePollCancelled || !this.deviceCode) {
      return
    }
    const flowId = this.deviceFlowId
    const clientId = this.config.get().twitchClientId
    if (!clientId) {
      this.failDeviceFlow('Client ID di Twitch mancante.')
      return
    }

    try {
      const response = await pollDeviceCode(clientId, this.deviceCode)
      if (this.devicePollCancelled || flowId !== this.deviceFlowId) {
        return
      }
      await this.handleTokenResponse(
        response,
        'Autorizzazione riuscita. Connessione a Twitch…'
      )
    } catch (error) {
      if (this.devicePollCancelled) {
        return
      }
      if (error instanceof TwitchHttpError) {
        if (error.code === 'authorization_pending') {
          this.schedulePoll()
          return
        }
        if (error.code === 'slow_down') {
          this.pollIntervalMs += 5000
          this.schedulePoll()
          return
        }
        if (error.code === 'expired_token') {
          this.failDeviceFlow('Il codice è scaduto. Premi Collega Twitch per riprovare.')
          return
        }
        if (error.code === 'access_denied') {
          this.failDeviceFlow(
            'Accesso negato. Premi Collega Twitch e accetta i permessi richiesti.'
          )
          return
        }
        if (error.status === 0) {
          // Problema di rete temporaneo: si continua a provare fino alla scadenza.
          this.schedulePoll()
          return
        }
      }
      this.failDeviceFlow(this.describeError(error))
    }
  }

  private async handleTokenResponse(
    response: Awaited<ReturnType<typeof pollDeviceCode>>,
    message: string
  ): Promise<void> {
    const accessToken = response.access_token
    if (typeof accessToken !== 'string' || accessToken.length === 0) {
      this.failDeviceFlow('Twitch non ha restituito un token valido.')
      return
    }

    const refreshToken = response.refresh_token ?? this.token?.refreshToken
    if (!refreshToken) {
      this.failDeviceFlow(
        'Twitch non ha restituito un token rinnovabile. Premi Collega Twitch per riprovare.'
      )
      return
    }

    const token: TwitchToken = {
      accessToken,
      refreshToken,
      expiresAt: Date.now() + response.expires_in * 1000,
      login: null,
      userId: null,
      scopes: Array.isArray(response.scope) ? response.scope : TWITCH_SCOPES
    }

    this.cancelDeviceFlow()
    this.token = token
    this.tokenStore.save(token)
    this.setState('connecting', message)

    const result = await this.connectWithToken()
    if (result === 'auth') {
      this.handleAuthFailure('Autorizzazione Twitch non valida. Ricollega l’account.')
    }
  }

  private async connectWithToken(): Promise<'ok' | 'auth' | 'transient'> {
    if (!this.token) {
      return 'auth'
    }
    if (!this.config.get().twitchClientId) {
      this.setState('error', 'Client ID di Twitch mancante.')
      return 'auth'
    }

    this.setState('connecting', 'Connessione a Twitch…')
    try {
      await this.ensureValidToken()
      await this.validateAccess()
      await this.refreshLiveStatus()
      await this.openEventSub()
      if (this.disconnecting || this.stopped) {
        return 'transient'
      }
      this.reconnectAttempt = 0
      this.scheduleRefresh()
      this.setState('connected', null)
      return 'ok'
    } catch (error) {
      this.closeConnection()
      if (this.disconnecting || this.stopped) {
        return 'transient'
      }
      if (this.isAuthError(error)) {
        return 'auth'
      }
      const message = this.describeError(error)
      this.setState('connecting', `${message} Riconnessione…`)
      this.scheduleReconnect()
      return 'transient'
    }
  }

  private async ensureValidToken(): Promise<void> {
    if (!this.token) {
      throw new TwitchHttpError('Nessun token Twitch disponibile.', 401, 'no_token')
    }
    if (this.token.expiresAt - Date.now() > 60_000) {
      return
    }
    await this.refreshToken()
  }

  private async refreshToken(): Promise<void> {
    if (!this.token) {
      throw new TwitchHttpError('Nessun token Twitch disponibile.', 401, 'no_token')
    }
    if (this.refreshPromise) {
      return this.refreshPromise
    }
    const clientId = this.config.get().twitchClientId
    if (!clientId) {
      throw new TwitchHttpError('Client ID di Twitch mancante.', 400, 'invalid client')
    }

    this.refreshPromise = (async () => {
      const current = this.token
      if (!current) {
        throw new TwitchHttpError('Nessun token Twitch disponibile.', 401, 'no_token')
      }
      const response = await refreshAccessToken(clientId, current.refreshToken)
      const next: TwitchToken = {
        ...current,
        accessToken: response.access_token,
        refreshToken: response.refresh_token ?? current.refreshToken,
        expiresAt: Date.now() + response.expires_in * 1000,
        scopes: Array.isArray(response.scope) ? response.scope : current.scopes
      }
      this.token = next
      this.tokenStore.save(next)
      this.scheduleRefresh()
      this.emitStatus()
    })()

    try {
      await this.refreshPromise
    } finally {
      this.refreshPromise = null
    }
  }

  private scheduleRefresh(): void {
    this.clearRefreshTimer()
    if (!this.token || this.stopped || this.disconnecting) {
      return
    }
    const delayMs = Math.max(
      MIN_REFRESH_DELAY_MS,
      this.token.expiresAt - Date.now() - TOKEN_REFRESH_MARGIN_MS
    )
    this.refreshTimer = setTimeout(() => {
      this.refreshTimer = null
      if (this.stopped || this.disconnecting) {
        return
      }
      void this.refreshToken().catch((error: unknown) => {
        if (this.isAuthError(error)) {
          this.handleAuthFailure('La sessione Twitch è scaduta. Ricollega l’account.')
          return
        }
        this.scheduleRefresh()
      })
    }, delayMs)
  }

  private async withToken<T>(
    operation: (clientId: string, accessToken: string) => Promise<T>
  ): Promise<T> {
    await this.ensureValidToken()
    const clientId = this.config.get().twitchClientId
    if (!clientId || !this.token) {
      throw new TwitchHttpError('Token Twitch non disponibile.', 401, 'no_token')
    }

    try {
      return await operation(clientId, this.token.accessToken)
    } catch (error) {
      if (this.isAuthError(error)) {
        await this.refreshToken()
        if (!this.token) {
          throw error
        }
        return await operation(clientId, this.token.accessToken)
      }
      throw error
    }
  }

  private async validateAccess(): Promise<void> {
    const validation = await this.withToken((_clientId, accessToken) =>
      validateToken(accessToken)
    )
    const scopes = Array.isArray(validation.scopes)
      ? validation.scopes.filter((scope): scope is string => typeof scope === 'string')
      : []
    if (!scopes.includes(TWITCH_CHAT_SCOPE)) {
      throw new TwitchHttpError(
        'Manca il permesso per leggere la chat. Ricollega Twitch.',
        403,
        'missing_scope'
      )
    }

    if (!this.token) {
      return
    }
    const login =
      typeof validation.login === 'string' && validation.login.length > 0
        ? validation.login
        : this.token.login
    const userId =
      typeof validation.user_id === 'string' && validation.user_id.length > 0
        ? validation.user_id
        : this.token.userId
    this.login = login
    this.token = { ...this.token, login, userId, scopes }
    this.tokenStore.save(this.token)
    this.emitStatus()
  }

  private async refreshLiveStatus(): Promise<void> {
    const userId = this.token?.userId
    if (!userId) {
      return
    }
    this.live = await this.withToken((clientId, accessToken) =>
      getStreamLive(clientId, accessToken, userId)
    )
    this.emitStatus()
  }

  private async openEventSub(): Promise<void> {
    this.closeConnection()
    if (!this.token?.userId) {
      throw new Error('Utente Twitch non disponibile.')
    }

    await new Promise<void>((resolve, reject) => {
      let settled = false
      let connection: EventSubConnection | null = null
      const timeout = setTimeout(() => {
        if (settled) {
          return
        }
        settled = true
        reject(new Error('Twitch non ha risposto in tempo.'))
      }, CONNECT_TIMEOUT_MS)

      const finish = (error?: Error): void => {
        if (settled) {
          return
        }
        settled = true
        this.pendingEventSubReject = null
        clearTimeout(timeout)
        if (error) {
          reject(error)
        } else {
          resolve()
        }
      }

      this.pendingEventSubReject = (error) => finish(error)

      connection = new EventSubConnection({
        onWelcome: (sessionId) => {
          void this.handleWelcome(sessionId)
            .then(() => finish())
            .catch((error: unknown) => {
              if (!settled) {
                finish(error instanceof Error ? error : new Error(String(error)))
                return
              }
              if (this.isAuthError(error)) {
                this.handleAuthFailure('La sessione Twitch è scaduta. Ricollega l’account.')
                return
              }
              console.warn(
                'Sottoscrizioni Twitch non riuscite durante la riconnessione.',
                this.describeError(error)
              )
              if (connection) {
                this.closeConnection()
                this.setState('connecting', 'Riconnessione a Twitch…')
                this.scheduleReconnect()
              }
            })
        },
        onNotification: (type, event) => {
          this.handleNotification(type, event)
        },
        onRevoked: (type) => {
          this.handleRevoked(type)
        },
        onClosed: (info) => {
          if (!settled) {
            finish(
              new Error(
                `Connessione a Twitch chiusa (${info.code})${
                  info.reason ? `: ${info.reason}` : ''
                }.`
              )
            )
          }
          if (connection) {
            this.handleConnectionClosed(connection, info.intentional)
          }
        },
        onError: (message) => {
          console.warn('EventSub Twitch:', message)
        }
      })

      this.connection = connection
      connection.connect()
    })
  }

  private async handleWelcome(sessionId: string): Promise<void> {
    const activeConnection = this.connection
    if (!activeConnection || this.stopped || this.disconnecting) {
      throw new Error('Connessione a Twitch interrotta durante l’avvio.')
    }

    if (this.subscribedSessionId === sessionId) {
      this.setState('connected', null)
      return
    }

    const userId = this.token?.userId
    if (!userId) {
      throw new Error('Utente Twitch non disponibile.')
    }

    this.subscribedSessionId = sessionId
    const condition = { broadcaster_user_id: userId, user_id: userId }

    await this.withToken((clientId, accessToken) =>
      createEventSubSubscription(
        clientId,
        accessToken,
        sessionId,
        'channel.chat.message',
        '1',
        condition
      )
    )

    if (this.connection !== activeConnection) {
      throw new Error('Connessione a Twitch interrotta durante l’avvio.')
    }

    const optionalSubscriptions: Array<{
      type: string
      version: string
      condition: Record<string, string>
    }> = [
      { type: 'channel.chat.clear', version: '1', condition },
      { type: 'channel.chat.clear_user_messages', version: '1', condition },
      { type: 'channel.chat.message_delete', version: '1', condition },
      {
        type: 'stream.online',
        version: '1',
        condition: { broadcaster_user_id: userId }
      },
      {
        type: 'stream.offline',
        version: '1',
        condition: { broadcaster_user_id: userId }
      }
    ]

    for (const subscription of optionalSubscriptions) {
      try {
        await this.withToken((clientId, accessToken) =>
          createEventSubSubscription(
            clientId,
            accessToken,
            sessionId,
            subscription.type,
            subscription.version,
            subscription.condition
          )
        )
      } catch (error) {
        if (
          error instanceof TwitchHttpError &&
          (error.status === 401 || error.code === 'invalid_grant')
        ) {
          throw error
        }
        console.warn(
          `Sottoscrizione Twitch ${subscription.type} non riuscita.`,
          this.describeError(error)
        )
      }
    }

    if (this.connection !== activeConnection) {
      throw new Error('Connessione a Twitch interrotta durante l’avvio.')
    }

    this.reconnectAttempt = 0
    this.setState('connected', null)
  }

  private handleConnectionClosed(connection: EventSubConnection, intentional: boolean): void {
    if (this.connection !== connection) {
      return
    }
    if (intentional || this.disconnecting || this.stopped) {
      return
    }

    this.connection = null
    this.subscribedSessionId = null
    this.setState('connecting', 'Connessione a Twitch interrotta. Riconnessione…')
    this.scheduleReconnect()
  }

  private handleRevoked(type: string): void {
    if (this.disconnecting || this.stopped) {
      return
    }
    console.warn(`Sottoscrizione Twitch revocata: ${type}`)
    const connection = this.connection
    this.connection = null
    this.subscribedSessionId = null
    if (connection) {
      connection.close()
    }
    this.setState('connecting', 'Twitch ha rinnovato la sessione. Riconnessione…')
    this.scheduleReconnect()
  }

  private handleNotification(type: string, event: unknown): void {
    switch (type) {
      case 'channel.chat.message': {
        const message = mapTwitchMessage(event)
        if (message) {
          this.handlers.onMessage(message)
        }
        break
      }
      case 'channel.chat.clear': {
        this.handlers.onPlatformClear('twitch')
        break
      }
      case 'channel.chat.clear_user_messages': {
        const record = asRecord(event)
        const targetUserId = asString(record?.target_user_id)
        if (targetUserId) {
          this.handlers.onUserClear('twitch', targetUserId)
        }
        break
      }
      case 'channel.chat.message_delete': {
        const record = asRecord(event)
        const messageId = asString(record?.message_id)
        if (messageId) {
          this.handlers.onMessageRemoved(`twitch-${messageId}`)
        }
        break
      }
      case 'stream.online': {
        this.live = true
        this.emitStatus()
        break
      }
      case 'stream.offline': {
        this.live = false
        this.emitStatus()
        break
      }
      default:
        break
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
      void this.connectWithToken().then((result) => {
        if (result === 'auth') {
          this.handleAuthFailure('La sessione Twitch è scaduta. Ricollega l’account.')
        }
      })
    }, delayMs)
  }

  private handleAuthFailure(message: string): void {
    this.clearRefreshTimer()
    this.clearReconnectTimer()
    this.closeConnection()
    this.token = null
    this.tokenStore.clear()
    this.login = null
    this.live = false
    this.setState('error', message)
  }

  private cancelDeviceFlow(): void {
    this.devicePollCancelled = true
    this.deviceFlowId += 1
    if (this.pollTimer) {
      clearTimeout(this.pollTimer)
      this.pollTimer = null
    }
    this.deviceCode = null
    this.verificationUri = null
    this.deviceExpiresAt = 0
    this.pollIntervalMs = DEVICE_CODE_POLL_DEFAULT_MS
  }

  private failDeviceFlow(message: string): void {
    this.cancelDeviceFlow()
    this.setState('error', message)
  }

  private closeConnection(): void {
    const connection = this.connection
    this.connection = null
    this.subscribedSessionId = null
    const reject = this.pendingEventSubReject
    this.pendingEventSubReject = null
    if (reject) {
      reject(new Error('Connessione a Twitch chiusa.'))
    }
    if (connection) {
      connection.close()
    }
  }

  private clearRefreshTimer(): void {
    if (this.refreshTimer) {
      clearTimeout(this.refreshTimer)
      this.refreshTimer = null
    }
  }

  private clearReconnectTimer(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
  }

  private isAuthError(error: unknown): boolean {
    if (!(error instanceof TwitchHttpError)) {
      return false
    }
    if (error.status === 401 || error.status === 403) {
      return true
    }
    const code = error.code?.toLowerCase() ?? ''
    return (
      error.code === 'invalid_grant' ||
      error.code === 'invalid client' ||
      error.code === 'invalid_client' ||
      error.code === 'Unauthorized' ||
      error.code === 'invalid_token' ||
      error.code === 'no_token' ||
      error.code === 'no_user' ||
      code.includes('refresh token') ||
      code.includes('invalid device code') ||
      code.includes('expired token')
    )
  }

  private describeError(error: unknown): string {
    if (error instanceof TwitchHttpError) {
      if (error.code === 'invalid client' || error.code === 'invalid_client') {
        return 'Client ID non valido. Controlla di averlo copiato correttamente.'
      }
      if (error.code === 'invalid_grant') {
        return 'L’autorizzazione Twitch è scaduta. Ricollega l’account.'
      }
      if (error.code === 'Unauthorized' || error.code === 'invalid_token') {
        return 'Sessione Twitch non valida. Ricollega l’account.'
      }
      if (error.code === 'no_token' || error.code === 'no_user') {
        return 'Nessun account Twitch collegato.'
      }
      if (error.status === 403) {
        return 'Permesso mancante: ricollega Twitch e accetta l’accesso alla chat.'
      }
      if (error.status === 429) {
        return 'Twitch ha ricevuto troppe richieste. Riprova tra poco.'
      }
      if (error.status >= 500) {
        return 'Twitch non è disponibile in questo momento. Riprova tra poco.'
      }
      return error.message
    }
    if (error instanceof Error) {
      return error.message
    }
    return 'Errore sconosciuto di Twitch.'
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
