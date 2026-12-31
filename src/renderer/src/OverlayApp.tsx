import { useCallback, useEffect, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react'
import type {
  AppSettings,
  ChatMessage,
  OverlayAppearance,
  OverlayBounds,
  ShortcutsStatus,
  TikTokStatus,
  TwitchStatus,
  YouTubeStatus
} from '../../shared/types'
import { APP_NAME } from '../../shared/constants'
import { DEFAULT_SHORTCUTS, formatAccelerator } from '../../shared/shortcuts'
import { IconButton } from './components/IconButton'
import { CloseIcon, EditIcon, EyeOffIcon, MinusIcon, PlusIcon, SettingsIcon } from './components/Icons'
import { MessageItem } from './components/MessageItem'
import {
  cancelSmoothScroll,
  isSmoothScrolling,
  scrollToBottom
} from './lib/smoothScroll'

const MAX_RENDERED = 100
const MIN_WIDTH = 280
const MIN_HEIGHT = 220

const FALLBACK_APPEARANCE: OverlayAppearance = {
  backgroundOpacity: 45,
  fontSize: 16,
  messageDurationSeconds: 60,
  showMessageBackground: true
}

type ResizeDirection = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw'

const RESIZE_DIRECTIONS: ResizeDirection[] = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw']

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

/** Con durata 0 i messaggi non scadono mai: il taglio parte dall'inizio dei tempi. */
function cutoffFor(durationSeconds: number): number {
  return durationSeconds > 0 ? Date.now() - durationSeconds * 1000 : 0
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

interface OverlayAppProps {
  overlayId: number
  /** Finestra normale con frame nativo (stile chat popup): niente comandi finti. */
  popup?: boolean
}

export function OverlayApp({ overlayId, popup = false }: OverlayAppProps): React.JSX.Element {
  const [settings, setSettings] = useState<AppSettings | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [shortcuts, setShortcuts] = useState<ShortcutsStatus | null>(null)
  const [twitch, setTwitch] = useState<TwitchStatus | null>(null)
  const [youtube, setYouTube] = useState<YouTubeStatus | null>(null)
  const [tiktok, setTikTok] = useState<TikTokStatus | null>(null)
  const [bounds, setBounds] = useState<OverlayBounds | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const stickToBottom = useRef(true)
  const didInitialScroll = useRef(false)
  const durationRef = useRef(FALLBACK_APPEARANCE.messageDurationSeconds)
  const platformsRef = useRef<string>('')
  const platformsKeyRef = useRef<string>('')

  const slot = settings?.overlays.find((item) => item.id === overlayId) ?? null
  const appearance = slot?.appearance ?? FALLBACK_APPEARANCE
  const platformList = slot?.platforms ?? []
  const platformsKey = platformList.join(',')
  const editMode = !popup && slot?.mode === 'window'
  const activeOverlays = settings?.overlays.filter((item) => item.platforms.length > 0) ?? []
  const windowTitle = popup
    ? activeOverlays.length > 1
      ? `${APP_NAME} - Overlay ${overlayId}`
      : `${APP_NAME} - Chat`
    : activeOverlays.length > 1
      ? `${APP_NAME} ${overlayId}`
      : APP_NAME

  useEffect(() => {
    platformsRef.current = platformsKey
  }, [platformsKey])

  const demoMode = settings?.demoMode ?? true
  const showTwitch = platformList.includes('twitch')
  const showYouTube = platformList.includes('youtube')
  const showTikTok = platformList.includes('tiktok')
  const anyLive =
    (showTwitch && twitch?.state === 'connected' && twitch.live) ||
    (showYouTube && youtube?.state === 'connected' && youtube.live) ||
    (showTikTok && tiktok?.state === 'connected' && tiktok.live)
  const anyConnecting =
    (showTwitch && twitch?.state === 'connecting') ||
    (showYouTube && youtube?.state === 'connecting') ||
    (showTikTok && tiktok?.state === 'connecting')
  const anyConnected =
    (showTwitch && twitch?.state === 'connected') ||
    (showYouTube && youtube?.state === 'connected') ||
    (showTikTok && tiktok?.state === 'connected')
  const statusLabel = anyLive
    ? 'Live'
    : anyConnecting
      ? 'Connessione…'
      : demoMode
        ? 'Demo'
        : anyConnected
          ? 'Online'
          : 'Offline'

  useEffect(() => {
    document.title = windowTitle
  }, [windowTitle])

  useEffect(() => {
    let mounted = true

    void (async () => {
      try {
        const [loadedSettings, recent, loadedShortcuts, loadedTwitch, loadedYouTube, loadedTikTok] =
          await Promise.all([
            window.api.getSettings(),
            window.api.getRecentMessages(),
            window.api.getShortcuts(),
            window.api.getTwitchStatus(),
            window.api.getYouTubeStatus(),
            window.api.getTikTokStatus()
          ])
        if (!mounted) {
          return
        }
        const loadedSlot = loadedSettings.overlays.find((item) => item.id === overlayId)
        const platforms = loadedSlot?.platforms ?? []
        const duration = loadedSlot?.appearance.messageDurationSeconds ?? FALLBACK_APPEARANCE.messageDurationSeconds
        durationRef.current = duration
        platformsRef.current = platforms.join(',')
        platformsKeyRef.current = platforms.join(',')
        const cutoff = cutoffFor(duration)
        setSettings(loadedSettings)
        setShortcuts(loadedShortcuts)
        setTwitch(loadedTwitch)
        setYouTube(loadedYouTube)
        setTikTok(loadedTikTok)
        setMessages(
          recent
            .filter((message) => platforms.includes(message.platform) && message.timestamp >= cutoff)
            .slice(-MAX_RENDERED)
        )
        if (!popup && loadedSlot?.mode === 'window') {
          setBounds(await window.api.getOverlayBounds(overlayId))
        }
      } catch (error) {
        console.error('Impossibile caricare le impostazioni dell’overlay.', error)
      }
    })()

    const offMessage = window.api.onMessage((message) => {
      if (!platformsRef.current.split(',').includes(message.platform)) {
        return
      }
      setMessages((current) => {
        const cutoff = cutoffFor(durationRef.current)
        if (current.some((item) => item.id === message.id)) {
          return current
        }
        const next = [...current.filter((item) => item.timestamp >= cutoff), message]
        return next.length > MAX_RENDERED ? next.slice(next.length - MAX_RENDERED) : next
      })
    })

    const offMessageRemoved = window.api.onMessageRemoved((messageId) => {
      setMessages((current) => current.filter((message) => message.id !== messageId))
    })

    const offMessageUpdated = window.api.onMessageUpdated((message) => {
      setMessages((current) =>
        current.map((item) => (item.id === message.id ? message : item))
      )
    })

    const offClear = window.api.onClear(() => {
      setMessages([])
    })

    const offSettings = window.api.onSettingsChanged((payload) => {
      const nextSlot = payload.settings.overlays.find((item) => item.id === overlayId)
      if (!nextSlot) {
        return
      }
      const nextPlatforms = nextSlot.platforms
      const nextKey = nextPlatforms.join(',')
      const platformsChanged = nextKey !== platformsKeyRef.current
      durationRef.current = nextSlot.appearance.messageDurationSeconds
      platformsRef.current = nextKey
      platformsKeyRef.current = nextKey
      setSettings(payload.settings)
      setShortcuts(payload.shortcuts)
      setTwitch(payload.twitch)
      setYouTube(payload.youtube)
      setTikTok(payload.tiktok)

      if (platformsChanged) {
        const cutoff = cutoffFor(nextSlot.appearance.messageDurationSeconds)
        void window.api.getRecentMessages().then((recent) => {
          setMessages((current) => {
            const byId = new Map<string, ChatMessage>()
            for (const message of recent) {
              if (nextPlatforms.includes(message.platform) && message.timestamp >= cutoff) {
                byId.set(message.id, message)
              }
            }
            for (const message of current) {
              if (nextPlatforms.includes(message.platform) && message.timestamp >= cutoff) {
                byId.set(message.id, message)
              }
            }
            const next = [...byId.values()].sort((a, b) => a.timestamp - b.timestamp)
            return next.slice(-MAX_RENDERED)
          })
        })
      } else {
        setMessages((current) => {
          const next = current.filter((message) => nextPlatforms.includes(message.platform))
          return next.length === current.length ? current : next
        })
      }
    })

    return () => {
      mounted = false
      offMessage()
      offMessageRemoved()
      offMessageUpdated()
      offClear()
      offSettings()
    }
  }, [overlayId, popup])

  useEffect(() => {
    durationRef.current = appearance.messageDurationSeconds
    if (appearance.messageDurationSeconds <= 0) {
      return
    }
    const duration = appearance.messageDurationSeconds * 1000

    const prune = (): void => {
      setMessages((current) => {
        const cutoff = Date.now() - duration
        const next = current.filter((message) => message.timestamp >= cutoff)
        return next.length === current.length ? current : next
      })
    }

    prune()
    const timer = setInterval(prune, 1000)
    return () => clearInterval(timer)
  }, [appearance.messageDurationSeconds])

  // Scorre in fondo con un'animazione breve solo quando arrivano messaggi
  // nuovi; al primo caricamento salta subito in fondo.
  useEffect(() => {
    if (messages.length === 0) {
      return
    }
    if (stickToBottom.current) {
      scrollToBottom(listRef.current, { smooth: didInitialScroll.current })
    }
    didInitialScroll.current = true
  }, [messages])

  useEffect(() => {
    if (!editMode) {
      return
    }
    let active = true
    void window.api.getOverlayBounds(overlayId).then((value) => {
      if (active) {
        setBounds(value)
      }
    })
    return () => {
      active = false
    }
  }, [editMode, overlayId])

  const handleScroll = (): void => {
    const element = listRef.current
    if (!element || isSmoothScrolling(element)) {
      return
    }
    const distance = element.scrollHeight - element.scrollTop - element.clientHeight
    stickToBottom.current = distance < 48
  }

  const stopAutoScroll = (): void => {
    cancelSmoothScroll(listRef.current)
  }

  const makeTransparent = async (): Promise<void> => {
    try {
      setSettings(await window.api.setOverlayMode(overlayId, 'transparent'))
    } catch (error) {
      console.error('Impossibile cambiare la modalità dell’overlay.', error)
    }
  }

  const adjustFontSize = async (delta: number): Promise<void> => {
    if (!settings) {
      return
    }
    const fontSize = clamp(appearance.fontSize + delta, 12, 56)
    if (fontSize === appearance.fontSize) {
      return
    }
    try {
      setSettings(await window.api.updateAppearance(overlayId, { fontSize }))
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
            void window.api.setOverlayBounds(overlayId, latest)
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
          void window.api.setOverlayBounds(overlayId, latest)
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

      void window.api.getOverlayBounds(overlayId).then((value) => {
        start = value
        setBounds(value)
      })
    },
    [editMode, overlayId]
  )

  const shellStyle = {
    '--panel-alpha': editMode || popup ? '1' : (appearance.backgroundOpacity / 100).toFixed(2),
    '--message-font-size': `${appearance.fontSize}px`
  } as CSSProperties

  return (
    <div
      className={`overlay-stage${popup ? ' popup-stage' : ''}${editMode ? ' is-editing' : ''}`}
    >
      <div
        className={`overlay-shell${popup ? ' is-popup' : ''}${editMode ? ' is-editing' : ''}${
          appearance.showMessageBackground === false ? ' is-plain' : ''
        }`}
        style={shellStyle}
      >
        {popup ? null : (
        <header className="overlay-header">
          <div className="overlay-title">{windowTitle}</div>
          <div className="header-actions">
            <span className="overlay-status">{statusLabel}</span>
            {editMode ? (
              <>
                <IconButton
                  label="Rendi trasparente"
                  title={`Rendi trasparente (${formatAccelerator(
                    shortcuts?.editMode.accelerator ?? DEFAULT_SHORTCUTS.editMode
                  )})`}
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
                  label="Chiudi overlay"
                  title="Chiudi questo overlay (l’app resta nella tray)"
                  onClick={() => {
                    void window.api.hideOverlay(overlayId)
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
            {shortcuts && !shortcuts.editMode.registered ? (
              <span className="edit-warning">
                {formatAccelerator(shortcuts.editMode.accelerator)} non disponibile
              </span>
            ) : null}
          </div>
        ) : null}

        <main
          className="message-list"
          ref={listRef}
          onScroll={handleScroll}
          onWheel={stopAutoScroll}
          onPointerDown={stopAutoScroll}
          onTouchStart={stopAutoScroll}
          role="log"
          aria-live="polite"
          aria-label="Messaggi della chat"
        >
          {messages.length === 0 ? (
            <div className="empty-state">
              {demoMode
                ? 'In attesa dei messaggi demo…'
                : anyConnected
                  ? 'In attesa dei messaggi…'
                  : 'Nessun messaggio'}
            </div>
          ) : (
            messages.map((message) => (
              <MessageItem
                key={message.id}
                message={message}
                showSourceChannel={settings?.twitchSharedChatIcons ?? true}
              />
            ))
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
