import { app, Menu } from 'electron'
import { APP_ID, APP_NAME, IPC } from '../shared/constants'
import type { AppSettings, SettingsChangedPayload } from '../shared/types'
import { ChatStore } from './chat-store'
import { ConfigStore } from './config'
import { DemoService } from './demo'
import { registerIpc } from './ipc'
import { applySecurityPolicies, hardenWebContents } from './security'
import { runSmokeTest } from './smoke'
import { TrayController } from './tray'
import { WindowManager } from './windows'

app.setName(APP_NAME)
app.setAppUserModelId(APP_ID)
Menu.setApplicationMenu(null)

const gotSingleInstanceLock = app.requestSingleInstanceLock()

if (!gotSingleInstanceLock) {
  app.quit()
} else {
  let config: ConfigStore
  let chatStore: ChatStore
  let demo: DemoService
  let windows: WindowManager
  let tray: TrayController
  let isQuitting = false

  const notifySettingsChanged = (): void => {
    if (!config || !windows) {
      return
    }
    const settings = config.get()
    const payload: SettingsChangedPayload = {
      demoMode: settings.demoMode,
      startWithWindows: settings.startWithWindows,
      overlayVisible: windows.isOverlayVisible()
    }
    windows.sendToAll(IPC.settingsChanged, payload)
  }

  const setDemoMode = (enabled: boolean): AppSettings => {
    if (!config || !chatStore || !demo || !windows) {
      throw new Error('Applicazione non ancora pronta.')
    }

    const settings = config.update({ demoMode: enabled })
    if (enabled) {
      chatStore.clear()
      windows.sendClear()
      demo.start()
    } else {
      demo.stop()
      chatStore.clear()
      windows.sendClear()
    }
    notifySettingsChanged()
    tray?.refresh()
    return settings
  }

  const quit = (): void => {
    isQuitting = true
    demo?.stop()
    tray?.destroy()
    if (windows) {
      windows.quit()
    } else {
      app.quit()
    }
  }

  app.on('second-instance', () => {
    windows?.showOverlay()
    notifySettingsChanged()
  })

  app.on('activate', () => {
    windows?.showOverlay()
    notifySettingsChanged()
  })

  app.on('window-all-closed', () => {
    // App nella tray: non uscire quando l'overlay viene nascosto o chiuso.
  })

  app.on('before-quit', () => {
    isQuitting = true
    windows?.markQuitting()
    demo?.stop()
    tray?.destroy()
  })

  app.on('web-contents-created', (_event, contents) => {
    hardenWebContents(contents)
  })

  app
    .whenReady()
    .then(() => {
      applySecurityPolicies()

      config = new ConfigStore()
      chatStore = new ChatStore()
      windows = new WindowManager(config)
      demo = new DemoService((message) => {
        if (chatStore.add(message)) {
          windows.sendToOverlay(IPC.chatMessage, message)
        }
      })

      tray = new TrayController({
        toggleOverlay: () => {
          windows.toggleOverlay()
          notifySettingsChanged()
        },
        isDemoMode: () => config.get().demoMode,
        setDemoMode: (enabled) => {
          setDemoMode(enabled)
        },
        openSettings: () => {
          windows.openSettings()
        },
        quit
      })

      registerIpc({
        config,
        chatStore,
        windows,
        setDemoMode,
        notifySettingsChanged,
        quit
      })

      windows.createOverlay()
      tray.create()

      if (config.get().demoMode) {
        demo.start()
      }

      void runSmokeTest(windows)
    })
    .catch((error) => {
      console.error('Avvio dell’app fallito.', error)
      app.quit()
    })
}
