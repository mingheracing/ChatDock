import type { CSSProperties } from 'react'
import { PLATFORM_META } from '../../../shared/constants'
import type { ChatMessage } from '../../../shared/types'

const timeFormatter = new Intl.DateTimeFormat('it-IT', {
  hour: '2-digit',
  minute: '2-digit'
})

export function MessageItem({ message }: { message: ChatMessage }): React.JSX.Element {
  const meta = PLATFORM_META[message.platform]

  return (
    <article
      className="message"
      data-message-id={message.id}
      data-timestamp={message.timestamp}
      style={{ '--platform-color': meta.color } as CSSProperties}
    >
      <div className="message-rail" />
      <div className="avatar" style={{ backgroundColor: message.author.color }}>
        {message.author.avatarInitial}
      </div>
      <div className="message-body">
        <div className="message-meta">
          <span className="platform-tag">{meta.short}</span>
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
        <p className="message-text">{message.text}</p>
      </div>
    </article>
  )
}
