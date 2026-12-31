import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react'
import type {
  ActivityEvent,
  ActivityKind,
  ActivitySettings,
  ActivitySlot,
  AppSettings,
  OverlayAppearance,
  OverlayBounds
} from '../../shared/types'
import { APP_NAME, PLATFORM_META } from '../../shared/constants'
import { ActivityItem } from './components/ActivityItem'
import { IconButton } from './components/IconButton'
import {
  CloseIcon,
  EditIcon,
  EyeOffIcon,
  MinusIcon,
  PlusIcon,
  SettingsIcon,
  StarIcon
} from './components/Icons'
import {
  cancelSmoothScroll,
  isSmoothScrolling,
  scrollToBottom
} from './lib/smoothScroll'

const MIN_WIDTH = 240
const MIN_HEIGHT = 180
const MAX_RENDERED = 100

const FALLBACK_APPEARANCE: OverlayAppearance = {
  backgroundOpacity: 45,
  fontSize: 16,
  messageDurationSeconds: 20,
  showMessageBackground: true
}

const FALLBACK_SLOT: ActivitySlot = {
  id: 1,
  platforms: ['twitch', 'youtube', 'tiktok'],
  mode: 'transparent',
  bounds: { width: 380, height: 420 },
  popupBounds: { width: 380, height: 440 },
  appearance: FALLBACK_APPEARANCE,
  maxEvents: 5,
  events: {
    sub: true,
    resub: true,
    subgift: true,
    raid: true,
    bits: true,
    superchat: true,
    member: true,
    membergift: true,
    gift: true,
    subTiktok: true
  }
}

const FALLBACK_ACTIVITY: ActivitySettings = {
  enabled: false,
  activities: [FALLBACK_SLOT]
}

const ACTIVITY_KINDS: ActivityKind[] = [
  'sub',
  'resub',
  'subgift',
  'raid',
  'bits',
  'superchat',
  'member',
  'membergift',
  'gift',
  'subTiktok'
]

type ResizeDirection = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw'

const RESIZE_DIRECTIONS: ResizeDirection[] = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw']

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

function computeResize(
  start: OverlayBounds,
  direction: ResizeDirection,
  dx: number,
  dy: number
): OverlayBounds {
  let x = start.x ?? 0
  let y = start.y ?? 0
  let width = start.width
  let height = start.height

  if (direction.includes('e')) {
    width = start.width + dx
  }
  if (direction.includes('s')) {
    height = start.height + dy
  }
  if (direction.includes('w')) {
    x = (start.x ?? 0) + dx
    width = start.width - dx
  }
  if (direction.includes('n')) {
    y = (start.y ?? 0) + dy
    height = start.height - dy
  }

  if (width < MIN_WIDTH) {
    if (direction.includes('w')) {
      x -= MIN_WIDTH - width
    }
    width = MIN_WIDTH
  }
  if (height < MIN_HEIGHT) {
    if (direction.includes('n')) {
      y -= MIN_HEIGHT - height
    }
    height = MIN_HEIGHT
  }

  return {
    x: Math.round(x),
    y: Math.round(y),
    width: Math.round(width),
    height: Math.round(height)
  }
}

/** Con durata 0 gli eventi non scadono mai: il taglio parte dall'inizio dei tempi. */
function cutoffFor(durationSeconds: number): number {
  return durationSeconds > 0 ? Date.now() - durationSeconds * 1000 : 0
}

/**
 * Filtra gli eventi: piattaforma e tipo accesi, non scaduti, al massimo quelli
 * scelti. Riceve valori semplici, così useMemo ricalcola solo quando cambiano
 * davvero e non a ogni aggiornamento di stato dell'app.
 */
function visibleEvents(
  events: ActivityEvent[],
  platformsKey: string,
  kindsKey: string,
  maxEvents: number,
  durationSeconds: number
): ActivityEvent[] {
  const platforms = platformsKey ? platformsKey.split(',') : []
  const kinds = new Set(kindsKey ? kindsKey.split(',') : [])
  const cutoff = cutoffFor(durationSeconds)
  return events
    .filter(
      (event) =>
        platforms.includes(event.platform) &&
        kinds.has(event.kind) &&
        event.timestamp >= cutoff
    )
    .sort((a, b) => a.timestamp - b.timestamp)
    .slice(-Math.max(1, maxEvents))
}

interface ActivityAppProps {
  activityId: number
  /** Finestra normale con frame nativo (stile chat popup): niente comandi finti. */
  popup?: boolean
}

