const ID_BASE = 'https://id.twitch.tv/oauth2'
const HELIX_BASE = 'https://api.twitch.tv/helix'
const REQUEST_TIMEOUT_MS = 15000

export const TWITCH_CHAT_SCOPE = 'user:read:chat'
export const TWITCH_SCOPES = [TWITCH_CHAT_SCOPE]

export class TwitchHttpError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string | null
  ) {
    super(message)
    this.name = 'TwitchHttpError'
  }
}

function tryParseJson(text: string): unknown {
  if (!text) {
    return null
  }
  try {
    return JSON.parse(text) as unknown
  } catch {
    return null
  }
}

async function request<T>(url: string, init: RequestInit, timeoutMs = REQUEST_TIMEOUT_MS): Promise<T> {
  let response: Response
  try {
    response = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) })
  } catch (error) {
    console.error('Richiesta Twitch non riuscita.', error instanceof Error ? error.message : error)
    throw new TwitchHttpError(
      'Impossibile raggiungere Twitch. Controlla la connessione a Internet.',
      0,
      'network_error'
    )
  }

  const text = await response.text()
  const parsed = tryParseJson(text)
  const body =
    parsed !== null && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null

  if (!response.ok) {
    const message =
      typeof body?.message === 'string' && body.message.length > 0
        ? body.message
        : `Errore Twitch (${response.status}).`
    const code =
      typeof body?.error === 'string'
        ? body.error
        : typeof body?.message === 'string'
          ? body.message
          : null
    throw new TwitchHttpError(message, response.status, code)
  }

  return (parsed ?? {}) as T
}

function postForm<T>(url: string, fields: Record<string, string>): Promise<T> {
  return request<T>(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(fields).toString()
  })
}

function helixHeaders(clientId: string, accessToken: string): Record<string, string> {
  return {
    'Client-Id': clientId,
    Authorization: `Bearer ${accessToken}`
  }
}

interface HelixEnvelope<T> {
  data?: T[]
}

export interface DeviceCodeResponse {
  device_code: string
  user_code: string
  verification_uri: string
  expires_in: number
  interval: number
}

export interface TokenResponse {
  access_token: string
  refresh_token?: string
  expires_in: number
  scope?: string[]
  token_type?: string
}

export interface ValidateResponse {
  client_id: string
  login: string
  scopes: string[]
  user_id: string
  expires_in: number
}

export interface HelixUser {
  id: string
  login: string
  display_name: string
  profile_image_url?: string
}

export function requestDeviceCode(clientId: string): Promise<DeviceCodeResponse> {
  return postForm<DeviceCodeResponse>(`${ID_BASE}/device`, {
    client_id: clientId,
    scopes: TWITCH_SCOPES.join(' ')
  })
}

export function pollDeviceCode(clientId: string, deviceCode: string): Promise<TokenResponse> {
  return postForm<TokenResponse>(`${ID_BASE}/token`, {
    client_id: clientId,
    scopes: TWITCH_SCOPES.join(' '),
    device_code: deviceCode,
    grant_type: 'urn:ietf:params:oauth:grant-type:device_code'
  })
}

export function refreshAccessToken(
  clientId: string,
  refreshToken: string
): Promise<TokenResponse> {
  return postForm<TokenResponse>(`${ID_BASE}/token`, {
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
    client_id: clientId
  })
}

export async function revokeToken(clientId: string, token: string): Promise<void> {
  await postForm<unknown>(`${ID_BASE}/revoke`, {
    client_id: clientId,
    token
  })
}

export function validateToken(accessToken: string): Promise<ValidateResponse> {
  return request<ValidateResponse>(`${ID_BASE}/validate`, {
    headers: { Authorization: `OAuth ${accessToken}` }
  })
}

export async function getCurrentUser(
  clientId: string,
  accessToken: string
): Promise<HelixUser> {
  const response = await request<HelixEnvelope<HelixUser>>(`${HELIX_BASE}/users`, {
    headers: helixHeaders(clientId, accessToken)
  })
  const user = response.data?.[0]
  if (!user) {
    throw new TwitchHttpError(
      'Nessun utente Twitch trovato per questo accesso.',
      401,
      'no_user'
    )
  }
  return user
}

export async function getStreamLive(
  clientId: string,
  accessToken: string,
  userId: string
): Promise<boolean> {
  const response = await request<HelixEnvelope<{ type?: string }>>(
    `${HELIX_BASE}/streams?user_id=${encodeURIComponent(userId)}`,
    { headers: helixHeaders(clientId, accessToken) }
  )
  return response.data?.some((stream) => stream.type === 'live') ?? false
}

export async function createEventSubSubscription(
  clientId: string,
  accessToken: string,
  sessionId: string,
  type: string,
  version: string,
  condition: Record<string, string>
): Promise<string | null> {
  try {
    const response = await request<HelixEnvelope<{ id: string }>>(
      `${HELIX_BASE}/eventsub/subscriptions`,
      {
        method: 'POST',
        headers: {
          ...helixHeaders(clientId, accessToken),
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          type,
          version,
          condition,
          transport: { method: 'websocket', session_id: sessionId }
        })
      }
    )
    return response.data?.[0]?.id ?? null
  } catch (error) {
    // 409: la sottoscrizione esiste già per questa sessione.
    if (error instanceof TwitchHttpError && error.status === 409) {
      return null
    }
    throw error
  }
}

export async function deleteEventSubSubscription(
  clientId: string,
  accessToken: string,
  subscriptionId: string
): Promise<void> {
  try {
    await request<unknown>(
      `${HELIX_BASE}/eventsub/subscriptions?id=${encodeURIComponent(subscriptionId)}`,
      { method: 'DELETE', headers: helixHeaders(clientId, accessToken) }
    )
  } catch (error) {
    if (error instanceof TwitchHttpError && error.status === 404) {
      return
    }
    throw error
  }
}
