/**
 * Client ID pubblico usato dal sito web di Twitch. Serve solo a interrogare
 * l'endpoint pubblico di Twitch per sapere se un canale è in diretta: non è
 * un segreto e non appartiene all'utente.
 */
export const GQL_URL = 'https://gql.twitch.tv/gql'
export const GQL_CLIENT_ID = 'kimne78kx3ncx6brgo4mv6wki5h1ko'
const REQUEST_TIMEOUT_MS = 8000

const CHANNEL_QUERY =
  'query($login:String!){user(login:$login){id login displayName stream{id}}}'

export interface TwitchChannelInfo {
  exists: boolean
  live: boolean
  displayName: string | null
  /** Identificatore numerico del canale, usato per le emote di terze parti. */
  id: string | null
}

interface GqlResponse {
  data?: {
    user?: {
      id?: unknown
      login?: unknown
      displayName?: unknown
      stream?: { id?: unknown } | null
    } | null
  } | null
}

/**
 * Chiede a Twitch se il canale esiste ed è in diretta.
 * Restituisce null se la richiesta non è riuscita (rete o risposta anomala).
 */
export async function fetchTwitchChannelInfo(
  channel: string
): Promise<TwitchChannelInfo | null> {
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
        query: CHANNEL_QUERY,
        variables: { login: channel }
      }),
      signal: controller.signal
    })

    if (!response.ok) {
      return null
    }

    const payload = (await response.json()) as GqlResponse
    const user = payload?.data?.user
    if (!user || typeof user.id !== 'string') {
      return { exists: false, live: false, displayName: null, id: null }
    }

    return {
      exists: true,
      live: typeof user.stream?.id === 'string' && user.stream.id.length > 0,
      displayName: typeof user.displayName === 'string' ? user.displayName : null,
      id: user.id
    }
  } catch {
    return null
  } finally {
    clearTimeout(timeout)
  }
}
