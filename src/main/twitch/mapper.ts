import type { AuthorBadge, BadgeType, ChatMessage, ChatPart } from '../../shared/types'
import type { IrcMessage } from './irc'

const BADGE_MAP: Record<string, { type: BadgeType; label: string }> = {
  broadcaster: { type: 'owner', label: 'AUTORE' },
  moderator: { type: 'moderator', label: 'MOD' },
  vip: { type: 'vip', label: 'VIP' },
  founder: { type: 'subscriber', label: 'FONDATORE' },
  subscriber: { type: 'subscriber', label: 'SUB' },
  premium: { type: 'verified', label: 'PRIME' },
  partner: { type: 'verified', label: 'PARTNER' },
  staff: { type: 'verified', label: 'STAFF' },
  admin: { type: 'verified', label: 'ADMIN' },
  global_mod: { type: 'moderator', label: 'GLOBAL MOD' },
  turbo: { type: 'verified', label: 'TURBO' }
}

const MAX_BADGES = 3
const DEFAULT_AUTHOR_COLOR = '#b794f6'

let fallbackCounter = 0

export function twitchEmoteUrl(emoteId: string): string {
  return `https://static-cdn.jtvnw.net/emoticons/v2/${encodeURIComponent(emoteId)}/default/dark/2.0`
}

function addBadge(
  mapped: AuthorBadge[],
  seen: Set<string>,
  entry: { type: BadgeType; label: string } | undefined
): void {
  if (!entry || mapped.length >= MAX_BADGES) {
    return
  }
  const key = `${entry.type}:${entry.label}`
  if (seen.has(key)) {
    return
  }
  seen.add(key)
  mapped.push({ type: entry.type, label: entry.label })
}

/**
 * Converte il tag `badges` di Twitch (es. `moderator/1,subscriber/12`) in
 * badge leggibili. Aggiunge i badge impliciti dei tag `mod`, `subscriber` e
 * `turbo` se non sono già presenti.
 */
export function mapIrcBadges(tags: Record<string, string>): AuthorBadge[] {
  const mapped: AuthorBadge[] = []
  const seen = new Set<string>()
  const raw = tags.badges

  if (typeof raw === 'string' && raw.length > 0) {
    for (const entry of raw.split(',')) {
      const setId = entry.split('/')[0]
      if (setId) {
        addBadge(mapped, seen, BADGE_MAP[setId])
      }
      if (mapped.length >= MAX_BADGES) {
        break
      }
    }
  }

  if (tags.mod === '1') {
    addBadge(mapped, seen, BADGE_MAP.moderator)
  }
  if (tags.subscriber === '1') {
    addBadge(mapped, seen, BADGE_MAP.subscriber)
  }
  if (tags.turbo === '1') {
    addBadge(mapped, seen, BADGE_MAP.turbo)
  }

  return mapped
}

interface EmoteRange {
  id: string
  start: number
  end: number
}

function parseEmoteRanges(raw: string | undefined): EmoteRange[] {
  if (typeof raw !== 'string' || raw.length === 0) {
    return []
  }

  const ranges: EmoteRange[] = []
  for (const set of raw.split('/')) {
    const colon = set.indexOf(':')
    if (colon <= 0) {
      continue
    }
    const id = set.slice(0, colon)
    if (!/^\d+$/.test(id)) {
      continue
    }
    for (const range of set.slice(colon + 1).split(',')) {
      const dash = range.indexOf('-')
      if (dash <= 0) {
        continue
      }
      const start = Number(range.slice(0, dash))
      const end = Number(range.slice(dash + 1))
      if (
        !Number.isInteger(start) ||
        !Number.isInteger(end) ||
        start < 0 ||
        end < start
      ) {
        continue
      }
      ranges.push({ id, start, end })
    }
  }

  ranges.sort((a, b) => a.start - b.start)
  return ranges
}

/**
 * Divide il testo del messaggio in parti di testo ed emote usando il tag
 * `emotes`. I limiti sono in caratteri Unicode, quindi si usa Array.from.
 */
