import type { ActivityEvent } from '../../shared/types'

interface TikTokUser {
  id?: unknown
  displayId?: unknown
  nickname?: unknown
}

interface TikTokCommon {
  msgId?: unknown
  createTime?: unknown
}

interface TikTokGift {
  name?: unknown
  diamondCount?: unknown
  type?: unknown
}

interface TikTokGiftMessage {
  common?: TikTokCommon
  user?: TikTokUser
  giftId?: unknown
  repeatCount?: unknown
  repeatEnd?: unknown
  gift?: TikTokGift
  extendedGiftInfo?: { name?: unknown }
}

interface TikTokSubNotifyMessage {
  common?: TikTokCommon
  user?: TikTokUser
  subMonth?: unknown
}

let fallbackCounter = 0

function readString(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null
}

function readNumber(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value
  }
  if (typeof value === 'string' && value.length > 0) {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : undefined
  }
  return undefined
}

/** TikTok invia i secondi; l'overlay lavora in millisecondi. */
function readTimestamp(value: unknown): number {
  const numeric = readNumber(value)
  if (numeric === undefined || numeric <= 0) {
    return Date.now()
  }
  if (numeric < 100000000000) {
    return Math.round(numeric * 1000)
  }
  if (numeric >= 100000000000000) {
    return Math.round(numeric / 1000)
  }
  return Math.round(numeric)
}

function authorName(user: TikTokUser | undefined): string {
  return readString(user?.nickname) ?? readString(user?.displayId) ?? 'Qualcuno'
}

function eventId(prefix: string, common: TikTokCommon | undefined, author: string): string {
  const id =
    readString(common?.msgId) ??
    `${author}-${Date.now()}-${(fallbackCounter += 1)}`
  return `tiktok-activity-${prefix}-${id}`
}

/**
 * Converte un regalo TikTok in un evento dell'activity feed. I regali a
 * "striscia" arrivano più volte mentre l'utente li invia: si mostra solo
 * l'ultimo, quando il conteggio è completo.
 */
export function mapTikTokGift(value: unknown): ActivityEvent | null {
  const data = value as TikTokGiftMessage | null
  if (!data || typeof data !== 'object') {
    return null
  }

  const repeatEnd = readNumber(data.repeatEnd) ?? 0
  const giftType = readNumber(data.gift?.type)
  if (repeatEnd <= 0 && giftType === 1) {
    return null
  }

  const author = authorName(data.user)
  const count = Math.max(1, Math.round(readNumber(data.repeatCount) ?? 1))
  const name = readString(data.gift?.name) ?? readString(data.extendedGiftInfo?.name)
  const text =
    count > 1
      ? `${author} ha inviato ${count} ${name ?? 'regali'}`
      : `${author} ha inviato ${name ?? 'un regalo'}`

  return {
    id: eventId('gift', data.common, author),
    platform: 'tiktok',
    kind: 'gift',
    author,
    text,
    amount: count,
    timestamp: readTimestamp(data.common?.createTime)
  }
}

/**
 * Converte un abbonamento TikTok (Super Fan) in un evento del feed.
 */
export function mapTikTokSubscribe(value: unknown): ActivityEvent | null {
  const data = value as TikTokSubNotifyMessage | null
  if (!data || typeof data !== 'object') {
    return null
  }

  const author = authorName(data.user)
  const months = readNumber(data.subMonth)
  const showMonths = months !== undefined && months > 1

  return {
    id: eventId('sub', data.common, author),
    platform: 'tiktok',
    kind: 'subTiktok',
    author,
    text: `${author} si è abbonato${showMonths ? ` (${months} mesi)` : ''}`,
    ...(showMonths ? { months } : {}),
    timestamp: readTimestamp(data.common?.createTime)
  }
}
