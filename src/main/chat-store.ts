import type { ChatMessage, Platform } from '../shared/types'

export class ChatStore {
  private messages: ChatMessage[] = []
  private readonly ids = new Set<string>()
  private readonly maxMessages = 100

  add(message: ChatMessage): boolean {
    if (this.ids.has(message.id)) {
      return false
    }

    this.messages.push(message)
    this.ids.add(message.id)

    while (this.messages.length > this.maxMessages) {
      const removed = this.messages.shift()
      if (removed) {
        this.ids.delete(removed.id)
      }
    }

    return true
  }

  remove(id: string): ChatMessage | null {
    const index = this.messages.findIndex((message) => message.id === id)
    if (index === -1) {
      return null
    }
    const [removed] = this.messages.splice(index, 1)
    this.ids.delete(removed.id)
    return removed
  }

  /** Sostituisce un messaggio già presente, per esempio quando arriva la foto del canale. */
  update(message: ChatMessage): boolean {
    const index = this.messages.findIndex((item) => item.id === message.id)
    if (index === -1) {
      return false
    }
    this.messages[index] = message
    return true
  }

  removeByAuthor(platform: Platform, authorId: string, source?: string): ChatMessage[] {
    return this.removeWhere(
      (message) =>
        message.platform === platform &&
        message.author.id === authorId &&
        (source === undefined || message.source === source)
    )
  }

  clearPlatform(platform: Platform): ChatMessage[] {
    return this.removeWhere((message) => message.platform === platform)
  }

  clearDemo(): ChatMessage[] {
    return this.removeWhere((message) => message.id.startsWith('demo-'))
  }

  getAll(): ChatMessage[] {
    return [...this.messages]
  }

  clear(): ChatMessage[] {
    const removed = this.messages
    this.messages = []
    this.ids.clear()
    return removed
  }

  private removeWhere(predicate: (message: ChatMessage) => boolean): ChatMessage[] {
    const removed: ChatMessage[] = []
    this.messages = this.messages.filter((message) => {
      if (!predicate(message)) {
        return true
      }
      removed.push(message)
      this.ids.delete(message.id)
      return false
    })
    return removed
  }
}
