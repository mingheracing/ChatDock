import { asRecord, extractJsonAfter, findFirstKey, readString } from './parse'

const REQUEST_TIMEOUT_MS = 12000

/**
 * Intestazioni di un normale browser. YouTube restituisce la pagina completa
 * solo se la richiesta sembra provenire dal sito web; i cookie accettano il
 * consenso e evitano la schermata iniziale.
 */
const BASE_HEADERS: Record<string, string> = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Accept-Language': 'en-US,en;q=0.9',
  Cookie: 'CONSENT=YES+cb; SOCS=CAI'
}

export interface YouTubeChannelInfo {
  exists: boolean
  live: boolean
  videoId: string | null
  title: string | null
  channelName: string | null
  apiKey: string | null
  clientVersion: string | null
  chatContinuation: string | null
  pageUrl: string
}

export function youtubeLiveUrl(channel: string): string {
  return `https://www.youtube.com/${channel}/live?hl=en`
}

function readContinuation(renderer: unknown): string | null {
  const record = asRecord(renderer)
  const list = Array.isArray(record?.continuations) ? record.continuations : []

  for (const entry of list) {
    const item = asRecord(entry)
    const data =
      asRecord(item?.reloadContinuationData) ??
      asRecord(item?.invalidationContinuationData) ??
      asRecord(item?.timedContinuationData)
    const token = readString(data?.continuation)
    if (token) {
      return token
    }
  }

  return null
}

function findChatContinuation(initial: unknown): string | null {
  const contents = asRecord(asRecord(initial)?.contents)
  const twoColumn = asRecord(contents?.twoColumnWatchNextResults)
  const conversationBar = asRecord(twoColumn?.conversationBar)
  const direct = readContinuation(conversationBar?.liveChatRenderer)
  if (direct) {
    return direct
  }

  return readContinuation(findFirstKey(initial, 'liveChatRenderer'))
}

/**
 * Apre la pagina `/live` del canale e ricava:
 * - se il canale esiste;
 * - se è in diretta;
 * - il video della diretta;
 * - il token per leggere la chat.
 *
 * Restituisce null se la pagina non è raggiungibile o non è interpretabile.
 */
export async function fetchYouTubeChannelInfo(
  channel: string
): Promise<YouTubeChannelInfo | null> {
  const pageUrl = youtubeLiveUrl(channel)
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

  try {
    const response = await fetch(pageUrl, {
      headers: BASE_HEADERS,
      redirect: 'follow',
      signal: controller.signal
    })

    if (response.status === 404) {
      return {
        exists: false,
        live: false,
        videoId: null,
        title: null,
        channelName: null,
        apiKey: null,
        clientVersion: null,
        chatContinuation: null,
        pageUrl
      }
    }

    if (!response.ok) {
      return null
    }

    const html = await response.text()
    const player = asRecord(
      extractJsonAfter(html, ['var ytInitialPlayerResponse = ', '"ytInitialPlayerResponse":'])
    )
    const initial = extractJsonAfter(html, [
      'var ytInitialData = ',
      'window["ytInitialData"] = ',
      '"ytInitialData":'
    ])

    if (!player && !initial) {
      return null
    }

    const videoDetails = asRecord(player?.videoDetails)
    const microformat = asRecord(asRecord(player?.microformat)?.playerMicroformatRenderer)
    const liveDetails = asRecord(microformat?.liveBroadcastDetails)
    const isLive =
      videoDetails?.isLive === true || liveDetails?.isLiveNow === true

    const apiKey = readString(
      html.match(/"INNERTUBE_API_KEY":"([^"]+)"/)?.[1] ?? null
    )
    const clientVersion = readString(
      html.match(/"INNERTUBE_CLIENT_VERSION":"([^"]+)"/)?.[1] ?? null
    )

    const metadata = asRecord(asRecord(initial)?.metadata)
    const channelMetadata = asRecord(metadata?.channelMetadataRenderer)

    return {
      exists: true,
      live: isLive,
      videoId: readString(videoDetails?.videoId),
      title: readString(videoDetails?.title),
      channelName:
        readString(videoDetails?.author) ?? readString(channelMetadata?.title),
      apiKey,
      clientVersion,
      chatContinuation: isLive ? findChatContinuation(initial) : null,
      pageUrl: response.url || pageUrl
    }
  } catch {
    return null
  } finally {
    clearTimeout(timeout)
  }
}
