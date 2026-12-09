/** Numero massimo di dirette YouTube collegate contemporaneamente. */
export const MAX_YOUTUBE_SOURCES = 4

/**
 * Estrae l'identificatore di un video o di una diretta da un indirizzo
 * YouTube. Restituisce null se il testo non contiene un video.
 */
export function extractYouTubeVideoId(value: string): string | null {
  const text = value.trim()
  if (text === '') {
    return null
  }

  const short = text.match(/youtu\.be\/([A-Za-z0-9_-]{11})(?:[?&#/]|$)/i)
  if (short) {
    return short[1] ?? null
  }

  const path = text.match(
    /(?:youtube(?:-nocookie)?\.com|m\.youtube\.com)\/(?:live|watch|embed|shorts)\/([A-Za-z0-9_-]{11})(?:[?&#/]|$)/i
  )
  if (path) {
    return path[1] ?? null
  }

  const query = text.match(/[?&]v=([A-Za-z0-9_-]{11})(?:[&#]|$)/i)
  if (query) {
    return query[1] ?? null
  }

  return null
}

/**
 * Normalizza il nome di un canale YouTube scritto dall'utente.
 *
 * Accetta:
 * - un handle, con o senza chiocciola: `@iltuocanale`, `iltuocanale`;
 * - un indirizzo completo: `https://www.youtube.com/@iltuocanale`,
 *   `https://youtube.com/@iltuocanale/live`;
 * - un identificatore di canale: `UC...`;
 * - un indirizzo `/c/nome` oppure `/user/nome`.
 *
 * Restituisce un percorso pronto per essere aggiunto a
 * `https://www.youtube.com/` (per esempio `@iltuocanale` oppure
 * `channel/UC...`). Restituisce una stringa vuota se il testo non è valido.
 */
export function normalizeYouTubeChannel(value: unknown): string {
  if (typeof value !== 'string') {
    return ''
  }

  let text = value.trim()
  if (text === '') {
    return ''
  }

  const lower = text.toLowerCase()
  if (
    lower.includes('youtu.be/') ||
    lower.includes('youtube.com/watch') ||
    lower.includes('youtube.com/shorts') ||
    lower.includes('youtube.com/embed') ||
    lower.includes('youtube.com/live/') ||
    /^watch\?/i.test(text)
  ) {
    return ''
  }

  text = text.replace(/^https?:\/\//i, '')
  text = text.replace(/^www\./i, '')
  text = text.replace(/^m\./i, '')
  text = text.replace(/^youtube\.com\//i, '')
  text = text.replace(/^youtu\.be\//i, '')
  text = text.split(/[?#]/)[0] ?? ''
  text = text.replace(/\/+$/, '')
  text = text.replace(/\/(live|videos|shorts|streams|featured|about|community)$/i, '')
  text = text.trim()

  if (text === '') {
    return ''
  }

  // Un collegamento a un video non è un canale.
  if (/^(watch|embed|shorts)\//i.test(text)) {
    return ''
  }

  if (text.startsWith('@')) {
    const handle = text.slice(1)
    return /^[A-Za-z0-9._-]{3,30}$/.test(handle) ? `@${handle}` : ''
  }

  if (/^channel\//i.test(text)) {
    const id = text.slice('channel/'.length)
    return /^UC[A-Za-z0-9_-]{22}$/.test(id) ? `channel/${id}` : ''
  }

  if (/^UC/i.test(text)) {
    return /^UC[A-Za-z0-9_-]{22}$/.test(text) ? `channel/${text}` : ''
  }

  if (/^(c|user)\//i.test(text)) {
    const slash = text.indexOf('/')
    const kind = text.slice(0, slash).toLowerCase()
    const name = text.slice(slash + 1)
    return /^[A-Za-z0-9._-]{1,100}$/.test(name) ? `${kind}/${name}` : ''
  }

  // Un semplice nome viene trattato come handle.
  if (/^[A-Za-z0-9._-]{3,30}$/.test(text)) {
    return `@${text}`
  }

  return ''
}

/**
 * Normalizza una singola fonte YouTube: un canale oppure un video/diretta.
 * I video vengono salvati come indirizzo canonico `watch?v=...`, così
 * l'utente può incollare direttamente il link della diretta.
 */
export function normalizeYouTubeSource(value: unknown): string {
  if (typeof value !== 'string') {
    return ''
  }
  const text = value.trim()
  if (text === '') {
    return ''
  }

  const videoId = extractYouTubeVideoId(text)
  if (videoId) {
    return `https://www.youtube.com/watch?v=${videoId}`
  }

  return normalizeYouTubeChannel(text)
}

/**
 * Normalizza un elenco di canali e/o dirette. L'utente può separare le voci
 * con una riga nuova, una virgola o un punto e virgola.
 */
export function normalizeYouTubeSources(value: unknown): string[] {
  if (typeof value !== 'string') {
    return []
  }

  const result: string[] = []
  for (const part of value.split(/[\n\r,;]+/)) {
    const normalized = normalizeYouTubeSource(part)
    if (normalized && !result.includes(normalized)) {
      result.push(normalized)
    }
    if (result.length >= MAX_YOUTUBE_SOURCES) {
      break
    }
  }
  return result
}

/** Nome leggibile del canale o della diretta, ricavato dal valore normalizzato. */
export function youtubeChannelLabel(channel: string): string {
  if (extractYouTubeVideoId(channel)) {
    return 'Diretta'
  }
  if (channel.startsWith('@')) {
    return channel.slice(1)
  }
  const slash = channel.indexOf('/')
  return slash >= 0 ? channel.slice(slash + 1) : channel
}
