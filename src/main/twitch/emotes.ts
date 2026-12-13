/**
 * Emote di terze parti per la chat Twitch: 7TV, BetterTTV e FrankerFaceZ.
 *
 * Le richieste avvengono solo nel processo principale, non servono account o
 * token e i risultati restano in memoria per 30 minuti. Se un servizio non
 * risponde, gli altri continuano a funzionare.
 */

import { APP_VERSION } from '../../shared/constants'

const REQUEST_TIMEOUT_MS = 8000
const CACHE_TTL_MS = 30 * 60 * 1000

export type EmoteLookup = ReadonlyMap<string, string>

interface CacheEntry {
  emotes: Map<string, string>
  expires: number
}

let globalCache: CacheEntry | null = null
const channelCache = new Map<string, CacheEntry>()

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : null
}

function readString(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null
}

function toHttpsUrl(value: string): string | null {
  if (value.startsWith('//')) {
    return `https:${value}`
  }
  if (value.startsWith('http://')) {
    return `https://${value.slice('http://'.length)}`
  }
  return value.startsWith('https://') ? value : null
}

async function fetchJson(url: string): Promise<unknown | null> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  try {
    const response = await fetch(url, {
      headers: { 'User-Agent': `ChatDock/${APP_VERSION}` },
      signal: controller.signal
    })
    if (!response.ok) {
      return null
    }
    return (await response.json()) as unknown
  } catch {
    return null
  } finally {
    clearTimeout(timeout)
  }
}

function addEmote(target: Map<string, string>, name: unknown, url: unknown): void {
  const emoteName = readString(name)
  const emoteUrl = typeof url === 'string' ? toHttpsUrl(url) : null
  if (emoteName && emoteUrl && !target.has(emoteName)) {
    target.set(emoteName, emoteUrl)
  }
}

/* ------------------------------------------------------------------ */
/* 7TV                                                                 */
/* ------------------------------------------------------------------ */

function readSevenTvEmotes(payload: unknown): Array<{ name: string; url: string }> {
  const result: Array<{ name: string; url: string }> = []
  const record = asRecord(payload)
  const set = asRecord(record?.emote_set) ?? record
  const emotes = Array.isArray(set?.emotes) ? set.emotes : []
  for (const raw of emotes) {
    const emote = asRecord(raw)
    const name = readString(emote?.name)
    const data = asRecord(emote?.data)
    const host = asRecord(data?.host)
    const base = readString(host?.url)
    if (!name || !base) {
      continue
    }
    const files = Array.isArray(host?.files) ? host.files.map(asRecord) : []
    const file =
      files.find((entry) => entry?.name === '2x.webp') ??
      files.find((entry) => readString(entry?.format)?.toUpperCase() === 'WEBP') ??
      files[0]
    const fileName = readString(file?.name)
    if (fileName) {
      const url = toHttpsUrl(`${base.replace(/\/+$/, '')}/${fileName}`)
      if (url) {
        result.push({ name, url })
      }
    }
  }
  return result
}

async function fetchSevenTvGlobal(): Promise<Array<{ name: string; url: string }>> {
  return readSevenTvEmotes(await fetchJson('https://7tv.io/v3/emote-sets/global'))
}

async function fetchSevenTvChannel(channelId: string): Promise<Array<{ name: string; url: string }>> {
  return readSevenTvEmotes(
    await fetchJson(`https://7tv.io/v3/users/twitch/${encodeURIComponent(channelId)}`)
  )
}

/* ------------------------------------------------------------------ */
/* BetterTTV                                                           */
/* ------------------------------------------------------------------ */

function readBetterTvEmote(raw: unknown): { name: string; url: string } | null {
  const emote = asRecord(raw)
  const id = readString(emote?.id)
  const code = readString(emote?.code)
  const imageType = readString(emote?.imageType) ?? 'png'
  if (!id || !code || !/^[a-z0-9]+$/i.test(imageType)) {
    return null
  }
  return {
    name: code,
    url: `https://cdn.betterttv.net/emote/${id}/2x.${imageType.toLowerCase()}`
  }
}

async function fetchBetterTvGlobal(): Promise<Array<{ name: string; url: string }>> {
  const payload = await fetchJson('https://api.betterttv.net/3/cached/emotes/global')
  if (!Array.isArray(payload)) {
    return []
  }
  return payload
    .map(readBetterTvEmote)
    .filter((emote): emote is { name: string; url: string } => emote !== null)
}

