import { Menu, Tray, nativeImage } from 'electron'
import type { MenuItemConstructorOptions } from 'electron'
import { APP_FULL_NAME, PLATFORM_META } from '../shared/constants'
import { formatAccelerator } from '../shared/shortcuts'
import type { Platform, ShortcutAction } from '../shared/types'
import { resourcePath } from './paths'

export interface TrayOverlayInfo {
  id: number
  platforms: Platform[]
  visible: boolean
}

export interface TrayActivityInfo {
  id: number
  platforms: Platform[]
  visible: boolean
}

export interface TrayActions {
  overlays: () => TrayOverlayInfo[]
  toggleOverlay: (id?: number) => void
  isWindowMode: () => boolean
  toggleAllOverlayModes: () => void
  isPopupVisible: () => boolean
  togglePopup: () => void
  activities: () => TrayActivityInfo[]
  isActivityEnabled: () => boolean
  toggleActivity: (id?: number) => void
  isDemoMode: () => boolean
  setDemoMode: (enabled: boolean) => void
  isExcludeFromCapture: () => boolean
  setExcludeFromCapture: (enabled: boolean) => void
  shortcut: (action: ShortcutAction) => string
  openSettings: (section?: string) => void
  openOnboarding: () => void
  showUpdatePrompt: () => void
  pendingUpdateVersion: () => string | null
  quit: () => void
}

export class TrayController {
  private tray: Tray | null = null

  constructor(private readonly actions: TrayActions) {}

  create(): void {
    const iconPath = resourcePath('tray.png')
    const image = nativeImage.createFromPath(iconPath)
    if (image.isEmpty()) {
      console.error('Icona tray non trovata:', iconPath)
    }

    this.tray = new Tray(image)
    this.tray.setToolTip(APP_FULL_NAME)
    this.tray.setIgnoreDoubleClickEvents(true)
    this.tray.on('click', () => this.actions.toggleOverlay())
    this.refresh()
  }

  refresh(): void {
    if (!this.tray) {
      return
    }

    const hint = (action: ShortcutAction): string =>
      `  (${formatAccelerator(this.actions.shortcut(action))})`

    const overlayItems: MenuItemConstructorOptions[] = this.actions
      .overlays()
      .filter((overlay) => overlay.platforms.length > 0)
      .map((overlay) => ({
        label: `Overlay ${overlay.id} · ${overlay.platforms
          .map((platform) => PLATFORM_META[platform].label)
          .join(' + ')}`,
        type: 'checkbox',
        checked: overlay.visible,
        click: () => this.actions.toggleOverlay(overlay.id)
      }))

    const activityItems: MenuItemConstructorOptions[] = this.actions
      .activities()
      .filter((activity) => activity.platforms.length > 0)
      .map((activity) => ({
        label: `Feed attività ${activity.id} · ${activity.platforms
          .map((platform) => PLATFORM_META[platform].label)
          .join(' + ')}`,
        type: 'checkbox',
        checked: activity.visible,
        click: () => this.actions.toggleActivity(activity.id)
      }))

    const pendingUpdate = this.actions.pendingUpdateVersion()
    this.tray.setToolTip(
      pendingUpdate
        ? `${APP_FULL_NAME} — aggiornamento ${pendingUpdate} disponibile`
        : APP_FULL_NAME
    )

    const menu = Menu.buildFromTemplate([
      {
        label: `Mostra/Nascondi tutti gli overlay${hint('toggleOverlay')}`,
        click: () => this.actions.toggleOverlay()
      },
      ...(pendingUpdate
        ? [
            { type: 'separator' } as MenuItemConstructorOptions,
            {
              label: `Aggiornamento ${pendingUpdate} disponibile · Installa…`,
              click: () => this.actions.showUpdatePrompt()
            }
          ]
        : []),
      ...(overlayItems.length > 0
        ? [{ type: 'separator' } as MenuItemConstructorOptions, ...overlayItems]
        : []),
      { type: 'separator' },
      {
        label: `Finestra${hint('window')}`,
        type: 'checkbox',
        checked: this.actions.isPopupVisible(),
        click: () => this.actions.togglePopup()
      },
      {
        label: `Edit Mode (tutto)${hint('editMode')}`,
        type: 'checkbox',
        checked: this.actions.isWindowMode(),
        click: () => this.actions.toggleAllOverlayModes()
      },
      {
        label: `Feed attività${hint('activity')}`,
        type: 'checkbox',
        checked: this.actions.activities().some((activity) => activity.visible),
        enabled: this.actions.isActivityEnabled(),
        click: () => this.actions.toggleActivity()
      },
      ...(this.actions.isActivityEnabled() && activityItems.length > 0
        ? activityItems
        : []),
      {
        label: 'Nascondi dalla cattura schermo',
        type: 'checkbox',
        checked: this.actions.isExcludeFromCapture(),
        click: (item) => this.actions.setExcludeFromCapture(item.checked)
      },
      {
        label: 'Modalità demo',
        type: 'checkbox',
        checked: this.actions.isDemoMode(),
        click: (item) => this.actions.setDemoMode(item.checked)
      },
      { type: 'separator' },
      {
        label: `Impostazioni…${hint('openSettings')}`,
        click: () => this.actions.openSettings()
      },
      {
        label: 'Guida al primo avvio…',
        click: () => this.actions.openOnboarding()
      },
      { type: 'separator' },
      {
        label: 'Esci',
        click: () => this.actions.quit()
      }
    ])

    this.tray.setContextMenu(menu)
  }

  destroy(): void {
    this.tray?.destroy()
    this.tray = null
  }
}
