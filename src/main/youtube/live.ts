import { extractYouTubeVideoId } from '../../shared/youtube-channel'
import { fetchYouTubePage, INITIAL_DATA_MARKERS } from './http'
import type { YouTubePage } from './http'
import { asRecord, extractJsonAfter, findFirstKey, readString } from './parse'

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

interface ParsedPage {
  player: Record<string, unknown> | null
  initial: unknown
  videoId: string | null
  isLive: boolean
  title: string | null
  channelName: string | null
  apiKey: string | null
  clientVersion: string | null
  mentionsLive: boolean
}

/**
 * Indirizzo della pagina da aprire per una fonte YouTube.
 * Un canale usa `/live`; una diretta incollata dall'utente usa `watch?v=`.
 */
export function youtubeSourceUrl(source: string): string {
  const videoId = extractYouTubeVideoId(source)
  if (videoId) {
    return `https://www.youtube.com/watch?v=${videoId}&hl=en`
  }
  return `https://www.youtube.com/${source}/live?hl=en`
}

async function fetchPage(url: string): Promise<YouTubePage | null> {
  return fetchYouTubePage(url)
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

  const liveChat = asRecord(findFirstKey(initial, 'liveChatRenderer'))
  const fromLiveChat = readContinuation(liveChat)
  if (fromLiveChat) {
    return fromLiveChat
  }

  return readContinuation(findFirstKey(initial, 'conversationBar'))
}

function parsePage(html: string): ParsedPage | null {
  const player = asRecord(
    extractJsonAfter(html, ['var ytInitialPlayerResponse = ', '"ytInitialPlayerResponse":'])
  )
  const initial = extractJsonAfter(html, INITIAL_DATA_MARKERS)

  if (!player && !initial) {
    return null
  }

  const videoDetails = asRecord(player?.videoDetails)
  const microformat = asRecord(asRecord(player?.microformat)?.playerMicroformatRenderer)
  const liveDetails = asRecord(microformat?.liveBroadcastDetails)
  const currentVideo = asRecord(
    asRecord(asRecord(initial)?.currentVideoEndpoint)?.watchEndpoint
  )
  const metadata = asRecord(asRecord(initial)?.metadata)
  const channelMetadata = asRecord(metadata?.channelMetadataRenderer)

  const videoId =
    readString(videoDetails?.videoId) ??
    readString(currentVideo?.videoId) ??
    readString(html.match(/"videoId":"([A-Za-z0-9_-]{11})"/)?.[1] ?? null)

  return {
    player,
    initial,
    videoId,
    isLive: videoDetails?.isLive === true || liveDetails?.isLiveNow === true,
    title: readString(videoDetails?.title),
    channelName: readString(videoDetails?.author) ?? readString(channelMetadata?.title),
    apiKey: readString(html.match(/"INNERTUBE_API_KEY":"([^"]+)"/)?.[1] ?? null),
    clientVersion: readString(
      html.match(/"INNERTUBE_CLIENT_VERSION":"([^"]+)"/)?.[1] ?? null
    ),
    mentionsLive: html.includes('"isLive":true') || html.includes('"isLiveNow":true')
  }
}

interface ResolvedChat {
  continuation: string | null
  apiKey: string | null
  clientVersion: string | null
  pageUrl: string
  title: string | null
  channelName: string | null
  videoId: string | null
  live: boolean
}

/**
 * Prova a ottenere il token della chat dalla pagina principale, poi dalla
 * pagina `watch` del video e infine dalla chat popout. Quest'ultimo passaggio
 * rende il collegamento più stabile quando YouTube non inserisce la chat
 * nella pagina del canale.
 */
async function resolveChat(
  primary: YouTubePage,
  parsed: ParsedPage
): Promise<ResolvedChat> {
  let continuation = parsed.isLive ? findChatContinuation(parsed.initial) : null
  let apiKey = parsed.apiKey
  let clientVersion = parsed.clientVersion
  let pageUrl = primary.url
  let title = parsed.title
  let channelName = parsed.channelName
  let videoId = parsed.videoId
  let live = parsed.isLive

  const watchUrl = videoId
    ? `https://www.youtube.com/watch?v=${videoId}&hl=en`
    : null

  // Se la pagina del canale non contiene la chat, apri la pagina del video.
  if (live && !continuation && watchUrl && primary.url !== watchUrl) {
    const watch = await fetchPage(watchUrl)
    if (watch?.ok) {
      const watchParsed = parsePage(watch.html)
      if (watchParsed) {
        videoId = watchParsed.videoId ?? videoId
        live = watchParsed.isLive
        continuation = live ? findChatContinuation(watchParsed.initial) : null
        apiKey = watchParsed.apiKey ?? apiKey
        clientVersion = watchParsed.clientVersion ?? clientVersion
        title = watchParsed.title ?? title
        channelName = watchParsed.channelName ?? channelName
        pageUrl = watch.url
      }
    }
  }

  // Se la diretta non è confermata, prova comunque la pagina del video quando
  // il canale sembrava in diretta: /live a volte restituisce una pagina
  // diversa da quella di visione.
  if (!live && videoId && parsed.mentionsLive && watchUrl && primary.url !== watchUrl) {
    const watch = await fetchPage(watchUrl)
    if (watch?.ok) {
      const watchParsed = parsePage(watch.html)
      if (watchParsed?.isLive) {
        live = true
        videoId = watchParsed.videoId ?? videoId
        continuation = findChatContinuation(watchParsed.initial)
        apiKey = watchParsed.apiKey ?? apiKey
        clientVersion = watchParsed.clientVersion ?? clientVersion
        title = watchParsed.title ?? title
        channelName = watchParsed.channelName ?? channelName
        pageUrl = watch.url
      }
    }
  }

  // Ultimo tentativo: la chat popout è più leggera e contiene sempre il token.
  if (live && !continuation && videoId) {
    const chat = await fetchPage(
      `https://www.youtube.com/live_chat?is_popout=1&v=${videoId}`
    )
    if (chat?.ok) {
      const chatParsed = parsePage(chat.html)
      if (chatParsed) {
        continuation = findChatContinuation(chatParsed.initial)
        apiKey = chatParsed.apiKey ?? apiKey
        clientVersion = chatParsed.clientVersion ?? clientVersion
        if (continuation) {
          pageUrl = chat.url
        }
      }
    }
  }

  return {
    continuation,
    apiKey,
    clientVersion,
    pageUrl,
    title,
    channelName,
    videoId,
    live
  }
}

/**
 * Apre la pagina di un canale o di una diretta YouTube e ricava:
 * - se la fonte esiste;
 * - se è in diretta;
 * - il video della diretta;
 * - il token per leggere la chat.
 *
 * Restituisce null se la pagina non è raggiungibile o non è interpretabile.
 */
export async function fetchYouTubeSourceInfo(
  source: string
): Promise<YouTubeChannelInfo | null> {
  const pageUrl = youtubeSourceUrl(source)
  const primary = await fetchPage(pageUrl)

  if (!primary) {
    return null
  }

  if (primary.status === 404) {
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

  if (!primary.ok) {
    return null
  }

  const parsed = parsePage(primary.html)
  if (!parsed) {
    return null
  }

  const resolved = await resolveChat(primary, parsed)

  return {
    exists: true,
    live: resolved.live,
    videoId: resolved.videoId,
    title: resolved.title,
    channelName: resolved.channelName,
    apiKey: resolved.apiKey,
    clientVersion: resolved.clientVersion,
    chatContinuation: resolved.live ? resolved.continuation : null,
    pageUrl: resolved.pageUrl
  }
}
