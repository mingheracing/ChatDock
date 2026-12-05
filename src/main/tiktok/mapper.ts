import type { AuthorBadge, BadgeType, ChatMessage } from '../../shared/types'

const MAX_BADGES = 3

const AUTHOR_COLORS = [
  '#14c8c2',
  '#6ee7e2',
  '#f4a261',
  '#a78bfa',
  '#60a5fa',
  '#f472b6',
  '#34d399',
  '#fbbf24'
]

interface TikTokUser {
  id?: unknown
  displayId?: unknown
  nickname?: unknown
  verified?: unknown
  subscribeInfo?: {
    isSubscribe?: unknown
  }
  fansClub?: {
    data?: {
      clubName?: unknown
    }
  }
}

interface TikTokUserIdentity {
  isModeratorOfAnchor?: unknown
  isSubscriberOfAnchor?: unknown
  isAnchor?: unknown
  isGiftGiverOfAnchor?: unknown
}

interface TikTokChatMessage {
  common?: {
    msgId?: unknown
    createTime?: unknown
  }
  user?: TikTokUser
  userIdentity?: TikTokUserIdentity
  content?: unknown
}

interface TikTokImDeleteMessage {
  deleteMsgIds?: unknown
  deleteUserIds?: unknown
}

function readString(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null
}

function readBoolean(value: unknown): boolean {
  return value === true
}

function colorFor(key: string): string {
  let hash = 0
  for (let index = 0; index < key.length; index += 1) {
    hash = (hash * 31 + key.charCodeAt(index)) >>> 0
  }
  return AUTHOR_COLORS[hash % AUTHOR_COLORS.length] ?? AUTHOR_COLORS[0]
}

function readTimestamp(value: unknown): number {
  if (typeof value === 'string' || typeof value === 'number') {
    const numeric = Number(value)
    if (Number.isFinite(numeric) && numeric > 0) {
      // TikTok invia i secondi; alcune versioni del proto usano millisecondi
      // o microsecondi. L'overlay lavora sempre in millisecondi.
      if (numeric < 100000000000) {
        return Math.round(numeric * 1000)
      }
      if (numeric >= 100000000000000) {
        return Math.round(numeric / 1000)
      }
      return Math.round(numeric)
    }
  }
  return Date.now()
}

function mapBadges(user: TikTokUser | undefined, identity: TikTokUserIdentity | undefined): AuthorBadge[] {
  const badges: AuthorBadge[] = []
  const seen = new Set<string>()

  const push = (type: BadgeType, label: string): void => {
    if (badges.length >= MAX_BADGES) {
      return
    }
    const key = `${type}:${label}`
    if (seen.has(key)) {
      return
    }
    seen.add(key)
    badges.push({ type, label })
  }

  if (readBoolean(identity?.isModeratorOfAnchor)) {
    push('moderator', 'MOD')
  }
  if (readBoolean(identity?.isAnchor)) {
    push('owner', 'AUTORE')
  }
  if (readBoolean(user?.verified)) {
    push('verified', 'VERIFICATO')
  }
  if (
    readBoolean(identity?.isSubscriberOfAnchor) ||
    readBoolean(user?.subscribeInfo?.isSubscribe)
  ) {
    push('subscriber', 'SUB')
  }
  if (readString(user?.fansClub?.data?.clubName)) {
    push('subscriber', 'FAN')
  }

  return badges
}

/**
 * Converte un messaggio della chat TikTok in un messaggio per l'overlay.
 * Restituisce null per i messaggi vuoti o non validi.
 */
export function mapTikTokChat(data: unknown, channel: string): ChatMessage | null {
  if (typeof data !== 'object' || data === null) {
    return null
  }

  const chat = data as TikTokChatMessage
  const text = readString(chat.content)?.trim() ?? ''
  if (text === '') {
    return null
  }

  const user = chat.user
  const displayId = readString(user?.displayId) ?? readString(user?.nickname) ?? 'utente'
  const nickname = readString(user?.nickname) ?? displayId
  const authorId = readString(user?.id) ?? displayId
  const rawId = readString(chat.common?.msgId)
  const timestamp = readTimestamp(chat.common?.createTime)

  return {
    id: `tiktok-${rawId ?? `${authorId}-${timestamp}`}`,
    platform: 'tiktok',
    channel,
    author: {
      id: authorId,
      name: displayId.startsWith('@') ? displayId : `@${displayId}`,
      color: colorFor(authorId),
      avatarInitial: nickname.replace(/^@/, '').charAt(0).toUpperCase(),
      badges: mapBadges(user, chat.userIdentity)
    },
    text,
    timestamp
  }
}

export interface TikTokDeletion {
  /** Identificatori completi dei messaggi da rimuovere. */
  ids: string[]
  /** Identificatori degli autori i cui messaggi vanno rimossi. */
  authorIds: string[]
}

/** Converte una cancellazione TikTok in messaggi e autori da rimuovere. */
export function mapTikTokDelete(data: unknown): TikTokDeletion {
  if (typeof data !== 'object' || data === null) {
    return { ids: [], authorIds: [] }
  }

  const deletion = data as TikTokImDeleteMessage
  const ids = (Array.isArray(deletion.deleteMsgIds) ? deletion.deleteMsgIds : [])
    .filter((value): value is string => typeof value === 'string' && value.length > 0)
    .map((value) => `tiktok-${value}`)
  const authorIds = (Array.isArray(deletion.deleteUserIds) ? deletion.deleteUserIds : []).filter(
    (value): value is string => typeof value === 'string' && value.length > 0
  )

  return { ids, authorIds }
}
