import { memo } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { PLATFORM_META } from '../../../shared/constants'
import type { ChatMessage } from '../../../shared/types'
import { PlatformIcon } from './PlatformIcon'

const timeFormatter = new Intl.DateTimeFormat('it-IT', {
  hour: '2-digit',
  minute: '2-digit'
})

function renderMessageContent(message: ChatMessage): ReactNode {
  if (!message.parts || message.parts.length === 0) {
    return message.text
  }

  return message.parts.map((part, index) => {
    if (part.type === 'emote') {
      return (
        <img
          key={`${part.url}-${index}`}
          className="emote"
          src={part.url}
          alt={part.name}
          title={part.name}
          draggable={false}
          referrerPolicy="no-referrer"
        />
      )
    }
    return <span key={`text-${index}`}>{part.text}</span>
  })
}

export const MessageItem = memo(function MessageItem({
  message,
  showSourceChannel = true
}: {
  message: ChatMessage
  showSourceChannel?: boolean
}): React.JSX.Element {
  const meta = PLATFORM_META[message.platform]
  const sourceChannel =
    showSourceChannel && message.sourceChannel?.avatarUrl ? message.sourceChannel : null

  return (
    <article
      className="message"
      data-message-id={message.id}
      data-timestamp={message.timestamp}
      data-source={message.source ?? undefined}
      data-source-channel={sourceChannel?.id}
      style={{ '--platform-color': meta.color } as CSSProperties}
    >
      <div className="message-meta">
        <PlatformIcon
          platform={message.platform}
          className="platform-logo"
          role="img"
          aria-label={meta.label}
        />
        {sourceChannel ? (
          <img
            className="source-channel-icon"
            src={sourceChannel.avatarUrl}
            alt={sourceChannel.name ? `Canale ${sourceChannel.name}` : 'Canale di origine'}
            title={sourceChannel.name ?? 'Canale di origine'}
            draggable={false}
            referrerPolicy="no-referrer"
          />
        ) : null}
        <span className="author" style={{ color: message.author.color }}>
          {message.author.name}
        </span>
        {message.author.badges.map((badge, index) => (
          <span className={`badge badge-${badge.type}`} key={`${badge.type}-${index}`}>
            {badge.label}
          </span>
        ))}
        <time className="time" dateTime={new Date(message.timestamp).toISOString()}>
          {timeFormatter.format(message.timestamp)}
        </time>
      </div>
      <p className="message-text">{renderMessageContent(message)}</p>
    </article>
  )
})
