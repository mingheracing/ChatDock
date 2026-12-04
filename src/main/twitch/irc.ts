export interface IrcMessage {
  tags: Record<string, string>
  prefix: string | null
  command: string
  params: string[]
}

export interface IrcCloseInfo {
  code: number
  reason: string
  intentional: boolean
}

export interface IrcHandlers {
  /** Chiamato quando il canale è stato raggiunto (JOIN o ROOMSTATE). */
  onReady: () => void
  onLine: (message: IrcMessage) => void
  onClosed: (info: IrcCloseInfo) => void
  onError: (message: string) => void
}

const IRC_URL = 'wss://irc-ws.chat.twitch.tv:443'
/** Se Twitch non invia nulla per questo tempo, la connessione è considerata morta. */
const WATCHDOG_MS = 10 * 60 * 1000

function unescapeTagValue(value: string): string {
  let result = ''
  for (let index = 0; index < value.length; index += 1) {
    const character = value[index]
    if (character !== '\\') {
      result += character
      continue
    }
    const next = value[index + 1]
    if (next === undefined) {
      result += '\\'
      continue
    }
    index += 1
    switch (next) {
      case ':':
        result += ';'
        break
      case 's':
        result += ' '
        break
      case 'r':
        result += '\r'
        break
      case 'n':
        result += '\n'
        break
      case '\\':
        result += '\\'
        break
      default:
        result += next
        break
    }
  }
  return result
}

/**
 * Interpreta una riga del protocollo IRC di Twitch.
 * Restituisce null se la riga è vuota o non riconoscibile.
 */
export function parseIrcLine(line: string): IrcMessage | null {
  let rest = line.trim()
  if (rest === '') {
    return null
  }

  const tags: Record<string, string> = {}
  if (rest.startsWith('@')) {
    const space = rest.indexOf(' ')
    if (space === -1) {
      return null
    }
    for (const pair of rest.slice(1, space).split(';')) {
      if (pair === '') {
        continue
      }
      const equals = pair.indexOf('=')
      if (equals === -1) {
        tags[pair] = ''
        continue
      }
      tags[pair.slice(0, equals)] = unescapeTagValue(pair.slice(equals + 1))
    }
    rest = rest.slice(space + 1)
  }

  let prefix: string | null = null
  if (rest.startsWith(':')) {
    const space = rest.indexOf(' ')
    if (space === -1) {
      return null
    }
    prefix = rest.slice(1, space)
    rest = rest.slice(space + 1)
  }

  const space = rest.indexOf(' ')
  const command = (space === -1 ? rest : rest.slice(0, space)).toUpperCase()
  if (command === '') {
    return null
  }

  let remainder = space === -1 ? '' : rest.slice(space + 1)
  const params: string[] = []
  while (remainder.length > 0) {
    if (remainder.startsWith(':')) {
      params.push(remainder.slice(1))
      break
    }
    const nextSpace = remainder.indexOf(' ')
    if (nextSpace === -1) {
      params.push(remainder)
      break
    }
    params.push(remainder.slice(0, nextSpace))
    remainder = remainder.slice(nextSpace + 1)
  }

  return { tags, prefix, command, params }
}

/**
 * Connessione anonima e in sola lettura alla chat IRC di Twitch.
 * Non richiede account, token o Client ID.
 */
export class TwitchIrcConnection {
  private socket: WebSocket | null = null
  private intentional = false
  private ready = false
  private watchdog: ReturnType<typeof setTimeout> | null = null
  private readonly nick = `justinfan${Math.floor(Math.random() * 90000) + 10000}`

  constructor(
    private readonly channel: string,
    private readonly handlers: IrcHandlers
  ) {}

  connect(): void {
    this.closeSocket()
    this.intentional = false
    this.ready = false

    let socket: WebSocket
    try {
      socket = new WebSocket(IRC_URL)
    } catch (error) {
      this.handlers.onError(
        error instanceof Error ? error.message : 'Impossibile aprire la connessione a Twitch.'
      )
      this.handlers.onClosed({
        code: 0,
        reason: 'Connessione non avviata.',
        intentional: false
      })
      return
    }

    this.socket = socket

    socket.addEventListener('open', () => {
      if (this.socket !== socket) {
        return
      }
      this.send('PASS SCHMOOPIIE')
      this.send(`NICK ${this.nick}`)
      this.send(`USER ${this.nick} 0 * :${this.nick}`)
      this.send('CAP REQ :twitch.tv/tags twitch.tv/commands')
      this.send(`JOIN #${this.channel}`)
      this.resetWatchdog()
    })

    socket.addEventListener('message', (event) => {
      if (this.socket !== socket) {
        return
      }
      this.resetWatchdog()
      const data = typeof event.data === 'string' ? event.data : ''
      for (const line of data.split('\r\n')) {
        if (line !== '') {
          this.handleLine(line)
        }
      }
    })

    socket.addEventListener('error', () => {
      if (this.socket !== socket) {
        return
      }
      this.handlers.onError('Errore di rete con la chat di Twitch.')
    })

    socket.addEventListener('close', (event) => {
      if (this.socket !== socket) {
        return
      }
      this.socket = null
      this.clearWatchdog()
      this.handlers.onClosed({
        code: event.code,
        reason: event.reason,
        intentional: this.intentional
      })
    })
  }

  close(): void {
    this.intentional = true
    this.closeSocket()
  }

  private handleLine(line: string): void {
    const message = parseIrcLine(line)
    if (!message) {
      return
    }

    if (message.command === 'PING') {
      this.send(`PONG :${message.params[0] ?? 'tmi.twitch.tv'}`)
      return
    }

    if (message.command === 'RECONNECT') {
      this.intentional = false
      this.closeSocket()
      this.handlers.onClosed({
        code: 0,
        reason: 'Twitch ha chiesto di riconnettersi.',
        intentional: false
      })
      return
    }

    if (!this.ready) {
      const target = `#${this.channel}`
      const isJoin = message.command === 'JOIN' && message.params[0]?.toLowerCase() === target
      const isRoomState =
        message.command === 'ROOMSTATE' && message.params[0]?.toLowerCase() === target
      if (isJoin || isRoomState) {
        this.ready = true
        this.handlers.onReady()
      }
    }

    this.handlers.onLine(message)
  }

  private send(line: string): void {
    const socket = this.socket
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(line)
    }
  }

  private resetWatchdog(): void {
    this.clearWatchdog()
    this.watchdog = setTimeout(() => {
      this.watchdog = null
      if (!this.socket) {
        return
      }
      this.intentional = false
      this.closeSocket()
      this.handlers.onClosed({
        code: 0,
        reason: 'Nessun dato ricevuto da Twitch.',
        intentional: false
      })
    }, WATCHDOG_MS)
  }

  private clearWatchdog(): void {
    if (this.watchdog) {
      clearTimeout(this.watchdog)
      this.watchdog = null
    }
  }

  private closeSocket(): void {
    const socket = this.socket
    this.socket = null
    this.clearWatchdog()
    if (socket) {
      try {
        socket.close()
      } catch {
        // La connessione era già chiusa.
      }
    }
  }
}
