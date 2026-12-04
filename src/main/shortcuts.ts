import { globalShortcut } from 'electron'
import type { ShortcutAction, ShortcutsStatus } from '../shared/types'

export interface ShortcutActions {
  toggleEditMode: () => void
  toggleOverlay: () => void
  openSettings: () => void
}

const ACCELERATORS: Record<ShortcutAction, string> = {
  editMode: 'Control+Alt+E',
  toggleOverlay: 'Control+Alt+H',
  openSettings: 'Control+Alt+S'
}

export function emptyShortcutsStatus(): ShortcutsStatus {
  return {
    editMode: { action: 'editMode', accelerator: ACCELERATORS.editMode, registered: false },
    toggleOverlay: {
      action: 'toggleOverlay',
      accelerator: ACCELERATORS.toggleOverlay,
      registered: false
    },
    openSettings: {
      action: 'openSettings',
      accelerator: ACCELERATORS.openSettings,
      registered: false
    }
  }
}

export class ShortcutManager {
  private status: ShortcutsStatus = emptyShortcutsStatus()

  constructor(private readonly actions: ShortcutActions) {}

  register(): ShortcutsStatus {
    this.unregister()

    const handlers: Record<ShortcutAction, () => void> = {
      editMode: this.actions.toggleEditMode,
      toggleOverlay: this.actions.toggleOverlay,
      openSettings: this.actions.openSettings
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
