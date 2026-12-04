import type { AuthorBadge, BadgeType, ChatMessage, ChatPart } from '../../shared/types'

interface TwitchBadge {
  set_id?: string
  id?: string
  info?: string
}

interface TwitchFragment {
  type?: string
  text?: string
  emote?: {
    id?: string
    emote_set_id?: string
    owner_id?: string
  }
}

interface TwitchMessageEvent {
  message_id?: string
  broadcaster_user_id?: string
  broadcaster_user_login?: string
  chatter_user_id?: string
  chatter_user_login?: string
  chatter_user_name?: string
  color?: string
  badges?: TwitchBadge[]
  message?: {
    text?: string
    fragments?: TwitchFragment[]
  }
  message_timestamp?: string
  message_type?: string
}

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

export function twitchEmoteUrl(emoteId: string): string {
  return `https://static-cdn.jtvnw.net/emoticons/v2/${encodeURIComponent(emoteId)}/default/dark/2.0`
}

export function mapTwitchBadges(badges: TwitchBadge[] | undefined): AuthorBadge[] {
  if (!Array.isArray(badges)) {
    return []
  }

  const mapped: AuthorBadge[] = []
  const seen = new Set<string>()

  for (const badge of badges) {
    if (typeof badge?.set_id !== 'string') {
      continue
    }
    const entry = BADGE_MAP[badge.set_id]
    if (!entry) {
      continue
    }
    const key = `${entry.type}:${entry.label}`
    if (seen.has(key)) {
      continue
    }
    seen.add(key)
    mapped.push({ type: entry.type, label: entry.label })
    if (mapped.length >= MAX_BADGES) {
      break
    }
  }

  return mapped
}

function mapFragments(fragments: TwitchFragment[] | undefined): ChatPart[] {
  if (!Array.isArray(fragments)) {
    return []
  }

  const parts: ChatPart[] = []
  for (const fragment of fragments) {
    if (typeof fragment?.text !== 'string') {
      continue
    }
    const emoteId = fragment.emote?.id
    if (fragment.type === 'emote' && typeof emoteId === 'string' && emoteId.length > 0) {
      parts.push({
        type: 'emote',
        name: fragment.text,
        url: twitchEmoteUrl(emoteId)
      })
      continue
    }
    if (fragment.text.length > 0) {
      parts.push({ type: 'text', text: fragment.text })
    }
  }
  return parts
}

function validColor(value: unknown): string {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)
    ? value
    : DEFAULT_AUTHOR_COLOR
}

function parseTimestamp(value: unknown): number {
  if (typeof value === 'string') {
    const parsed = Date.parse(value)
    if (Number.isFinite(parsed)) {
      return parsed
    }
  }
  return Date.now()
}

/**
 * Converte un evento `channel.chat.message` di EventSub in un messaggio
 * dell'overlay. Restituisce null se l'evento non è utilizzabile.
 */
export function mapTwitchMessage(rawEvent: unknown): ChatMessage | null {
  if (typeof rawEvent !== 'object' || rawEvent === null) {
    return null
  }

  const event = rawEvent as TwitchMessageEvent
  const messageId = event.message_id
  if (typeof messageId !== 'string' || messageId.length === 0) {
    return null
  }

  const login = event.chatter_user_login
  const name =
    typeof event.chatter_user_name === 'string' && event.chatter_user_name.length > 0
      ? event.chatter_user_name
      : typeof login === 'string' && login.length > 0
        ? login
        : 'Utente'

  const parts = mapFragments(event.message?.fragments)
  const hasEmote = parts.some((part) => part.type === 'emote')
  const fallbackText =
    typeof event.message?.text === 'string' ? event.message.text : ''

  let text = fallbackText
  if (parts.length > 0 && hasEmote) {
    text = parts
      .map((part) => (part.type === 'text' ? part.text : part.name))
      .join('')
  } else if (text.length === 0) {
    text = parts
      .map((part) => (part.type === 'text' ? part.text : part.name))
      .join('')
  }

  if (text.length === 0 && parts.length === 0) {
    return null
  }

  return {
    id: `twitch-${messageId}`,
    platform: 'twitch',
    channel:
      typeof event.broadcaster_user_login === 'string' && event.broadcaster_user_login.length > 0
        ? event.broadcaster_user_login
        : 'twitch',
    author: {
      id:
        typeof event.chatter_user_id === 'string' && event.chatter_user_id.length > 0
          ? event.chatter_user_id
          : typeof login === 'string' && login.length > 0
            ? login
            : 'unknown',
      name,
      color: validColor(event.color),
      avatarInitial: name.charAt(0).toUpperCase(),
      badges: mapTwitchBadges(event.badges)
    },
    text,
    ...(hasEmote && parts.length > 0 ? { parts } : {}),
    timestamp: parseTimestamp(event.message_timestamp)
  }
}
