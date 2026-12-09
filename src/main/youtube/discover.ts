/**
 * Scoperta delle dirette attive di un canale YouTube.
 *
 * La scheda "Live" del canale (`/<canale>/streams`) elenca le dirette in corso
 * e quelle passate. Ogni elemento contiene `contentId` (l'identificatore del
 * video) e un'etichetta "LIVE" solo per le dirette attive. Le richieste
 * avvengono solo nel processo principale e non richiedono account o chiavi.
 */

import { MAX_YOUTUBE_SOURCES } from '../../shared/youtube-channel'
import { fetchYouTubePage, INITIAL_DATA_MARKERS } from './http'
import { asRecord, extractJsonAfter, readString } from './parse'

export interface YouTubeChannelLives {
  exists: boolean
  /** Identificatori dei video in diretta, al massimo `MAX_YOUTUBE_SOURCES`. */
  videoIds: string[]
}

const VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/

/** Etichetta LIVE presente nell’anteprima di una diretta. */
function overlaysHaveLiveBadge(value: unknown): boolean {
  let found = false

  const visit = (node: unknown): void => {
    if (found) {
      return
    }
    if (Array.isArray(node)) {
      for (const item of node) {
        visit(item)
      }
      return
    }
    const record = asRecord(node)
    if (!record) {
      return
    }

    const badge = asRecord(record.thumbnailBadgeViewModel)
    if (badge) {
      const text = readString(badge.text)
      const style = readString(badge.badgeStyle)
      if (text === 'LIVE' || (style !== null && style.toUpperCase().includes('LIVE'))) {
        found = true
        return
      }
    }

    for (const item of Object.values(record)) {
      visit(item)
    }
  }

  visit(value)
  return found
}

/** Diretta nel formato attuale delle schede del canale (`lockupViewModel`). */
function lockupIsLive(lockup: Record<string, unknown>): boolean {
  const thumbnail = asRecord(asRecord(lockup.contentImage)?.thumbnailViewModel)
  return overlaysHaveLiveBadge(thumbnail?.overlays)
}

/** Diretta nel formato precedente (`videoRenderer`). */
function videoRendererIsLive(video: Record<string, unknown>): boolean {
  const overlays = Array.isArray(video.thumbnailOverlays) ? video.thumbnailOverlays : []
  for (const raw of overlays) {
    const time = asRecord(asRecord(raw)?.thumbnailOverlayTimeStatusRenderer)
    if (readString(time?.style) === 'LIVE') {
      return true
    }
  }

  const badges = Array.isArray(video.badges) ? video.badges : []
  for (const raw of badges) {
    const badge = asRecord(asRecord(raw)?.metadataBadgeRenderer)
    if (readString(badge?.label) === 'LIVE') {
      return true
    }
  }

  return false
}

/** Estrae dal JSON della pagina gli identificatori delle dirette attive. */
export function extractLiveVideoIds(initial: unknown): string[] {
  const ids: string[] = []

  const add = (value: unknown): void => {
    const id = readString(value)
    if (id && VIDEO_ID_PATTERN.test(id) && !ids.includes(id) && ids.length < MAX_YOUTUBE_SOURCES) {
      ids.push(id)
    }
  }

  const visit = (node: unknown): void => {
    if (Array.isArray(node)) {
      for (const item of node) {
        visit(item)
      }
      return
    }
    const record = asRecord(node)
    if (!record) {
      return
    }

    const lockup = asRecord(record.lockupViewModel)
    if (
      lockup &&
      readString(lockup.contentType) === 'LOCKUP_CONTENT_TYPE_VIDEO' &&
      lockupIsLive(lockup)
    ) {
      add(lockup.contentId)
    }

    const video = asRecord(record.videoRenderer)
    if (video && videoRendererIsLive(video)) {
      add(video.videoId)
    }

    for (const item of Object.values(record)) {
      visit(item)
    }
  }

  visit(initial)
  return ids
}

/**
 * Legge la scheda "Live" di un canale. Restituisce:
 * - `null` se YouTube non risponde o la pagina non è interpretabile;
 * - `{ exists: false }` se il canale non esiste;
 * - `{ exists: true, videoIds }` con le dirette attive (anche nessuna).
 */
export async function discoverYouTubeChannelLives(
  channel: string
): Promise<YouTubeChannelLives | null> {
  const page = await fetchYouTubePage(
    `https://www.youtube.com/${channel}/streams?hl=en`
  )
  if (!page) {
    return null
  }
  if (page.status === 404) {
    return { exists: false, videoIds: [] }
  }
  if (!page.ok) {
    return null
  }

  const initial = extractJsonAfter(page.html, INITIAL_DATA_MARKERS)
  if (!initial) {
    return null
  }

  return { exists: true, videoIds: extractLiveVideoIds(initial) }
}