export function ActivityApp({ activityId, popup = false }: ActivityAppProps): React.JSX.Element {
  const [settings, setSettings] = useState<AppSettings | null>(null)
  const [events, setEvents] = useState<ActivityEvent[]>([])
  const [bounds, setBounds] = useState<OverlayBounds | null>(null)
  const slotRef = useRef<ActivitySlot>(FALLBACK_SLOT)
  const listRef = useRef<HTMLDivElement>(null)
  const stickToBottom = useRef(true)
  const didInitialScroll = useRef(false)

  const activity = settings?.activity ?? FALLBACK_ACTIVITY
  const slot =
    activity.activities.find((item) => item.id === activityId) ??
    activity.activities[0] ??
    FALLBACK_SLOT
  const appearance = slot.appearance
  const editMode = !popup && slot.mode === 'window'
  const demoMode = settings?.demoMode ?? false
  const platformLabel = slot.platforms
    .map((platform) => PLATFORM_META[platform].label)
    .join(' + ')

  useEffect(() => {
    slotRef.current = slot
  })

  useEffect(() => {
    document.title = `${APP_NAME} - Feed attività ${activityId}`
  }, [activityId, popup])

  useEffect(() => {
    let mounted = true

    void (async () => {
      try {
        const [loadedSettings, recent] = await Promise.all([
          window.api.getSettings(),
          window.api.getRecentActivity()
        ])
        if (!mounted) {
          return
        }
        const loadedSlot =
          loadedSettings.activity.activities.find((item) => item.id === activityId) ??
          loadedSettings.activity.activities[0] ??
          FALLBACK_SLOT
        slotRef.current = loadedSlot
        setSettings(loadedSettings)
        setEvents(recent)
        if (!popup && loadedSlot.mode === 'window') {
          setBounds(await window.api.getActivityBounds(loadedSlot.id))
        }
      } catch (error) {
        console.error('Impossibile caricare l’activity feed.', error)
      }
    })()

    const offActivity = window.api.onActivity((event) => {
      setEvents((current) => {
        if (current.some((item) => item.id === event.id)) {
          return current
        }
        const next = [...current, event].sort((a, b) => a.timestamp - b.timestamp)
        return next.length > MAX_RENDERED ? next.slice(next.length - MAX_RENDERED) : next
      })
    })

    const offClear = window.api.onActivityClear(() => {
      setEvents([])
    })

    const offSettings = window.api.onSettingsChanged((payload) => {
      slotRef.current =
        payload.settings.activity.activities.find((item) => item.id === activityId) ??
        payload.settings.activity.activities[0] ??
        FALLBACK_SLOT
      setSettings(payload.settings)
    })

    return () => {
      mounted = false
      offActivity()
      offClear()
      offSettings()
    }
  }, [activityId, popup])

  // Rimuove gli eventi scaduti, così il feed si svuota da solo (con durata 0 resta tutto).
  // Il controllo vale anche per la Finestra: il feed del popup si svuota da solo.
  useEffect(() => {
    const prune = (): void => {
      const duration = slotRef.current.appearance.messageDurationSeconds
      if (duration <= 0) {
        return
      }
      setEvents((current) => {
        const cutoff = Date.now() - duration * 1000
        const next = current.filter((event) => event.timestamp >= cutoff)
        return next.length === current.length ? current : next
      })
    }
    prune()
    const timer = setInterval(prune, 1000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!editMode) {
      return
    }
    let active = true
    void window.api.getActivityBounds(slot.id).then((value) => {
      if (active) {
        setBounds(value)
      }
    })
    return () => {
      active = false
    }
  }, [editMode, slot.id])

  const makeTransparent = async (): Promise<void> => {
    try {
      setSettings(await window.api.setActivityMode(slot.id, 'transparent'))
    } catch (error) {
      console.error('Impossibile cambiare la modalità dell’activity feed.', error)
    }
  }

  const adjustFontSize = async (delta: number): Promise<void> => {
    const fontSize = clamp(appearance.fontSize + delta, 12, 56)
    if (fontSize === appearance.fontSize) {
      return
    }
    try {
      setSettings(await window.api.updateActivitySettings(slot.id, { appearance: { fontSize } }))
    } catch (error) {
      console.error('Impossibile cambiare la dimensione del testo.', error)
    }
  }

  const beginResize = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>, direction: ResizeDirection) => {
      if (!editMode) {
        return
      }
      event.preventDefault()
      event.stopPropagation()

      const startScreenX = event.screenX
      const startScreenY = event.screenY
      let start: OverlayBounds | null = null
      let latest: OverlayBounds | null = null
      let frame = 0
      let finished = false

      function cleanup(): void {
        window.removeEventListener('pointermove', onMove)
        window.removeEventListener('pointerup', onUp)
        window.removeEventListener('pointercancel', onUp)
        if (frame) {
          cancelAnimationFrame(frame)
          frame = 0
        }
      }

      function onMove(moveEvent: PointerEvent): void {
        if (!start) {
          return
        }
        latest = computeResize(
          start,
          direction,
          moveEvent.screenX - startScreenX,
          moveEvent.screenY - startScreenY
        )
        if (frame) {
          return
        }
        frame = requestAnimationFrame(() => {
          frame = 0
          if (latest) {
            setBounds(latest)
            void window.api.setActivityBounds(slot.id, latest)
          }
        })
      }

      function onUp(): void {
        if (finished) {
          return
        }
        finished = true
        cleanup()
        if (latest) {
          setBounds(latest)
          void window.api.setActivityBounds(slot.id, latest)
        }
      }

      try {
        event.currentTarget.setPointerCapture(event.pointerId)
      } catch {
        // Il ridimensionamento funziona anche senza cattura del puntatore.
      }

      window.addEventListener('pointermove', onMove)
      window.addEventListener('pointerup', onUp)
      window.addEventListener('pointercancel', onUp)

      void window.api.getActivityBounds(slot.id).then((value) => {
        start = value
        setBounds(value)
      })
    },
    [editMode, slot.id]
  )

  const platformsKey = slot.platforms.join(',')
  const kindsKey = ACTIVITY_KINDS.filter((kind) => slot.events[kind]).join(',')
  const durationSeconds = appearance.messageDurationSeconds
  const shown = useMemo(
    () => visibleEvents(events, platformsKey, kindsKey, slot.maxEvents, durationSeconds),
    [events, platformsKey, kindsKey, slot.maxEvents, durationSeconds]
  )

  // Tiene il feed in fondo quando arrivano nuovi eventi, senza contrastare chi
  // scorre a mano verso l'alto.
  useEffect(() => {
    if (shown.length === 0) {
      return
    }
    if (stickToBottom.current) {
      scrollToBottom(listRef.current, { smooth: didInitialScroll.current })
    }
    didInitialScroll.current = true
  }, [shown])

  const handleScroll = (): void => {
    const element = listRef.current
    if (!element || isSmoothScrolling(element)) {
      return
    }
    const distance = element.scrollHeight - element.scrollTop - element.clientHeight
    stickToBottom.current = distance < 32
  }

  const stopAutoScroll = (): void => {
    cancelSmoothScroll(listRef.current)
  }

  const shellStyle = {
    '--panel-alpha': editMode || popup ? '1' : (appearance.backgroundOpacity / 100).toFixed(2),
    '--message-font-size': `${appearance.fontSize}px`
  } as CSSProperties

  return (
    <div
      className={`overlay-stage${popup ? ' popup-stage' : ''}${editMode ? ' is-editing' : ''}`}
    >
      <div
        className={`overlay-shell activity-shell${popup ? ' is-popup' : ''}${editMode ? ' is-editing' : ''}${
          appearance.showMessageBackground === false ? ' is-plain' : ''
        }`}
        style={shellStyle}
      >
        {popup ? null : (
        <header className="overlay-header">
          <div className="overlay-title">
            <span className="activity-title-icon">
              <StarIcon />
            </span>
            Feed attività {activityId}
          </div>
          <div className="header-actions">
            <span className="overlay-status">{demoMode ? 'Demo' : platformLabel}</span>
            {editMode ? (
              <>
                <IconButton
                  label="Rendi trasparente"
                  title="Rendi trasparente"
                  onClick={() => void makeTransparent()}
                >
                  <EyeOffIcon />
                </IconButton>
                <IconButton
                  label="Impostazioni"
                  onClick={() => {
                    void window.api.openSettings()
                  }}
                >
                  <SettingsIcon />
                </IconButton>
                <IconButton
                  label="Chiudi feed attività"
                  title="Chiudi il feed attività (l’app resta nella tray)"
                  onClick={() => {
                    void window.api.toggleActivity(slot.id)
                  }}
                >
                  <CloseIcon />
                </IconButton>
              </>
            ) : null}
          </div>
        </header>
        )}

        {editMode ? (
          <div className="edit-toolbar">
            <span className="edit-label">
              <EditIcon />
              Edit Mode
            </span>
            <div className="edit-group" aria-label="Dimensione testo">
              <IconButton label="Riduci testo" onClick={() => void adjustFontSize(-1)}>
                <MinusIcon />
              </IconButton>
              <span className="edit-value">{appearance.fontSize}px</span>
              <IconButton label="Ingrandisci testo" onClick={() => void adjustFontSize(1)}>
                <PlusIcon />
              </IconButton>
            </div>
            <span className="edit-size">
              {bounds ? `${Math.round(bounds.width)}×${Math.round(bounds.height)}` : '—'}
            </span>
          </div>
        ) : null}

        <main
          className="activity-list"
          ref={listRef}
          onScroll={handleScroll}
          onWheel={stopAutoScroll}
          onPointerDown={stopAutoScroll}
          onTouchStart={stopAutoScroll}
          role="log"
          aria-live="polite"
          aria-label="Eventi recenti"
        >
          {shown.length === 0 ? (
            <div className="empty-state">
              {demoMode ? 'In attesa degli eventi demo…' : 'In attesa di eventi…'}
            </div>
          ) : (
            shown.map((event) => <ActivityItem key={event.id} event={event} />)
          )}
        </main>

        {editMode
          ? RESIZE_DIRECTIONS.map((direction) => (
              <div
                key={direction}
                className={`resize-handle resize-${direction}`}
                onPointerDown={(event) => beginResize(event, direction)}
                aria-hidden="true"
              />
            ))
          : null}
      </div>
    </div>
  )
}
