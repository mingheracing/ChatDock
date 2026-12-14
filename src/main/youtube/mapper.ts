import type {
  ActivityEvent,
  AuthorBadge,
  BadgeType,
  ChatMessage,
  ChatPart
} from '../../shared/types'
import { asRecord, readString } from './parse'

const MAX_BADGES = 3
const DEFAULT_AUTHOR_COLOR = '#f28b82'

const ICON_BADGES: Record<string, { type: BadgeType; label: string }> = {
  MODERATOR: { type: 'moderator', label: 'MOD' },
  OWNER: { type: 'owner', label: 'AUTORE' },
  VERIFIED: { type: 'verified', label: 'VERIFICATO' }
}

let fallbackCounter = 0

export type YouTubeChatEvent =
  | { type: 'message'; message: ChatMessage }
  | { type: 'remove'; id: string }
  | { type: 'remove-author'; authorId: string }

function readText(value: unknown): string | null {
  if (typeof value === 'string') {
    return value
  }

  const record = asRecord(value)
  if (!record) {
    return null
  }
  if (typeof record.simpleText === 'string') {
    return record.simpleText
  }
  if (Array.isArray(record.runs)) {
    const text = record.runs
      .map((run) => readText(asRecord(run)?.text) ?? '')
      .join('')
    return text.length > 0 ? text : null
  }

  return null
}

function badgeFromTooltip(tooltip: string): { type: BadgeType; label: string } | null {
  const lower = tooltip.toLowerCase()
  if (lower.includes('moderator')) {
    return { type: 'moderator', label: 'MOD' }
  }
  if (lower.includes('owner')) {
    return { type: 'owner', label: 'AUTORE' }
  }
  if (lower.includes('verified')) {
    return { type: 'verified', label: 'VERIFICATO' }
  }
  if (lower.includes('founder')) {
    return { type: 'subscriber', label: 'FONDATORE' }
  }
  if (lower.includes('member') || lower.includes('subscriber')) {
    return { type: 'subscriber', label: 'SUB' }
  }
  return null
}

function mapBadges(raw: unknown): AuthorBadge[] {
  const list = Array.isArray(raw) ? raw : []
  const badges: AuthorBadge[] = []
  const seen = new Set<string>()

  for (const entry of list) {
    if (badges.length >= MAX_BADGES) {
      break
    }

    const renderer = asRecord(asRecord(entry)?.liveChatAuthorBadgeRenderer)
    if (!renderer) {
      continue
    }

    const iconType = readText(asRecord(renderer.icon)?.iconType) ?? ''
    const tooltip = readText(renderer.tooltip) ?? ''
    const mapped =
      ICON_BADGES[iconType] ??
      badgeFromTooltip(tooltip) ??
      (asRecord(renderer.customThumbnail) ? { type: 'subscriber' as const, label: 'MEMBRO' } : null)

    if (!mapped) {
      continue
    }
    const key = `${mapped.type}:${mapped.label}`
    if (seen.has(key)) {
      continue
    }
    seen.add(key)
    badges.push(mapped)
  }

  return badges
}

function readColor(value: unknown): string | null {
  let numeric: number
  if (typeof value === 'number') {
    numeric = value
  } else if (typeof value === 'string' && /^\d+$/.test(value)) {
    numeric = Number(value)
  } else {
    return null
  }

  if (!Number.isFinite(numeric) || numeric <= 0) {
    return null
  }

  const unsigned = numeric >>> 0
  const red = (unsigned >> 16) & 0xff
  const green = (unsigned >> 8) & 0xff
  const blue = unsigned & 0xff
  if (red === 0 && green === 0 && blue === 0) {
    return null
  }

  return `#${[red, green, blue]
    .map((part) => part.toString(16).padStart(2, '0'))
    .join('')}`
}

function mergeTextParts(parts: ChatPart[]): ChatPart[] {
  const merged: ChatPart[] = []
  for (const part of parts) {
    const previous = merged[merged.length - 1]
    if (part.type === 'text' && previous?.type === 'text') {
      merged[merged.length - 1] = { type: 'text', text: previous.text + part.text }
    } else {
      merged.push(part)
    }
  }
  return merged
}

