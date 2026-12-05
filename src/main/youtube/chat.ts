import { asRecord } from './parse'

const REQUEST_TIMEOUT_MS = 12000

export interface YouTubeChatRequest {
  apiKey: string
  clientVersion: string
  continuation: string
  pageUrl: string
}

export interface YouTubeChatPage {
  actions: unknown[]
  continuation: string | null
  timeoutMs: number | null
}

interface NextContinuation {
  continuation: string
  timeoutMs: number | null
}

function readNextContinuation(value: unknown): NextContinuation | null {
  if (!Array.isArray(value)) {
    return null
  }

  for (const entry of value) {
    const item = asRecord(entry)
    const data =
      asRecord(item?.invalidationContinuationData) ??
      asRecord(item?.timedContinuationData) ??
      asRecord(item?.reloadContinuationData)
    const continuation =
      typeof data?.continuation === 'string' && data.continuation.length > 0
        ? data.continuation
        : null
    if (!continuation) {
      continue
    }

    return {
      continuation,
      timeoutMs:
        typeof data?.timeoutMs === 'number' && Number.isFinite(data.timeoutMs)
          ? data.timeoutMs
          : null
    }
  }

  return null
}

/**
 * Chiede a YouTube i nuovi messaggi della chat usando il token ottenuto
 * dalla pagina della diretta. Restituisce null se la richiesta non riesce
 * o la risposta non è interpretabile.
 */
export async function fetchYouTubeChatPage(
  request: YouTubeChatRequest
): Promise<YouTubeChatPage | null> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

  try {
    const response = await fetch(
      `https://www.youtube.com/youtubei/v1/live_chat/get_live_chat?key=${encodeURIComponent(
        request.apiKey
      )}`,
      {
        method: 'POST',
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
          'Accept-Language': 'en-US,en;q=0.9',
          Cookie: 'CONSENT=YES+cb; SOCS=CAI',
          'Content-Type': 'application/json',
          Origin: 'https://www.youtube.com',
          Referer: request.pageUrl,
          'X-Youtube-Client-Name': '1',
          'X-Youtube-Client-Version': request.clientVersion
        },
        body: JSON.stringify({
          context: {
            client: {
              clientName: 'WEB',
              clientVersion: request.clientVersion,
              hl: 'en',
              gl: 'US'
            }
          },
          continuation: request.continuation
        }),
        signal: controller.signal
      }
    )

    if (!response.ok) {
      return null
    }

    const payload = (await response.json()) as unknown
    const continuationContents = asRecord(
      asRecord(asRecord(payload)?.continuationContents)?.liveChatContinuation
    )
    if (!continuationContents) {
      return null
    }

    const actions = Array.isArray(continuationContents.actions)
      ? continuationContents.actions
      : []
    const next = readNextContinuation(continuationContents.continuations)

    return {
      actions,
      continuation: next?.continuation ?? null,
      timeoutMs: next?.timeoutMs ?? null
    }
  } catch {
    return null
  } finally {
    clearTimeout(timeout)
  }
}
