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
import { IconButton } from './components/IconButton'
import { CheckIcon, CloseIcon, EditIcon, EyeOffIcon, MinusIcon, PlusIcon, SettingsIcon } from './components/Icons'
import { MessageItem } from './components/MessageItem'

const MAX_RENDERED = 100
const MIN_WIDTH = 280
const MIN_HEIGHT = 220

const FALLBACK_APPEARANCE: OverlayAppearance = {
  backgroundOpacity: 45,
  fontSize: 16,
  messageDurationSeconds: 60
}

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

export function OverlayApp(): React.JSX.Element {
  const [settings, setSettings] = useState<AppSettings | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [editMode, setEditMode] = useState(false)
  const [shortcuts, setShortcuts] = useState<ShortcutsStatus | null>(null)
  const [twitch, setTwitch] = useState<TwitchStatus | null>(null)
  const [youtube, setYouTube] = useState<YouTubeStatus | null>(null)
  const [tiktok, setTikTok] = useState<TikTokStatus | null>(null)
  const [bounds, setBounds] = useState<OverlayBounds | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const stickToBottom = useRef(true)
  const durationRef = useRef(FALLBACK_APPEARANCE.messageDurationSeconds)

  const demoMode = settings?.demoMode ?? true
  const appearance = settings?.appearance ?? FALLBACK_APPEARANCE
  const anyLive =
    (twitch?.state === 'connected' && twitch.live) ||
    (youtube?.state === 'connected' && youtube.live) ||
    (tiktok?.state === 'connected' && tiktok.live)
  const anyConnecting =
    twitch?.state === 'connecting' ||
    youtube?.state === 'connecting' ||
    tiktok?.state === 'connecting'
  const anyConnected =
    twitch?.state === 'connected' ||
    youtube?.state === 'connected' ||
    tiktok?.state === 'connected'
  const statusLabel = anyLive
    ? 'Live'
    : anyConnecting
      ? 'Connessione…'
      : demoMode
        ? 'Demo'
        : anyConnected
          ? 'Online'
          : 'Offline'

  const scrollToBottom = useCallback((): void => {
    const element = listRef.current
    if (element) {
      element.scrollTop = element.scrollHeight
    }
  }, [])

  useEffect(() => {
    document.title = 'Chat Unificata'
    let mounted = true

    void (async () => {
      try {
        const [
          loadedSettings,
          recent,
          loadedEditMode,
          loadedShortcuts,
          loadedTwitch,
          loadedYouTube,
          loadedTikTok
        ] = await Promise.all([
          window.api.getSettings(),
          window.api.getRecentMessages(),
          window.api.getEditMode(),
          window.api.getShortcuts(),
          window.api.getTwitchStatus(),
          window.api.getYouTubeStatus(),
          window.api.getTikTokStatus()
        ])
        if (!mounted) {
          return
        }
        durationRef.current = loadedSettings.appearance.messageDurationSeconds
        const cutoff = Date.now() - durationRef.current * 1000
        setSettings(loadedSettings)
        setEditMode(loadedEditMode)
        setShortcuts(loadedShortcuts)
        setTwitch(loadedTwitch)
        setYouTube(loadedYouTube)
        setTikTok(loadedTikTok)
        setMessages(
          recent.filter((message) => message.timestamp >= cutoff).slice(-MAX_RENDERED)
        )
        requestAnimationFrame(scrollToBottom)
        if (loadedEditMode) {
          setBounds(await window.api.getOverlayBounds())
        }
      } catch (error) {
        console.error('Impossibile caricare le impostazioni dell’overlay.', error)
      }
    })()

    const offMessage = window.api.onMessage((message) => {
      setMessages((current) => {
        const cutoff = Date.now() - durationRef.current * 1000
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
      durationRef.current = payload.settings.appearance.messageDurationSeconds
      setSettings(payload.settings)
      setEditMode(payload.editMode)
      setShortcuts(payload.shortcuts)
      setTwitch(payload.twitch)
      setYouTube(payload.youtube)
      setTikTok(payload.tiktok)
    })

    return () => {
      mounted = false
      offMessage()
      offMessageRemoved()
      offMessageUpdated()
      offClear()
      offSettings()
    }
  }, [scrollToBottom])

  useEffect(() => {
    durationRef.current = appearance.messageDurationSeconds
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

  useEffect(() => {
    if (stickToBottom.current) {
      scrollToBottom()
    }
  }, [messages, scrollToBottom])

  useEffect(() => {
    if (!editMode) {
      return
    }
    let active = true
    void window.api.getOverlayBounds().then((value) => {
      if (active) {
        setBounds(value)
      }
    })
    return () => {
      active = false
    }
  }, [editMode])

  const handleScroll = (): void => {
    const element = listRef.current
    if (!element) {
      return
    }
    const distance = element.scrollHeight - element.scrollTop - element.clientHeight
    stickToBottom.current = distance < 48
  }

  const setEditModeAndFocus = async (enabled: boolean): Promise<void> => {
    try {
      const next = await window.api.setEditMode(enabled)
      setEditMode(next)
      if (next) {
        setBounds(await window.api.getOverlayBounds())
      }
    } catch (error) {
      console.error('Impossibile cambiare la modalità dell’overlay.', error)
    }
  }

  const adjustFontSize = async (delta: number): Promise<void> => {
    if (!settings) {
      return
    }
    const fontSize = clamp(settings.appearance.fontSize + delta, 12, 56)
    if (fontSize === settings.appearance.fontSize) {
      return
    }
    try {
      setSettings(await window.api.updateAppearance({ fontSize }))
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
            void window.api.setOverlayBounds(latest)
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
          void window.api.setOverlayBounds(latest)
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

      void window.api.getOverlayBounds().then((value) => {
        start = value
        setBounds(value)
      })
    },
    [editMode]
  )

  const shellStyle = {
    '--panel-alpha': editMode ? '1' : (appearance.backgroundOpacity / 100).toFixed(2),
    '--message-font-size': `${appearance.fontSize}px`
  } as CSSProperties

  return (
    <div className={`overlay-stage${editMode ? ' is-editing' : ''}`}>
      <div className={`overlay-shell${editMode ? ' is-editing' : ''}`} style={shellStyle}>
        <header className="overlay-header">
          <div className="overlay-title">Chat Unificata</div>
          <div className="header-actions">
            <span className="overlay-status">{statusLabel}</span>
            {editMode ? (
              <>
                <IconButton
                  label="Rendi trasparente"
                  title="Rendi trasparente (Ctrl+Alt+E)"
                  onClick={() => void setEditModeAndFocus(false)}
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
                  title="Chiudi l’overlay (l’app resta nella tray)"
                  onClick={() => {
                    void window.api.hideOverlay()
                  }}
                >
                  <CloseIcon />
                </IconButton>
              </>
            ) : null}
          </div>
        </header>

        {editMode ? (
          <div className="edit-toolbar">
            <span className="edit-label">
              <EditIcon />
              Finestra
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
              <span className="edit-warning">Ctrl+Alt+E non disponibile</span>
            ) : null}
            <IconButton
              label="Torna trasparente"
              className="edit-done"
              onClick={() => void setEditModeAndFocus(false)}
            >
              <CheckIcon />
            </IconButton>
          </div>
        ) : null}

        <main
          className="message-list"
          ref={listRef}
          onScroll={handleScroll}
          role="log"
          aria-live="polite"
          aria-label="Messaggi della chat unificata"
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