function buildParts(message: unknown): { parts: ChatPart[]; text: string } | null {
  const record = asRecord(message)
  if (!record) {
    return null
  }

  const runs = Array.isArray(record.runs) ? record.runs : []
  const parts: ChatPart[] = []
  let text = ''

  for (const run of runs) {
    const item = asRecord(run)
    if (!item) {
      continue
    }

    if (typeof item.text === 'string') {
      if (item.text.length > 0) {
        parts.push({ type: 'text', text: item.text })
        text += item.text
      }
      continue
    }

    const emoji = asRecord(item.emoji)
    if (!emoji) {
      continue
    }

    const image = asRecord(emoji.image)
    const thumbnails = Array.isArray(image?.thumbnails) ? image.thumbnails : []
    const lastThumbnail =
      thumbnails.length > 0 ? asRecord(thumbnails[thumbnails.length - 1]) : null
    const url = readString(lastThumbnail?.url)
    const shortcuts = Array.isArray(emoji.shortcuts) ? emoji.shortcuts : []
    const name =
      readString(emoji.emojiId) ??
      readString(shortcuts[0]) ??
      'emoji'

    if (url) {
      parts.push({ type: 'emote', name, url })
    } else {
      parts.push({ type: 'text', text: name })
    }
    text += name
  }

  if (parts.length === 0) {
    const simple = readString(record.simpleText)
    if (simple) {
      return { parts: [{ type: 'text', text: simple }], text: simple }
    }
    return null
  }

  return { parts: mergeTextParts(parts), text }
}

function readTimestamp(value: unknown): number {
  const text = typeof value === 'string' ? value : null
  const microseconds = text ? Number(text) : Number.NaN
  if (!Number.isFinite(microseconds) || microseconds <= 0) {
    return Date.now()
  }
  return Math.round(microseconds / 1000)
}

function mapRenderer(
  renderer: Record<string, unknown>,
  channel: string,
  extraBadge?: AuthorBadge
): ChatMessage | null {
  const content = buildParts(renderer.message)
  if (!content) {
    return null
  }

  const name = readText(renderer.authorName) ?? 'utente'
  const authorId =
    readString(renderer.authorExternalChannelId) ??
    `${name}-${(fallbackCounter += 1)}`
  const timestamp = readTimestamp(renderer.timestampUsec)
  const rawId = readString(renderer.id) ?? `${authorId}-${timestamp}-${(fallbackCounter += 1)}`
  const badges = mapBadges(renderer.authorBadges)
  if (extraBadge && badges.length < MAX_BADGES) {
    badges.push(extraBadge)
  }
  const hasEmote = content.parts.some((part) => part.type === 'emote')

  return {
    id: `youtube-${rawId}`,
    platform: 'youtube',
    channel,
    author: {
      id: authorId,
      name,
      color: readColor(renderer.authorNameTextColor) ?? DEFAULT_AUTHOR_COLOR,
      avatarInitial: name.replace(/^@/, '').charAt(0).toUpperCase(),
      badges
    },
    text: content.text,
    ...(hasEmote ? { parts: content.parts } : {}),
    timestamp
  }
}

/**
 * Converte un'azione della chat di YouTube in un evento per l'activity feed:
 * Super Chat e Super Sticker, nuovi membri e abbonamenti regalati.
 * Restituisce null per le azioni che non producono eventi.
 */