export function buildMessageParts(text: string, emotesTag: string | undefined): ChatPart[] {
  const characters = Array.from(text)
  if (characters.length === 0) {
    return []
  }

  const ranges = parseEmoteRanges(emotesTag)
  if (ranges.length === 0) {
    return [{ type: 'text', text }]
  }

  const parts: ChatPart[] = []
  let cursor = 0

  for (const range of ranges) {
    if (range.start < cursor || range.start >= characters.length) {
      continue
    }
    const end = Math.min(range.end, characters.length - 1)
    if (end < range.start) {
      continue
    }
    if (range.start > cursor) {
      parts.push({ type: 'text', text: characters.slice(cursor, range.start).join('') })
    }
    parts.push({
      type: 'emote',
      name: characters.slice(range.start, end + 1).join(''),
      url: twitchEmoteUrl(range.id)
    })
    cursor = end + 1
  }

  if (cursor < characters.length) {
    parts.push({ type: 'text', text: characters.slice(cursor).join('') })
  }

  return parts
}

/**
 * Sostituisce le parole del testo che corrispondono a un'emote di terze parti
 * (7TV, BetterTTV, FrankerFaceZ) con l'immagine corrispondente. Le emote
 * native di Twitch, già presenti nelle parti, restano invariate.
 */
export function applyThirdPartyEmotes(
  parts: ChatPart[],
  emotes: ReadonlyMap<string, string> | undefined
): ChatPart[] {
  if (!emotes || emotes.size === 0) {
    return parts
  }

  const result: ChatPart[] = []
  const pushText = (text: string): void => {
    if (text === '') {
      return
    }
    const last = result[result.length - 1]
    if (last && last.type === 'text') {
      last.text += text
    } else {
      result.push({ type: 'text', text })
    }
  }

  for (const part of parts) {
    if (part.type !== 'text') {
      result.push(part)
      continue
    }
    for (const piece of part.text.split(/(\s+)/)) {
      if (piece === '') {
        continue
      }
      if (/^\s+$/.test(piece)) {
        pushText(piece)
        continue
      }
      const url = emotes.get(piece)
      if (url) {
        result.push({ type: 'emote', name: piece, url })
      } else {
        pushText(piece)
      }
    }
  }

  return result
}

function validColor(value: unknown): string {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)
    ? value
    : DEFAULT_AUTHOR_COLOR
}

function parseTimestamp(value: unknown): number {
  const parsed = typeof value === 'string' ? Number(value) : Number.NaN
  return Number.isFinite(parsed) && parsed > 0 ? parsed : Date.now()
}

function nicknameFromPrefix(prefix: string | null): string {
  if (!prefix) {
    return 'utente'
  }
  const bang = prefix.indexOf('!')
  return bang > 0 ? prefix.slice(0, bang) : prefix
}

/**
 * Converte un messaggio PRIVMSG della chat IRC di Twitch in un messaggio
 * dell'overlay. Restituisce null se il messaggio non è utilizzabile.
 */
export function mapIrcMessage(
  message: IrcMessage,
  channel: string,
  thirdPartyEmotes?: ReadonlyMap<string, string>
): ChatMessage | null {
  if (message.command !== 'PRIVMSG' || message.params.length < 2) {
    return null
  }

  const text = message.params[1] ?? ''
  if (text.length === 0) {
    return null
  }

  const tags = message.tags
  const nick = nicknameFromPrefix(message.prefix)
  const name =
    typeof tags['display-name'] === 'string' && tags['display-name'].length > 0
      ? tags['display-name']
      : nick

  const messageId =
    typeof tags.id === 'string' && tags.id.length > 0
      ? tags.id
      : `${nick}-${Date.now()}-${(fallbackCounter += 1)}`

  const parts = applyThirdPartyEmotes(buildMessageParts(text, tags.emotes), thirdPartyEmotes)
  const hasEmote = parts.some((part) => part.type === 'emote')
  const renderedText = hasEmote
    ? parts.map((part) => (part.type === 'text' ? part.text : part.name)).join('')
    : text
  const sourceRoomId = tags['source-room-id']
  const sourceChannel =
    typeof sourceRoomId === 'string' && sourceRoomId.length > 0
      ? { id: sourceRoomId }
      : undefined

  return {
    id: `twitch-${messageId}`,
    platform: 'twitch',
    channel,
    author: {
      id:
        typeof tags['user-id'] === 'string' && tags['user-id'].length > 0
          ? tags['user-id']
          : nick,
      name,
      color: validColor(tags.color),
      avatarInitial: name.charAt(0).toUpperCase(),
      badges: mapIrcBadges(tags)
    },
    text: renderedText,
    ...(hasEmote ? { parts } : {}),
    ...(sourceChannel ? { sourceChannel } : {}),
    timestamp: parseTimestamp(tags['tmi-sent-ts'])
  }
}
