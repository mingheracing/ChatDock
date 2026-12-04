import { app, Menu } from 'electron'
import { rmSync } from 'node:fs'
import { join } from 'node:path'
import { APP_ID, APP_NAME, IPC } from '../shared/constants'
import type {
  AppSettings,
  OverlayAppearance,
  SettingsChangedPayload,
  TwitchStatus
} from '../shared/types'
import { ChatStore } from './chat-store'
import { ConfigStore } from './config'
import { DemoService } from './demo'
import { registerIpc } from './ipc'
import { applySecurityPolicies, hardenWebContents } from './security'
import { emptyShortcutsStatus, ShortcutManager } from './shortcuts'
import { runSmokeTest } from './smoke'
import { TrayController } from './tray'
import { TwitchService } from './twitch/service'
import { WindowManager } from './windows'

app.setName(APP_NAME)
app.setAppUserModelId(APP_ID)
Menu.setApplicationMenu(null)

// Il test automatico usa una cartella dati separata, così non tocca le
// impostazioni reali dell'utente e parte sempre dai valori predefiniti.
if (process.env.SMOKE_TEST === '1') {
  const smokeUserData = join(
    process.env.TEMP ?? app.getPath('temp'),
    'streamchat-smoke-userdata'
  )
  try {
    rmSync(smokeUserData, { recursive: true, force: true })
  } catch (error) {
    console.warn('Impossibile pulire la cartella dati del test.', error)
  }
  app.setPath('userData', smokeUserData)
}

const gotSingleInstanceLock = app.requestSingleInstanceLock()

