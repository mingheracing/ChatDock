import type { ActivityEvent, ActivityKind } from '../../shared/types'
import type { IrcMessage } from './irc'

let fallbackCounter = 0

const NOTICE_KIND: Record<string, ActivityKind> = {
  sub: 'sub',
  resub: 'resub',
  subgift: 'subgift',
  submysterygift: 'subgift',
  raid: 'raid'
}

function toNumber(value: unknown): number | undefined {
  if (typeof value !== 'string' || value === '') {
    return undefined
  }
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : undefined
}

function authorName(tags: Record<string, string>): string {
  if (typeof tags['display-name'] === 'string' && tags['display-name'].length > 0) {
    return tags['display-name']
  }
  if (typeof tags.login === 'string' && tags.login.length > 0) {
    return tags.login
  }
  return 'Qualcuno'
}

function timestamp(tags: Record<string, string>): number {
  const value = toNumber(tags['tmi-sent-ts'])
  return value !== undefined && value > 0 ? value : Date.now()
}

function eventId(prefix: string, tags: Record<string, string>): string {
  const id =
    typeof tags.id === 'string' && tags.id.length > 0
      ? tags.id
      : `${prefix}-${Date.now()}-${(fallbackCounter += 1)}`
  return `twitch-activity-${prefix}-${id}`
}

/**
 * Converte un messaggio della chat Twitch in un evento dell'activity feed.
 * Gestisce SUB/RESUB/SUB GIFT/RAID (USERNOTICE) e i bit (PRIVMSG con tag
 * `bits`). Con la connessione anonima questi eventi arrivano davvero; i
 * follow invece non sono disponibili.
 */
export function mapIrcActivity(message: IrcMessage): ActivityEvent | null {
  if (message.command === 'PRIVMSG') {
    const bits = toNumber(message.tags.bits)
    if (bits === undefined || bits <= 0) {
      return null
    }
    const author = authorName(message.tags)
    return {
      id: eventId('bits', message.tags),
      platform: 'twitch',
      kind: 'bits',
      author,
      text: `${author} ha inviato ${bits} bit`,
      amount: bits,
      timestamp: timestamp(message.tags)
    }
  }

  if (message.command !== 'USERNOTICE') {
    return null
  }

  const msgId = message.tags['msg-id'] ?? ''
  const kind = NOTICE_KIND[msgId]
  if (!kind) {
    return null
  }

  const author = authorName(message.tags)
  const months = toNumber(message.tags['msg-param-cumulative-months'])
  const recipients = toNumber(message.tags['msg-param-mass-gift-count'])
  const viewers = toNumber(message.tags['msg-param-viewerCount'])

  if (kind === 'sub') {
    return {
      id: eventId(msgId, message.tags),
      platform: 'twitch',
      kind,
      author,
      text: `${author} si è abbonato`,
      timestamp: timestamp(message.tags)
    }
  }

  if (kind === 'resub') {
    const showMonths = months !== undefined && months > 1
    return {
      id: eventId(msgId, message.tags),
      platform: 'twitch',
      kind,
      author,
      text: `${author} ha rinnovato l’abbonamento${showMonths ? ` (${months} mesi)` : ''}`,
      ...(showMonths ? { months } : {}),
      timestamp: timestamp(message.tags)
    }
  }

  if (kind === 'subgift') {
    if (recipients !== undefined && recipients > 1) {
      return {
        id: eventId(msgId, message.tags),
        platform: 'twitch',
        kind,
        author,
        text: `${author} ha regalato ${recipients} abbonamenti alla community`,
        amount: recipients,
        timestamp: timestamp(message.tags)
      }
    }
    const recipient =
      message.tags['msg-param-recipient-display-name'] ??
      message.tags['msg-param-recipient-user-name']
    return {
      id: eventId(msgId, message.tags),
      platform: 'twitch',
      kind,
      author,
      text:
        recipient && recipient.length > 0
          ? `${author} ha regalato un abbonamento a ${recipient}`
          : `${author} ha regalato un abbonamento`,
      timestamp: timestamp(message.tags)
    }
  }

  // raid
  const showViewers = viewers !== undefined && viewers > 0
  return {
    id: eventId(msgId, message.tags),
    platform: 'twitch',
    kind,
    author,
    text: `Raid da ${author}${showViewers ? ` con ${viewers} spettatori` : ''}`,
    ...(showViewers ? { viewers } : {}),
    timestamp: timestamp(message.tags)
  }
}
