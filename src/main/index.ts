import { app, Menu } from 'electron'
import { rmSync } from 'node:fs'
import { join } from 'node:path'
import { APP_ID, APP_NAME, IPC } from '../shared/constants'
import type {
  AppSettings,
  OverlayAppearance,
  OverlayMode,
  Platform,
  SettingsChangedPayload,
  TikTokStatus,
  TwitchStatus,
  YouTubeStatus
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
import { YouTubeService } from './youtube/service'
import { TikTokService } from './tiktok/service'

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
  let youtube: YouTubeService | null = null
  let tiktok: TikTokService | null = null
  let isQuitting = false

  const fallbackTwitchStatus = (): TwitchStatus => ({
    state: 'disconnected',
    channel: null,
    live: false,
    message: null
  })

  const fallbackYouTubeStatus = (): YouTubeStatus => ({
    state: 'disconnected',
    channel: null,
    live: false,
    message: null
  })

  const fallbackTikTokStatus = (): TikTokStatus => ({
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
      overlayStates: windows.getOverlayStates(),
      shortcuts: shortcuts?.getStatus() ?? emptyShortcutsStatus(),
      twitch: twitch?.getStatus() ?? fallbackTwitchStatus(),
      youtube: youtube?.getStatus() ?? fallbackYouTubeStatus(),
      tiktok: tiktok?.getStatus() ?? fallbackTikTokStatus()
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
      windows.sendToOverlays(IPC.chatMessageRemoved, message.id)
    }
    if (enabled) {
      demo.start()
      twitch?.suspend()
      youtube?.suspend()
      tiktok?.suspend()
    } else {
      demo.stop()
      if (twitch?.getStatus().channel) {
        void twitch.start()
      } else {
        twitch?.clearDemoMessage()
      }
      if (youtube?.getStatus().channel) {
        void youtube.start()
      } else {
        youtube?.clearDemoMessage()
      }
      if (tiktok?.getStatus().channel) {
        void tiktok.start()
      } else {
        tiktok?.clearDemoMessage()
      }
    }
    notifySettingsChanged()
    tray?.refresh()
    return settings
  }

  const stopDemoMode = (): void => {
    if (!config.get().demoMode) {
      return
    }
    config.update({ demoMode: false })
    demo.stop()
    const removed = chatStore.clearDemo()
    for (const message of removed) {
      windows.sendToOverlays(IPC.chatMessageRemoved, message.id)
    }
    notifySettingsChanged()
    tray?.refresh()
  }

  const connectTwitch = async (): Promise<TwitchStatus> => {
    if (!twitch) {
      throw new Error('Applicazione non ancora pronta.')
    }
    stopDemoMode()
    const status = await twitch.connect()
    if (youtube?.getStatus().channel) {
      void youtube.start()
    }
    if (tiktok?.getStatus().channel) {
      void tiktok.start()
    }
    return status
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

  const connectYouTube = async (): Promise<YouTubeStatus> => {
    if (!youtube) {
      throw new Error('Applicazione non ancora pronta.')
    }
    stopDemoMode()
    const status = await youtube.connect()
    if (twitch?.getStatus().channel) {
      void twitch.start()
    }
    if (tiktok?.getStatus().channel) {
      void tiktok.start()
    }
    return status
  }

  const disconnectYouTube = async (): Promise<YouTubeStatus> => {
    if (!youtube) {
      throw new Error('Applicazione non ancora pronta.')
    }
    return youtube.disconnect()
  }

  const setYouTubeChannel = async (channel: string): Promise<YouTubeStatus> => {
    if (!youtube) {
      throw new Error('Applicazione non ancora pronta.')
    }
    const status = youtube.setChannel(channel)
    notifySettingsChanged()
    return status
  }

  const connectTikTok = async (): Promise<TikTokStatus> => {
    if (!tiktok) {
      throw new Error('Applicazione non ancora pronta.')
    }
    stopDemoMode()
    const status = await tiktok.connect()
    if (twitch?.getStatus().channel) {
      void twitch.start()
    }
    if (youtube?.getStatus().channel) {
      void youtube.start()
    }
    return status
  }

  const disconnectTikTok = async (): Promise<TikTokStatus> => {
    if (!tiktok) {
      throw new Error('Applicazione non ancora pronta.')
    }
    return tiktok.disconnect()
  }

  const setTikTokUsername = async (username: string): Promise<TikTokStatus> => {
    if (!tiktok) {
      throw new Error('Applicazione non ancora pronta.')
    }
    const status = tiktok.setChannel(username)
    notifySettingsChanged()
    return status
  }

  const setPlatformOverlay = (platform: Platform, overlayId: number): AppSettings => {
    if (!config || !windows) {
      throw new Error('Applicazione non ancora pronta.')
    }
    const settings = config.setPlatformOverlay(platform, overlayId)
    windows.syncOverlays()
    notifySettingsChanged()
    tray?.refresh()
    return settings
  }

  const setOverlayMode = (overlayId: number, mode: OverlayMode): AppSettings => {
    if (!windows) {
      throw new Error('Applicazione non ancora pronta.')
    }
    const settings = windows.setOverlayMode(overlayId, mode)
    notifySettingsChanged()
    tray?.refresh()
    return settings
  }

  const resetOverlayPosition = (overlayId: number): AppSettings => {
    if (!windows) {
      throw new Error('Applicazione non ancora pronta.')
    }
    const settings = windows.resetOverlayPosition(overlayId)
    notifySettingsChanged()
    return settings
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

  const setTwitchSharedChatIcons = (enabled: boolean): AppSettings => {
    if (!config) {
      throw new Error('Applicazione non ancora pronta.')
    }
    const settings = config.update({ twitchSharedChatIcons: enabled })
    notifySettingsChanged()
    return settings
  }

  const updateAppearance = (
    overlayId: number,
    patch: Partial<OverlayAppearance>
  ): AppSettings => {
    if (!config) {
      throw new Error('Applicazione non ancora pronta.')
    }
    const settings = config.updateOverlayAppearance(overlayId, patch)
    notifySettingsChanged()
    return settings
  }

  const quit = (): void => {
    isQuitting = true
    twitch?.shutdown()
    youtube?.shutdown()
    tiktok?.shutdown()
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
    youtube?.shutdown()
    tiktok?.shutdown()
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
          windows.sendToOverlays(IPC.chatMessage, message)
        }
      })

      twitch = new TwitchService(config, {
        onMessage: (message) => {
          if (chatStore.add(message)) {
            windows.sendToOverlays(IPC.chatMessage, message)
          }
        },
        onMessageUpdated: (message) => {
          if (chatStore.update(message)) {
            windows.sendToOverlays(IPC.chatMessageUpdated, message)
          }
        },
        onMessageRemoved: (messageId) => {
          if (chatStore.remove(messageId)) {
            windows.sendToOverlays(IPC.chatMessageRemoved, messageId)
          }
        },
        onPlatformClear: (platform) => {
          const removed = chatStore.clearPlatform(platform)
          for (const message of removed) {
            windows.sendToOverlays(IPC.chatMessageRemoved, message.id)
          }
        },
        onUserClear: (platform, authorId) => {
          const removed = chatStore.removeByAuthor(platform, authorId)
          for (const message of removed) {
            windows.sendToOverlays(IPC.chatMessageRemoved, message.id)
          }
        },
        onStatusChange: () => notifySettingsChanged()
      })

      youtube = new YouTubeService(config, {
        onMessage: (message) => {
          if (chatStore.add(message)) {
            windows.sendToOverlays(IPC.chatMessage, message)
          }
        },
        onMessageRemoved: (messageId) => {
          if (chatStore.remove(messageId)) {
            windows.sendToOverlays(IPC.chatMessageRemoved, messageId)
          }
        },
        onPlatformClear: (platform) => {
          const removed = chatStore.clearPlatform(platform)
          for (const message of removed) {
            windows.sendToOverlays(IPC.chatMessageRemoved, message.id)
          }
        },
        onUserClear: (platform, authorId, source) => {
          const removed = chatStore.removeByAuthor(platform, authorId, source)
          for (const message of removed) {
            windows.sendToOverlays(IPC.chatMessageRemoved, message.id)
          }
        },
        onStatusChange: () => notifySettingsChanged()
      })

      tiktok = new TikTokService(config, {
        onMessage: (message) => {
          if (chatStore.add(message)) {
            windows.sendToOverlays(IPC.chatMessage, message)
          }
        },
        onMessageRemoved: (messageId) => {
          if (chatStore.remove(messageId)) {
            windows.sendToOverlays(IPC.chatMessageRemoved, messageId)
          }
        },
        onPlatformClear: (platform) => {
          const removed = chatStore.clearPlatform(platform)
          for (const message of removed) {
            windows.sendToOverlays(IPC.chatMessageRemoved, message.id)
          }
        },
        onUserClear: (platform, authorId) => {
          const removed = chatStore.removeByAuthor(platform, authorId)
          for (const message of removed) {
            windows.sendToOverlays(IPC.chatMessageRemoved, message.id)
          }
        },
        onStatusChange: () => notifySettingsChanged()
      })

      shortcuts = new ShortcutManager({
        toggleAllOverlaysMode: () => {
          windows.toggleAllOverlayModes()
          notifySettingsChanged()
          tray?.refresh()
        },
        toggleOverlay: () => {
          windows.toggleOverlay()
          notifySettingsChanged()
          tray?.refresh()
        },
        toggleOverlayById: (id) => {
          windows.toggleOverlay(id)
          notifySettingsChanged()
          tray?.refresh()
        },
        openSettings: () => {
          windows.openSettings()
        }
      })
      shortcuts.register()

      tray = new TrayController({
        overlays: () =>
          config.get().overlays.map((slot) => ({
            id: slot.id,
            platforms: slot.platforms,
            visible: windows.isOverlayVisible(slot.id)
          })),
        toggleOverlay: (id) => {
          windows.toggleOverlay(id)
          notifySettingsChanged()
          tray?.refresh()
        },
        isWindowMode: () => windows.getOverlayMode() === 'window',
        toggleAllOverlayModes: () => {
          windows.toggleAllOverlayModes()
          notifySettingsChanged()
          tray?.refresh()
        },
        isDemoMode: () => config.get().demoMode,
        setDemoMode: (enabled) => {
          setDemoMode(enabled)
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
        youtube,
        tiktok,
        setDemoMode,
        setExcludeFromCapture,
        setTwitchSharedChatIcons,
        setPlatformOverlay,
        setOverlayMode,
        updateAppearance,
        resetOverlayPosition,
        setTwitchChannel,
        connectTwitch,
        disconnectTwitch,
        setYouTubeChannel,
        connectYouTube,
        disconnectYouTube,
        setTikTokUsername,
        connectTikTok,
        disconnectTikTok,
        notifySettingsChanged,
        quit
      })

      windows.syncOverlays()
      tray.create()

      if (config.get().demoMode) {
        demo.start()
      }

      if (process.env.SMOKE_TEST !== '1') {
        void twitch.start()
        void youtube.start()
        void tiktok.start()
      }

      void runSmokeTest(windows, shortcuts)
    })
    .catch((error) => {
      console.error('Avvio dell’app fallito.', error)
      app.quit()
    })
}
