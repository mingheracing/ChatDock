import { Menu, Tray, nativeImage } from 'electron'
import type { MenuItemConstructorOptions } from 'electron'
import { PLATFORM_META } from '../shared/constants'
import type { Platform } from '../shared/types'
import { resourcePath } from './paths'

export interface TrayOverlayInfo {
  id: number
  platforms: Platform[]
  visible: boolean
}

export interface TrayActions {
  overlays: () => TrayOverlayInfo[]
  toggleOverlay: (id?: number) => void
  isWindowMode: () => boolean
  toggleAllOverlayModes: () => void
  isActivityEnabled: () => boolean
  isActivityVisible: () => boolean
  toggleActivity: () => void
  isDemoMode: () => boolean
  setDemoMode: (enabled: boolean) => void
  isExcludeFromCapture: () => boolean
  setExcludeFromCapture: (enabled: boolean) => void
  openSettings: () => void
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
    this.tray.setToolTip('Chat Unificata — StreamChat Overlay')
    this.tray.setIgnoreDoubleClickEvents(true)
    this.tray.on('click', () => this.actions.toggleOverlay())
    this.refresh()
  }

  refresh(): void {
    if (!this.tray) {
      return
    }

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

    const menu = Menu.buildFromTemplate([
      {
        label: 'Mostra/Nascondi tutti gli overlay  (Ctrl+Alt+H)',
        click: () => this.actions.toggleOverlay()
      },
      ...(overlayItems.length > 0
        ? [{ type: 'separator' } as MenuItemConstructorOptions, ...overlayItems]
        : []),
      { type: 'separator' },
      {
        label: 'Finestra nera (tutti)  (Ctrl+Alt+E)',
        type: 'checkbox',
        checked: this.actions.isWindowMode(),
        click: () => this.actions.toggleAllOverlayModes()
      },
      {
        label: 'Activity feed  (Ctrl+Alt+A)',
        type: 'checkbox',
        checked: this.actions.isActivityEnabled() && this.actions.isActivityVisible(),
        enabled: this.actions.isActivityEnabled(),
        click: () => this.actions.toggleActivity()
      },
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
        label: 'Impostazioni…  (Ctrl+Alt+S)',
        click: () => this.actions.openSettings()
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
