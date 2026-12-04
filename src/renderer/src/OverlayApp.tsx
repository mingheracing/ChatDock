import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { PLATFORM_META } from '../../shared/constants'
import type { ChatMessage, Platform } from '../../shared/types'
import { IconButton } from './components/IconButton'
import { EyeOffIcon, SettingsIcon } from './components/Icons'
import { MessageItem } from './components/MessageItem'

const MAX_RENDERED = 80

export function OverlayApp(): React.JSX.Element {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [demoMode, setDemoMode] = useState(true)
  const listRef = useRef<HTMLDivElement>(null)
  const stickToBottom = useRef(true)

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
      const [settings, recent] = await Promise.all([
        window.api.getSettings(),
        window.api.getRecentMessages()
      ])
      if (!mounted) {
        return
      }
      setDemoMode(settings.demoMode)
      setMessages(recent.slice(-MAX_RENDERED))
      requestAnimationFrame(scrollToBottom)
    })()

    const offMessage = window.api.onMessage((message) => {
      setMessages((current) => {
        if (current.some((item) => item.id === message.id)) {
          return current
        }
        const next = [...current, message]
        return next.length > MAX_RENDERED ? next.slice(next.length - MAX_RENDERED) : next
      })
    })

    const offClear = window.api.onClear(() => {
      setMessages([])
    })

    const offSettings = window.api.onSettingsChanged((payload) => {
      setDemoMode(payload.demoMode)
    })

    return () => {
      mounted = false
      offMessage()
      offClear()
      offSettings()
    }
  }, [scrollToBottom])

  useEffect(() => {
    if (stickToBottom.current) {
      scrollToBottom()
    }
  }, [messages, scrollToBottom])

  const handleScroll = (): void => {
    const element = listRef.current
    if (!element) {
      return
    }
    const distance = element.scrollHeight - element.scrollTop - element.clientHeight
    stickToBottom.current = distance < 48
  }

  const counts = useMemo(() => {
    const result: Record<Platform, number> = { twitch: 0, youtube: 0, tiktok: 0 }
    for (const message of messages) {
      result[message.platform] += 1
    }
    return result
  }, [messages])

  return (
    <div className="overlay-stage">
      <div className="overlay-shell">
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
          </div>
        </header>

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
          <span className="footer-hint">Fase 2 · messaggi demo</span>
          <span className="footer-status">
            <span className={`status-dot${demoMode ? ' online' : ''}`} />
            {demoMode ? 'Demo attiva' : 'Nessun account collegato'}
          </span>
        </footer>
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
