import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react'
import { PLATFORM_META } from '../../shared/constants'
import type {
  AppSettings,
  ChatMessage,
  OverlayAppearance,
  OverlayBounds,
  Platform,
  ShortcutsStatus
} from '../../shared/types'
import { IconButton } from './components/IconButton'
import {
  CheckIcon,
  EditIcon,
  EyeOffIcon,
  LockIcon,
  MinusIcon,
  PlusIcon,
  SettingsIcon
} from './components/Icons'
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
  const [bounds, setBounds] = useState<OverlayBounds | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const stickToBottom = useRef(true)
  const durationRef = useRef(FALLBACK_APPEARANCE.messageDurationSeconds)

  const demoMode = settings?.demoMode ?? true
  const appearance = settings?.appearance ?? FALLBACK_APPEARANCE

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
        const [loadedSettings, recent, loadedEditMode, loadedShortcuts] = await Promise.all([
          window.api.getSettings(),
          window.api.getRecentMessages(),
          window.api.getEditMode(),
          window.api.getShortcuts()
        ])
        if (!mounted) {
          return
        }
        durationRef.current = loadedSettings.appearance.messageDurationSeconds
        const cutoff = Date.now() - durationRef.current * 1000
        setSettings(loadedSettings)
        setEditMode(loadedEditMode)
        setShortcuts(loadedShortcuts)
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

    const offClear = window.api.onClear(() => {
      setMessages([])
    })

    const offSettings = window.api.onSettingsChanged((payload) => {
      durationRef.current = payload.settings.appearance.messageDurationSeconds
      setSettings(payload.settings)
      setEditMode(payload.editMode)
      setShortcuts(payload.shortcuts)
    })

    return () => {
      mounted = false
      offMessage()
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
      console.error('Impossibile cambiare la modalità modifica.', error)
    }
  }

  const adjustFontSize = async (delta: number): Promise<void> => {
    if (!settings) {
      return
    }
    const fontSize = clamp(settings.appearance.fontSize + delta, 12, 24)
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

  const counts = useMemo(() => {
    const result: Record<Platform, number> = { twitch: 0, youtube: 0, tiktok: 0 }
    for (const message of messages) {
      result[message.platform] += 1
    }
    return result
  }, [messages])

  const shellStyle = {
    '--panel-alpha': (appearance.backgroundOpacity / 100).toFixed(2),
    '--message-font-size': `${appearance.fontSize}px`
  } as CSSProperties

  return (
    <div className={`overlay-stage${editMode ? ' is-editing' : ''}`}>
      <div className={`overlay-shell${editMode ? ' is-editing' : ''}`} style={shellStyle}>
        <header className="overlay-header">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            <div className="brand-text">
              <div className="brand-title">Chat Unificata</div>
              <div className="brand-subtitle">
                {demoMode ? 'Modalità demo' : 'In attesa di connessione'}
              </div>
            </div>
          </div>

          <div className="header-actions">
            <span className={`live-pill${demoMode ? ' is-demo' : ''}`}>
              <span className="live-dot" />
              {demoMode ? 'DEMO' : 'OFFLINE'}
            </span>
            {editMode ? (
              <>
                <IconButton
                  label="Impostazioni"
                  onClick={() => {
                    void window.api.openSettings()
                  }}
                >
                  <SettingsIcon />
                </IconButton>
                <IconButton
                  label="Nascondi overlay"
                  onClick={() => {
                    void window.api.hideOverlay()
                  }}
                >
                  <EyeOffIcon />
                </IconButton>
              </>
            ) : (
              <span className="locked-pill" title="Premi Ctrl+Alt+E per modificare l’overlay">
                <LockIcon />
                Ctrl+Alt+E
              </span>
            )}
          </div>
        </header>

        {editMode ? (
          <div className="edit-toolbar">
            <span className="edit-label">
              <EditIcon />
              Modifica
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
            <IconButton
              label="Fine modifica"
              className="edit-done"
              onClick={() => void setEditModeAndFocus(false)}
            >
              <CheckIcon />
            </IconButton>
          </div>
        ) : null}

        <div className="platform-strip">
          {(Object.keys(PLATFORM_META) as Platform[]).map((platform) => {
            const meta = PLATFORM_META[platform]
            return (
              <div
                className="platform-chip"
                key={platform}
                style={{ '--platform-color': meta.color } as CSSProperties}
              >
                <span className="platform-dot" />
                <span className="platform-name">{meta.label}</span>
                <span className="platform-count">{counts[platform]}</span>
              </div>
            )
          })}
        </div>

        <main
          className="message-list"
          ref={listRef}
          onScroll={handleScroll}
          role="log"
          aria-live="polite"
          aria-label="Messaggi della chat unificata"
        >
          {messages.length === 0 ? (
            <EmptyState demoMode={demoMode} />
          ) : (
            messages.map((message) => <MessageItem key={message.id} message={message} />)
          )}
        </main>

        <footer className="overlay-footer">
          <span className="footer-hint">
            {editMode
              ? 'Trascina i bordi per ridimensionare'
              : shortcuts && !shortcuts.editMode.registered
                ? 'Scorciatoia Ctrl+Alt+E non disponibile'
                : 'Ctrl+Alt+E per modificare · Ctrl+Alt+H mostra/nascondi'}
          </span>
          <span className="footer-status">
            <span className={`status-dot${demoMode ? ' online' : ''}`} />
            {demoMode ? 'Demo attiva' : 'Nessun account collegato'}
          </span>
        </footer>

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

function EmptyState({ demoMode }: { demoMode: boolean }): React.JSX.Element {
  return (
    <div className="empty-state">
      <div className="empty-icon" aria-hidden="true">
        💬
      </div>
      <h2>{demoMode ? 'Sto preparando i messaggi demo…' : 'Nessun messaggio'}</h2>
      <p>
        {demoMode
          ? 'Tra un istante vedrai le chat di Twitch, YouTube e TikTok.'
          : 'Attiva la modalità demo dalla tray oppure collega un account nelle prossime fasi.'}
      </p>
    </div>
  )
}
