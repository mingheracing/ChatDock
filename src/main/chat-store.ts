import type { ChatMessage } from '../shared/types'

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

  getAll(): ChatMessage[] {
    return [...this.messages]
  }

  clear(): void {
    this.messages = []
    this.ids.clear()
  }
}
