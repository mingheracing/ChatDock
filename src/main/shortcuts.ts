import { globalShortcut } from 'electron'
import { DEFAULT_SHORTCUTS, SHORTCUT_ACTIONS } from '../shared/shortcuts'
import type { ShortcutAction, ShortcutMap, ShortcutsStatus } from '../shared/types'

export interface ShortcutActions {
  /** Entra o esce da Edit Mode per chat e feed. */
  toggleAllOverlaysMode: () => void
  /** Mostra o nasconde la Finestra normale della chat. */
  togglePopupWindow: () => void
  /** Mostra o nasconde tutti gli overlay. */
  toggleOverlay: () => void
  /** Mostra o nasconde un singolo overlay (1, 2 o 3). */
  toggleOverlayById: (id: number) => void
  /** Mostra o nasconde il feed attività. */
  toggleActivity: () => void
  openSettings: () => void
}

export function emptyShortcutsStatus(): ShortcutsStatus {
  const status = {} as ShortcutsStatus
  for (const action of SHORTCUT_ACTIONS) {
    status[action] = { action, accelerator: DEFAULT_SHORTCUTS[action], registered: false }
  }
  return status
}

export class ShortcutManager {
  private map: ShortcutMap
  private status: ShortcutsStatus = emptyShortcutsStatus()

  constructor(
    private readonly actions: ShortcutActions,
    initial: ShortcutMap = DEFAULT_SHORTCUTS
  ) {
    this.map = { ...DEFAULT_SHORTCUTS, ...initial }
  }

  register(): ShortcutsStatus {
    this.unregister()

    const handlers: Record<ShortcutAction, () => void> = {
      editMode: this.actions.toggleAllOverlaysMode,
      window: this.actions.togglePopupWindow,
      toggleOverlay: this.actions.toggleOverlay,
      openSettings: this.actions.openSettings,
      overlay1: () => this.actions.toggleOverlayById(1),
      overlay2: () => this.actions.toggleOverlayById(2),
      overlay3: () => this.actions.toggleOverlayById(3),
      activity: this.actions.toggleActivity
    }

    for (const action of SHORTCUT_ACTIONS) {
      const accelerator = this.map[action]
      let registered = false
      try {
        registered = globalShortcut.register(accelerator, handlers[action])
      } catch (error) {
        console.error(`Impossibile registrare la scorciatoia ${accelerator}.`, error)
      }
      if (!registered) {
        console.warn(`Scorciatoia non disponibile: ${accelerator}`)
      }
      this.status[action] = {
        action,
        accelerator,
        registered
      }
    }

    return this.getStatus()
  }

  /** Prova un nuovo insieme di scorciatoie senza salvare nulla. */
  apply(next: ShortcutMap): ShortcutsStatus {
    this.map = { ...DEFAULT_SHORTCUTS, ...next }
    return this.register()
  }

  getAccelerators(): ShortcutMap {
    return { ...this.map }
  }

  unregister(): void {
    globalShortcut.unregisterAll()
    this.status = emptyShortcutsStatus()
  }

  getStatus(): ShortcutsStatus {
    return JSON.parse(JSON.stringify(this.status)) as ShortcutsStatus
  }
}