async function fetchBetterTvChannel(channelId: string): Promise<Array<{ name: string; url: string }>> {
  const payload = asRecord(
    await fetchJson(`https://api.betterttv.net/3/cached/users/twitch/${encodeURIComponent(channelId)}`)
  )
  if (!payload) {
    return []
  }
  const lists = [payload.channelEmotes, payload.sharedEmotes]
  const result: Array<{ name: string; url: string }> = []
  for (const list of lists) {
    if (!Array.isArray(list)) {
      continue
    }
    for (const raw of list) {
      const emote = readBetterTvEmote(raw)
      if (emote) {
        result.push(emote)
      }
    }
  }
  return result
}

/* ------------------------------------------------------------------ */
/* FrankerFaceZ                                                        */
/* ------------------------------------------------------------------ */

function readFrankerFacezSets(payload: unknown): Array<{ name: string; url: string }> {
  const record = asRecord(payload)
  const sets = asRecord(record?.sets)
  if (!sets) {
    return []
  }
  const result: Array<{ name: string; url: string }> = []
  for (const rawSet of Object.values(sets)) {
    const set = asRecord(rawSet)
    const emoticons = Array.isArray(set?.emoticons) ? set.emoticons : []
    for (const raw of emoticons) {
      const emote = asRecord(raw)
      const name = readString(emote?.name)
      const urls = asRecord(emote?.urls)
      const url =
        readString(urls?.['2']) ?? readString(urls?.['1']) ?? readString(urls?.['4']) ?? null
      if (name && url) {
        result.push({ name, url })
      }
    }
  }
  return result
}

async function fetchFrankerFacezGlobal(): Promise<Array<{ name: string; url: string }>> {
  return readFrankerFacezSets(await fetchJson('https://api.frankerfacez.com/v1/set/global'))
}

async function fetchFrankerFacezChannel(
  channelId: string
): Promise<Array<{ name: string; url: string }>> {
  return readFrankerFacezSets(
    await fetchJson(`https://api.frankerfacez.com/v1/room/id/${encodeURIComponent(channelId)}`)
  )
}

/* ------------------------------------------------------------------ */
/* Composizione                                                        */
/* ------------------------------------------------------------------ */

async function loadGlobalEmotes(): Promise<Map<string, string>> {
  const now = Date.now()
  if (globalCache && globalCache.expires > now) {
    return new Map(globalCache.emotes)
  }

  const [betterTv, frankerFacez, sevenTv] = await Promise.allSettled([
    fetchBetterTvGlobal(),
    fetchFrankerFacezGlobal(),
    fetchSevenTvGlobal()
  ])

  const emotes = new Map<string, string>()
  for (const result of [betterTv, frankerFacez, sevenTv]) {
    if (result.status === 'fulfilled') {
      for (const emote of result.value) {
        addEmote(emotes, emote.name, emote.url)
      }
    }
  }

  globalCache = { emotes: new Map(emotes), expires: now + CACHE_TTL_MS }
  return emotes
}

async function loadChannelEmotes(channelId: string): Promise<Map<string, string>> {
  const now = Date.now()
  const cached = channelCache.get(channelId)
  if (cached && cached.expires > now) {
    return new Map(cached.emotes)
  }

  const [betterTv, frankerFacez, sevenTv] = await Promise.allSettled([
    fetchBetterTvChannel(channelId),
    fetchFrankerFacezChannel(channelId),
    fetchSevenTvChannel(channelId)
  ])

  const emotes = new Map<string, string>()
  for (const result of [betterTv, frankerFacez, sevenTv]) {
    if (result.status === 'fulfilled') {
      for (const emote of result.value) {
        addEmote(emotes, emote.name, emote.url)
      }
    }
  }

  channelCache.set(channelId, { emotes: new Map(emotes), expires: now + CACHE_TTL_MS })
  return emotes
}

/**
 * Restituisce le emote di terze parti del canale, comprese quelle globali.
 * In caso di errore restituisce una mappa vuota: la chat continua a funzionare.
 */
export async function fetchTwitchEmotes(channelId: string): Promise<Map<string, string>> {
  try {
    const [global, channel] = await Promise.all([
      loadGlobalEmotes(),
      loadChannelEmotes(channelId)
    ])
    // Le emote del canale hanno la precedenza su quelle globali.
    return new Map([...global, ...channel])
  } catch {
    return new Map()
  }
}