export function mapYouTubeActivity(action: unknown): ActivityEvent | null {
  const record = asRecord(action)
  const item = asRecord(asRecord(record?.addChatItemAction)?.item)
  if (!item) {
    return null
  }

  const paid = asRecord(item.liveChatPaidMessageRenderer)
  if (paid) {
    const author = authorName(paid)
    const amount = readText(paid.purchaseAmountText)
    return buildActivity(
      paid,
      'superchat',
      author,
      amount
        ? `${author} ha inviato ${amount} con una Super Chat`
        : `${author} ha inviato una Super Chat`
    )
  }

  const sticker = asRecord(item.liveChatPaidStickerRenderer)
  if (sticker) {
    const author = authorName(sticker)
    const amount = readText(sticker.purchaseAmountText)
    return buildActivity(
      sticker,
      'superchat',
      author,
      amount
        ? `${author} ha inviato uno Super Sticker da ${amount}`
        : `${author} ha inviato uno Super Sticker`
    )
  }

  const membership = asRecord(item.liveChatMembershipItemRenderer)
  if (membership) {
    const author = authorName(membership)
    const months = readMonths(readText(membership.headerSubtext))
    const renewed = months !== undefined && months > 1
    return buildActivity(
      membership,
      'member',
      author,
      renewed ? `${author} è membro da ${months} mesi` : `${author} è diventato membro`,
      renewed ? { months } : {}
    )
  }

  const gift = asRecord(item.liveChatSponsorshipsGiftPurchaseAnnouncementRenderer)
  if (gift) {
    const header = asRecord(asRecord(gift.header)?.liveChatSponsorshipsHeaderRenderer)
    const author = header ? authorName(header) : authorName(gift)
    const count = readGiftCount(readText(header?.primaryText))
    return buildActivity(
      gift,
      'membergift',
      author,
      count > 1
        ? `${author} ha regalato ${count} abbonamenti alla community`
        : `${author} ha regalato un abbonamento`,
      count > 1 ? { amount: count } : {}
    )
  }

  return null
}

function authorName(renderer: Record<string, unknown>): string {
  const name = readText(renderer.authorName)?.trim()
  return name && name.length > 0 ? name : 'Qualcuno'
}

function readMonths(text: string | null): number | undefined {
  if (!text) {
    return undefined
  }
  const match = /(\d+)/.exec(text)
  if (!match) {
    return undefined
  }
  const months = Number(match[1])
  return Number.isFinite(months) && months > 0 ? months : undefined
}

function readGiftCount(text: string | null): number {
  if (!text) {
    return 1
  }
  const match = /(\d+)\s*(?:membership|abbonament)/i.exec(text)
  if (!match) {
    return 1
  }
  const count = Number(match[1])
  return Number.isFinite(count) && count > 0 ? count : 1
}

function buildActivity(
  renderer: Record<string, unknown>,
  kind: ActivityEvent['kind'],
  author: string,
  text: string,
  extra: Partial<Pick<ActivityEvent, 'amount' | 'months'>> = {}
): ActivityEvent {
  const timestamp = readTimestamp(renderer.timestampUsec)
  const rawId =
    readString(renderer.id) ?? `${author}-${timestamp}-${(fallbackCounter += 1)}`
  return {
    id: `youtube-activity-${kind}-${rawId}`,
    platform: 'youtube',
    kind,
    author,
    text,
    timestamp,
    ...extra
  }
}

/**
 * Converte un'azione della chat di YouTube in un evento per l'overlay.
 * Restituisce null per le azioni che non interessano (per esempio i messaggi
 * di sistema).
 */
export function mapYouTubeAction(action: unknown, channel: string): YouTubeChatEvent | null {
  const record = asRecord(action)
  if (!record) {
    return null
  }

  const addItem = asRecord(record.addChatItemAction)
  const item = asRecord(addItem?.item)
  if (item) {
    const text = asRecord(item.liveChatTextMessageRenderer)
    if (text) {
      const message = mapRenderer(text, channel)
      return message ? { type: 'message', message } : null
    }

    const paid = asRecord(item.liveChatPaidMessageRenderer)
    if (paid) {
      const message = mapRenderer(paid, channel, { type: 'subscriber', label: 'SUPER CHAT' })
      return message ? { type: 'message', message } : null
    }

    const membership = asRecord(item.liveChatMembershipItemRenderer)
    if (membership) {
      const message = mapRenderer(membership, channel, { type: 'subscriber', label: 'MEMBRO' })
      return message ? { type: 'message', message } : null
    }

    return null
  }

  const removed =
    asRecord(record.markChatItemAsDeletedAction) ??
    asRecord(record.removeChatItemAction)
  if (removed) {
    const target = readString(removed.targetItemId)
    return target ? { type: 'remove', id: `youtube-${target}` } : null
  }

  const removedByAuthor =
    asRecord(record.markChatItemsByAuthorAsDeletedAction) ??
    asRecord(record.removeChatItemByAuthorAction)
  if (removedByAuthor) {
    const authorId = readString(removedByAuthor.externalChannelId)
    return authorId ? { type: 'remove-author', authorId } : null
  }

  return null
}
