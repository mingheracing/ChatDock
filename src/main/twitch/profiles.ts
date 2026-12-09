import { GQL_CLIENT_ID, GQL_URL } from './live'

const PROFILE_QUERY =
  'query($id:ID!){user(id:$id){id login displayName profileImageURL(width:70)}}'
const REQUEST_TIMEOUT_MS = 6000
const CACHE_TTL_MS = 30 * 60 * 1000
const NEGATIVE_CACHE_TTL_MS = 60 * 1000

export interface TwitchChannelProfile {
  id: string
  login: string | null
  displayName: string | null
  avatarUrl: string | null
}

interface CacheEntry {
  profile: TwitchChannelProfile | null
  at: number
}

interface GqlResponse {
  data?: {
    user?: {
      id?: unknown
      login?: unknown
      displayName?: unknown
      profileImageURL?: unknown
    } | null
  } | null
}

const cache = new Map<string, CacheEntry>()
const inFlight = new Map<string, Promise<TwitchChannelProfile | null>>()

function readCache(id: string): TwitchChannelProfile | null | undefined {
  const entry = cache.get(id)
  if (!entry) {
    return undefined
  }
  const ttl = entry.profile ? CACHE_TTL_MS : NEGATIVE_CACHE_TTL_MS
  if (Date.now() - entry.at > ttl) {
    cache.delete(id)
    return undefined
  }
  return entry.profile
}

/** Restituisce il profilo già in memoria, senza fare richieste di rete. */
export function getCachedTwitchProfile(id: string): TwitchChannelProfile | null | undefined {
  return readCache(id)
}

/**
 * Chiede alla pagina pubblica di Twitch il nome e la foto di un canale a
 * partire dal suo identificatore numerico (quello del tag `source-room-id`).
 * Non usa account, token o permessi speciali.
 */
export async function fetchTwitchChannelProfile(
  id: string
): Promise<TwitchChannelProfile | null> {
  const cached = readCache(id)
  if (cached !== undefined) {
    return cached
  }

  const pending = inFlight.get(id)
  if (pending) {
    return pending
  }

  const request = requestProfile(id)
    .then((profile) => {
      cache.set(id, { profile, at: Date.now() })
      return profile
    })
    .catch(() => {
      cache.set(id, { profile: null, at: Date.now() })
      return null
    })
    .finally(() => {
      inFlight.delete(id)
    })

  inFlight.set(id, request)
  return request
}

async function requestProfile(id: string): Promise<TwitchChannelProfile | null> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

  try {
    const response = await fetch(GQL_URL, {
      method: 'POST',
      headers: {
        'Client-Id': GQL_CLIENT_ID,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        query: PROFILE_QUERY,
        variables: { id }
      }),
      signal: controller.signal
    })

    if (!response.ok) {
      return null
    }

    const payload = (await response.json()) as GqlResponse
    const user = payload?.data?.user
    if (!user || typeof user.id !== 'string') {
      return null
    }

    return {
      id: user.id,
      login: typeof user.login === 'string' ? user.login : null,
      displayName: typeof user.displayName === 'string' ? user.displayName : null,
      avatarUrl:
        typeof user.profileImageURL === 'string' && user.profileImageURL.length > 0
          ? user.profileImageURL
          : null
    }
  } finally {
    clearTimeout(timeout)
  }
}
