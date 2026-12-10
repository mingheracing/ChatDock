import { globalShortcut } from 'electron'
import type { ShortcutAction, ShortcutsStatus } from '../shared/types'

export interface ShortcutActions {
  /** Rende tutti gli overlay neri oppure trasparenti. */
  toggleAllOverlaysMode: () => void
  /** Mostra o nasconde tutti gli overlay. */
  toggleOverlay: () => void
  /** Mostra o nasconde un singolo overlay (1, 2 o 3). */
  toggleOverlayById: (id: number) => void
  /** Mostra o nasconde l'activity feed. */
  toggleActivity: () => void
  openSettings: () => void
}

const ACCELERATORS: Record<ShortcutAction, string> = {
  editMode: 'Control+Alt+E',
  toggleOverlay: 'Control+Alt+H',
  openSettings: 'Control+Alt+S',
  overlay1: 'Control+Alt+1',
  overlay2: 'Control+Alt+2',
  overlay3: 'Control+Alt+3',
  activity: 'Control+Alt+A'
}

export function emptyShortcutsStatus(): ShortcutsStatus {
  const status = {} as ShortcutsStatus
  for (const action of Object.keys(ACCELERATORS) as ShortcutAction[]) {
    status[action] = { action, accelerator: ACCELERATORS[action], registered: false }
  }
  return status
}

export class ShortcutManager {
  private status: ShortcutsStatus = emptyShortcutsStatus()

  constructor(private readonly actions: ShortcutActions) {}

  register(): ShortcutsStatus {
    this.unregister()

    const handlers: Record<ShortcutAction, () => void> = {
      editMode: this.actions.toggleAllOverlaysMode,
      toggleOverlay: this.actions.toggleOverlay,
      openSettings: this.actions.openSettings,
      overlay1: () => this.actions.toggleOverlayById(1),
      overlay2: () => this.actions.toggleOverlayById(2),
      overlay3: () => this.actions.toggleOverlayById(3),
      activity: this.actions.toggleActivity
    }

    for (const action of Object.keys(ACCELERATORS) as ShortcutAction[]) {
      let registered = false
      try {
        registered = globalShortcut.register(ACCELERATORS[action], handlers[action])
      } catch (error) {
        console.error(`Impossibile registrare la scorciatoia ${ACCELERATORS[action]}.`, error)
      }
      if (!registered) {
        console.warn(`Scorciatoia non disponibile: ${ACCELERATORS[action]}`)
      }
      this.status[action] = {
        action,
        accelerator: ACCELERATORS[action],
        registered
      }
    }

    return this.getStatus()
  }

  unregister(): void {
    globalShortcut.unregisterAll()
    this.status = emptyShortcutsStatus()
  }

  getStatus(): ShortcutsStatus {
    return JSON.parse(JSON.stringify(this.status)) as ShortcutsStatus
  }
}
