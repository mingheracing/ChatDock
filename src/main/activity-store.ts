import type { ActivityEvent } from '../shared/types'

/**
 * Tiene in memoria gli eventi più recenti dell'activity feed. Non c'è alcuno
 * storico su disco: alla chiusura dell'app gli eventi spariscono.
 */
export class ActivityStore {
  private events: ActivityEvent[] = []
  private readonly ids = new Set<string>()
  private readonly maxEvents = 100

  add(event: ActivityEvent): boolean {
    if (this.ids.has(event.id)) {
      return false
    }

    this.events.push(event)
    this.ids.add(event.id)

    while (this.events.length > this.maxEvents) {
      const removed = this.events.shift()
      if (removed) {
        this.ids.delete(removed.id)
      }
    }

    return true
  }

  /** Toglie solo gli eventi della demo, come per i messaggi finti. */
  clearDemo(): ActivityEvent[] {
    const removed: ActivityEvent[] = []
    this.events = this.events.filter((event) => {
      if (!event.id.startsWith('demo-')) {
        return true
      }
      removed.push(event)
      this.ids.delete(event.id)
      return false
    })
    return removed
  }

  getAll(): ActivityEvent[] {
    return [...this.events]
  }

  clear(): ActivityEvent[] {
    const removed = this.events
    this.events = []
    this.ids.clear()
    return removed
  }
}
