/**
 * Richieste HTTP condivise per YouTube: intestazioni di un normale browser e
 * timeout. Le richieste avvengono solo nel processo principale.
 */

const REQUEST_TIMEOUT_MS = 12000

/**
 * YouTube restituisce la pagina completa solo se la richiesta sembra
 * provenire dal sito web; i cookie accettano il consenso e evitano la
 * schermata iniziale.
 */
export const YOUTUBE_HEADERS: Record<string, string> = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Accept-Language': 'en-US,en;q=0.9',
  Cookie: 'CONSENT=YES+cb; SOCS=CAI'
}

export interface YouTubePage {
  ok: boolean
  status: number
  url: string
  html: string
}

/** Scarica una pagina YouTube; restituisce null in caso di errore di rete. */
export async function fetchYouTubePage(url: string): Promise<YouTubePage | null> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  try {
    const response = await fetch(url, {
      headers: YOUTUBE_HEADERS,
      redirect: 'follow',
      signal: controller.signal
    })
    const html = await response.text()
    return {
      ok: response.ok,
      status: response.status,
      url: response.url || url,
      html
    }
  } catch {
    return null
  } finally {
    clearTimeout(timeout)
  }
}

/** Marcatori con cui YouTube inserisce i dati iniziali nella pagina. */
export const INITIAL_DATA_MARKERS = [
  'var ytInitialData = ',
  'window["ytInitialData"] = ',
  '"ytInitialData":'
]
