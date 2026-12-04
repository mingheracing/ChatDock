import { Menu, Tray, nativeImage } from 'electron'
import { resourcePath } from './paths'

export interface TrayActions {
  toggleOverlay: () => void
  isDemoMode: () => boolean
  setDemoMode: (enabled: boolean) => void
  isEditMode: () => boolean
  setEditMode: (enabled: boolean) => void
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

    const menu = Menu.buildFromTemplate([
      {
        label: 'Mostra/Nascondi overlay  (Ctrl+Alt+H)',
        click: () => this.actions.toggleOverlay()
      },
      {
        label: 'Modalità modifica  (Ctrl+Alt+E)',
        type: 'checkbox',
        checked: this.actions.isEditMode(),
        click: (item) => this.actions.setEditMode(item.checked)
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