if (!gotSingleInstanceLock) {
  app.quit()
} else {
  let config: ConfigStore
  let chatStore: ChatStore
  let demo: DemoService
  let windows: WindowManager
  let shortcuts: ShortcutManager
  let tray: TrayController
  let twitch: TwitchService | null = null
  let isQuitting = false

  const fallbackTwitchStatus = (): TwitchStatus => ({
    state: 'disconnected',
    channel: null,
    live: false,
    message: null
  })

  const notifySettingsChanged = (): void => {
    if (!config || !windows) {
      return
    }
    const payload: SettingsChangedPayload = {
      settings: config.get(),
      overlayVisible: windows.isOverlayVisible(),
      editMode: windows.getEditMode(),
      shortcuts: shortcuts?.getStatus() ?? emptyShortcutsStatus(),
      twitch: twitch?.getStatus() ?? fallbackTwitchStatus()
    }
    windows.sendToAll(IPC.settingsChanged, payload)
  }

  const setDemoMode = (enabled: boolean): AppSettings => {
    if (!config || !chatStore || !demo || !windows) {
      throw new Error('Applicazione non ancora pronta.')
    }

    const settings = config.update({ demoMode: enabled })
    const removed = chatStore.clearDemo()
    for (const message of removed) {
      windows.sendToOverlay(IPC.chatMessageRemoved, message.id)
    }
    if (enabled) {
      demo.start()
      twitch?.suspend()
    } else {
      demo.stop()
      if (twitch?.getStatus().channel) {
        void twitch.start()
      } else {
        twitch?.clearDemoMessage()
      }
    }
    notifySettingsChanged()
    tray?.refresh()
    return settings
  }

  const connectTwitch = async (): Promise<TwitchStatus> => {
    if (!twitch) {
      throw new Error('Applicazione non ancora pronta.')
    }
    if (config.get().demoMode) {
      config.update({ demoMode: false })
      demo.stop()
      const removed = chatStore.clearDemo()
      for (const message of removed) {
        windows.sendToOverlay(IPC.chatMessageRemoved, message.id)
      }
      notifySettingsChanged()
      tray?.refresh()
    }
    return twitch.connect()
  }

  const disconnectTwitch = async (): Promise<TwitchStatus> => {
    if (!twitch) {
      throw new Error('Applicazione non ancora pronta.')
    }
    return twitch.disconnect()
  }

  const setTwitchChannel = async (channel: string): Promise<TwitchStatus> => {
    if (!twitch) {
      throw new Error('Applicazione non ancora pronta.')
    }
    const status = twitch.setChannel(channel)
    notifySettingsChanged()
    return status
  }

  const setEditMode = (enabled: boolean): boolean => {
    if (!windows) {
      throw new Error('Applicazione non ancora pronta.')
    }
    const next = windows.setEditMode(enabled)
    notifySettingsChanged()
    tray?.refresh()
    return next
  }

  const setExcludeFromCapture = (enabled: boolean): AppSettings => {
    if (!config || !windows) {
      throw new Error('Applicazione non ancora pronta.')
    }
    const settings = config.update({ excludeFromCapture: enabled })
    windows.applyContentProtection()
    notifySettingsChanged()
    tray?.refresh()
    return settings
  }

  const updateAppearance = (patch: Partial<OverlayAppearance>): AppSettings => {
    if (!config) {
      throw new Error('Applicazione non ancora pronta.')
    }
    const settings = config.updateAppearance(patch)
    notifySettingsChanged()
    return settings
  }

  const quit = (): void => {
    isQuitting = true
    twitch?.shutdown()
    demo?.stop()
    shortcuts?.unregister()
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
    twitch?.shutdown()
    demo?.stop()
    shortcuts?.unregister()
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
      windows = new WindowManager(config, () => notifySettingsChanged())
      demo = new DemoService((message) => {
        if (chatStore.add(message)) {
          windows.sendToOverlay(IPC.chatMessage, message)
        }
      })

      twitch = new TwitchService(config, {
        onMessage: (message) => {
          if (chatStore.add(message)) {
            windows.sendToOverlay(IPC.chatMessage, message)
          }
        },
        onMessageRemoved: (messageId) => {
          if (chatStore.remove(messageId)) {
            windows.sendToOverlay(IPC.chatMessageRemoved, messageId)
          }
        },
        onPlatformClear: (platform) => {
          const removed = chatStore.clearPlatform(platform)
          for (const message of removed) {
            windows.sendToOverlay(IPC.chatMessageRemoved, message.id)
          }
        },
        onUserClear: (platform, authorId) => {
          const removed = chatStore.removeByAuthor(platform, authorId)
          for (const message of removed) {
            windows.sendToOverlay(IPC.chatMessageRemoved, message.id)
          }
        },
        onStatusChange: () => notifySettingsChanged()
      })

      shortcuts = new ShortcutManager({
        toggleEditMode: () => {
          setEditMode(!windows.getEditMode())
        },
        toggleOverlay: () => {
          windows.toggleOverlay()
          notifySettingsChanged()
        },
        openSettings: () => {
          windows.openSettings()
        }
      })
      shortcuts.register()

      tray = new TrayController({
        toggleOverlay: () => {
          windows.toggleOverlay()
          notifySettingsChanged()
        },
        isDemoMode: () => config.get().demoMode,
        setDemoMode: (enabled) => {
          setDemoMode(enabled)
        },
        isEditMode: () => windows.getEditMode(),
        setEditMode: (enabled) => {
          setEditMode(enabled)
        },
        isExcludeFromCapture: () => config.get().excludeFromCapture,
        setExcludeFromCapture: (enabled) => {
          setExcludeFromCapture(enabled)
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
        shortcuts,
        twitch,
        setDemoMode,
        setEditMode,
        setExcludeFromCapture,
        updateAppearance,
        setTwitchChannel,
        connectTwitch,
        disconnectTwitch,
        notifySettingsChanged,
        quit
      })

      windows.createOverlay()
      tray.create()

      if (config.get().demoMode) {
        demo.start()
      }

      if (process.env.SMOKE_TEST !== '1') {
        void twitch.start()
      }

      void runSmokeTest(windows, shortcuts)
    })
    .catch((error) => {
      console.error('Avvio dell’app fallito.', error)
      app.quit()
    })
}
