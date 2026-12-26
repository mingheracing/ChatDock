import { app, Menu, nativeImage, Notification } from 'electron'
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { APP_ID, APP_NAME, IPC, LEGACY_APP_NAMES } from '../shared/constants'
import {
  DEFAULT_SHORTCUTS,
  SHORTCUT_ACTIONS,
  SHORTCUT_LABELS,
  normalizeAccelerator
} from '../shared/shortcuts'
import type {
  ActivityEvent,
  ActivitySettingsPatch,
  AppSettings,
  OverlayAppearance,
  OverlayMode,
  Platform,
  SettingsChangedPayload,
  ShortcutAction,
  ShortcutMap,
  ShortcutsStatus,
  TikTokStatus,
  TwitchStatus,
  UpdateState,
  YouTubeStatus
} from '../shared/types'
import { ActivityStore } from './activity-store'
import { ChatStore } from './chat-store'
import { ConfigStore } from './config'
import { DemoService } from './demo'
import { initLogging } from './diagnostics'
import { registerIpc } from './ipc'
import { resourcePath } from './paths'
import { applySecurityPolicies, hardenWebContents } from './security'
import { emptyShortcutsStatus, ShortcutManager } from './shortcuts'
import { runSmokeTest } from './smoke'
import { TrayController } from './tray'
import { TwitchService } from './twitch/service'
import { UpdateManager } from './updater'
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

/**
 * Cambiando nome all'app cambia anche la cartella dati. Al primo avvio con il
 * nuovo nome copiamo la configurazione della vecchia cartella, così canali,
 * posizioni e aspetto restano come li aveva lasciati l'utente.
 */
function migrateLegacyUserData(): void {
  const target = app.getPath('userData')
  const targetConfig = join(target, 'config.json')
  if (existsSync(targetConfig)) {
    return
  }

  for (const legacyName of LEGACY_APP_NAMES) {
    const legacyConfig = join(app.getPath('appData'), legacyName, 'config.json')
    if (!existsSync(legacyConfig)) {
      continue
    }
    try {
      mkdirSync(target, { recursive: true })
      cpSync(legacyConfig, targetConfig)
      console.log(`Configurazione importata da ${legacyConfig}`)
    } catch (error) {
      console.warn('Impossibile importare la configurazione precedente.', error)
    }
    return
  }
}

// Con il test automatico non importiamo nulla: deve partire dai valori
// predefiniti, altrimenti misura la configurazione reale dell'utente.
if (process.env.SMOKE_TEST !== '1') {
  migrateLegacyUserData()
}

// Log locale (solo sul PC dell'utente): da qui in poi console.log/warn/error
// finiscono anche in `%APPDATA%\ChatDock\logs\chatdock.log`, senza segreti.
initLogging()

const gotSingleInstanceLock = app.requestSingleInstanceLock()

if (!gotSingleInstanceLock) {
  app.quit()
} else {
  let config: ConfigStore
  let chatStore: ChatStore
  let activityStore: ActivityStore
  let demo: DemoService
  let windows: WindowManager
  let shortcuts: ShortcutManager
  let tray: TrayController
  let updater: UpdateManager
  let notifiedUpdateVersion: string | null = null
  let lastUpdateKey = ''
  let installTimer: ReturnType<typeof setTimeout> | null = null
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
    const popups = windows.getPopupStates()
    const payload: SettingsChangedPayload = {
      settings: config.get(),
      overlayStates: windows.getOverlayStates(),
      overlayPopups: popups.overlays,
      activityPopups: popups.activities,
      activityStates: windows.getActivityStates(),
      shortcuts: shortcuts?.getStatus() ?? emptyShortcutsStatus(),
      twitch: twitch?.getStatus() ?? fallbackTwitchStatus(),
      youtube: youtube?.getStatus() ?? fallbackYouTubeStatus(),
      tiktok: tiktok?.getStatus() ?? fallbackTikTokStatus()
    }
    windows.sendToAll(IPC.settingsChanged, payload)
  }

  /**
   * Avviso di Windows quando un aggiornamento è pronto: cliccandolo si aprono
   * le impostazioni sulla sezione Informazioni, dove c'è il pulsante che
   * riavvia l'app e installa la nuova versione.
   */
  const showUpdateReadyNotification = (state: UpdateState): void => {
    if (!app.isPackaged || process.env.SMOKE_TEST === '1') {
      return
    }
    if (!Notification.isSupported()) {
      return
    }
    const version = state.version ?? 'nuova'
    const notification = new Notification({
      title: 'ChatDock: aggiornamento disponibile',
      body: `La versione ${version} è disponibile. Apri ChatDock e scegli se installarla.`,
      icon: nativeImage.createFromPath(resourcePath('icon.png'))
    })
    notification.on('click', () => {
      windows.openSettings('about')
    })
    notification.show()
  }

  const handleActivity = (event: ActivityEvent): void => {
    if (!activityStore || !windows) {
      return
    }
    if (activityStore.add(event)) {
      windows.sendToActivities(IPC.activityEvent, event)
    }
  }

  /** Svuota il feed e avvisa tutte le finestre del feed. */
  const clearActivity = (): void => {
    if (!activityStore || !windows) {
      return
    }
    activityStore.clear()
    windows.sendToActivities(IPC.activityClear)
    notifySettingsChanged()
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
    clearActivity()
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
    clearActivity()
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

  const setActivityEnabled = (enabled: boolean): AppSettings => {
    if (!config || !windows) {
      throw new Error('Applicazione non ancora pronta.')
    }
    const settings = config.setActivityEnabled(enabled)
    windows.syncActivities()
    if (enabled) {
      windows.showActivity()
    } else {
      clearActivity()
    }
    notifySettingsChanged()
    tray?.refresh()
    return settings
  }

  const setActivityPlatform = (platform: Platform, activityId: number): AppSettings => {
    if (!config || !windows) {
      throw new Error('Applicazione non ancora pronta.')
    }
    const settings = config.setActivityPlatform(platform, activityId)
    windows.syncActivities()
    notifySettingsChanged()
    tray?.refresh()
    return settings
  }

  const updateActivitySettings = (
    activityId: number,
    patch: ActivitySettingsPatch
  ): AppSettings => {
    if (!config) {
      throw new Error('Applicazione non ancora pronta.')
    }
    const settings = config.updateActivity(activityId, patch)
    notifySettingsChanged()
    return settings
  }

  const setActivityMode = (activityId: number, mode: OverlayMode): AppSettings => {
    if (!windows) {
      throw new Error('Applicazione non ancora pronta.')
    }
    const settings = windows.setActivityMode(activityId, mode)
    notifySettingsChanged()
    tray?.refresh()
    return settings
  }

  const resetActivityPosition = (activityId: number): AppSettings => {
    if (!windows) {
      throw new Error('Applicazione non ancora pronta.')
    }
    const settings = windows.resetActivityPosition(activityId)
    notifySettingsChanged()
    return settings
  }

  const toggleActivity = (activityId?: number): boolean => {
    if (!windows) {
      throw new Error('Applicazione non ancora pronta.')
    }
    const visible = windows.toggleActivity(activityId)
    notifySettingsChanged()
    tray?.refresh()
    return visible
  }

  const togglePopupWindow = (overlayId?: number): boolean => {
    if (!windows) {
      throw new Error('Applicazione non ancora pronta.')
    }
    const visible = windows.togglePopup(overlayId)
    notifySettingsChanged()
    tray?.refresh()
    return visible
  }

  const toggleActivityPopup = (activityId?: number): boolean => {
    if (!windows) {
      throw new Error('Applicazione non ancora pronta.')
    }
    const visible = windows.toggleActivityPopup(activityId)
    notifySettingsChanged()
    tray?.refresh()
    return visible
  }

  /** Il tasto Finestra apre tutto se non c'è nulla, altrimenti nasconde tutto. */
  const toggleAllPopups = (): void => {
    if (!windows) {
      throw new Error('Applicazione non ancora pronta.')
    }
    windows.toggleAllPopups()
    notifySettingsChanged()
    tray?.refresh()
  }

  const setShortcut = (action: ShortcutAction, accelerator: string): ShortcutsStatus => {
    if (!shortcuts || !config) {
      throw new Error('Applicazione non ancora pronta.')
    }
    const normalized = normalizeAccelerator(accelerator)
    if (!normalized) {
      throw new Error('Scorciatoia non valida: tieni premuto almeno Ctrl, Alt o Shift e premi un tasto.')
    }
    const current = shortcuts.getAccelerators()
    for (const other of SHORTCUT_ACTIONS) {
      if (other === action) {
        continue
      }
      if (current[other].toLowerCase() === normalized.toLowerCase()) {
        throw new Error(`Questa combinazione è già usata per “${SHORTCUT_LABELS[other]}”.`)
      }
    }

    const next: ShortcutMap = { ...current, [action]: normalized }
    const status = shortcuts.apply(next)
    if (!status[action].registered) {
      shortcuts.apply(current)
      throw new Error(
        'La combinazione non è disponibile: forse è usata da un altro programma. Provane un’altra.'
      )
    }
    config.update({ shortcuts: next })
    notifySettingsChanged()
    return status
  }

  const resetShortcuts = (): ShortcutsStatus => {
    if (!shortcuts || !config) {
      throw new Error('Applicazione non ancora pronta.')
    }
    const status = shortcuts.apply(DEFAULT_SHORTCUTS)
    config.update({ shortcuts: { ...DEFAULT_SHORTCUTS } })
    notifySettingsChanged()
    return status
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

  const setStartTransparent = (enabled: boolean): AppSettings => {
    if (!config) {
      throw new Error('Applicazione non ancora pronta.')
    }
    const settings = config.update({ startTransparent: enabled })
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
    updater?.stop()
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
    updater?.stop()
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
      activityStore = new ActivityStore()
      windows = new WindowManager(
        config,
        () => notifySettingsChanged(),
        // Chiusura del popup di aggiornamento: se l'app era ferma in attesa
        // all'avvio, prosegue con overlay e connessioni.
        () => finishStartup()
      )
      updater = new UpdateManager((state) => {
        windows.sendToAll(IPC.updateState, state)
        const key = `${state.phase}:${state.version ?? ''}`
        if (key !== lastUpdateKey) {
          lastUpdateKey = key
          tray?.refresh()
        }
        if (
          state.phase === 'available' &&
          state.version &&
          state.version !== notifiedUpdateVersion
        ) {
          // Nuova versione trovata: si chiede se installarla, oggi stesso.
          notifiedUpdateVersion = state.version
          showUpdateReadyNotification(state)
          windows.showUpdatePrompt()
        }
        if (state.phase === 'downloaded' && state.canInstall) {
          // L'utente ha già risposto "sì": il download è finito, si installa e
          // l'app riparte aggiornata da sola.
          if (!installTimer) {
            installTimer = setTimeout(() => {
              installTimer = null
              updater?.install()
            }, 1_200)
          }
        }
      })
      demo = new DemoService(
        (message) => {
          if (chatStore.add(message)) {
            windows.sendToOverlays(IPC.chatMessage, message)
          }
        },
        handleActivity
      )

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
        onActivity: handleActivity,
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
        onActivity: handleActivity,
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
        onActivity: handleActivity,
        onStatusChange: () => notifySettingsChanged()
      })

      shortcuts = new ShortcutManager({
        toggleAllOverlaysMode: () => {
          windows.toggleAllOverlayModes()
          notifySettingsChanged()
          tray?.refresh()
        },
        togglePopupWindow: () => {
          toggleAllPopups()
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
        toggleActivity: () => {
          toggleActivity()
        },
        openSettings: () => {
          windows.openSettings()
        }
      }, config.get().shortcuts)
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
        isPopupVisible: () =>
          windows.isPopupVisible() || windows.isActivityPopupVisible(),
        togglePopup: () => {
          toggleAllPopups()
        },
        isActivityEnabled: () => config.get().activity.enabled,
        activities: () =>
          config.get().activity.activities.map((slot) => ({
            id: slot.id,
            platforms: slot.platforms,
            visible: windows.isActivityVisible(slot.id)
          })),
        toggleActivity: (id) => {
          toggleActivity(id)
        },
        isDemoMode: () => config.get().demoMode,
        setDemoMode: (enabled) => {
          setDemoMode(enabled)
        },
        isExcludeFromCapture: () => config.get().excludeFromCapture,
        setExcludeFromCapture: (enabled) => {
          setExcludeFromCapture(enabled)
        },
        shortcut: (action) =>
          shortcuts?.getAccelerators()[action] ?? DEFAULT_SHORTCUTS[action],
        openSettings: (section) => {
          windows.openSettings(section)
        },
        showUpdatePrompt: () => {
          windows.showUpdatePrompt()
        },
        openOnboarding: () => {
          windows.showOnboarding()
        },
        pendingUpdateVersion: () => {
          const state = updater?.getState()
          return state && (state.phase === 'available' || state.phase === 'downloaded')
            ? state.version
            : null
        },
        quit
      })

      registerIpc({
        config,
        chatStore,
        activityStore,
        windows,
        shortcuts,
        twitch,
        youtube,
        tiktok,
        setDemoMode,
        setExcludeFromCapture,
        setTwitchSharedChatIcons,
        setStartTransparent,
        setPlatformOverlay,
        setOverlayMode,
        updateAppearance,
        resetOverlayPosition,
        setActivityEnabled,
        setActivityPlatform,
        updateActivitySettings,
        setActivityMode,
        resetActivityPosition,
        toggleActivity,
        togglePopupWindow,
        toggleActivityPopup,
        setTwitchChannel,
        connectTwitch,
        disconnectTwitch,
        setYouTubeChannel,
        connectYouTube,
        disconnectYouTube,
        setTikTokUsername,
        connectTikTok,
        disconnectTikTok,
        getUpdateState: () => updater.getState(),
        checkForUpdates: () => updater.check(),
        installUpdate: () => updater.install(),
        downloadUpdate: () => updater.download(),
        hideUpdatePrompt: () => windows.hideUpdatePrompt(),
        openOnboarding: () => {
          windows.showOnboarding()
        },
        completeOnboarding: () => {
          config.setOnboardingDone(true)
          notifySettingsChanged()
          windows.closeOnboarding()
          tray?.refresh()
        },
        setShortcut,
        resetShortcuts,
        notifySettingsChanged,
        quit
      })

      // La tray c'è subito: permette di uscire anche mentre l'app controlla
      // gli aggiornamenti prima di mostrare overlay e impostazioni.
      tray.create()
      updater.start()

      let startupDone = false

      /**
       * Mostra le finestre e avvia le connessioni. Viene chiamato subito se
       * non ci sono aggiornamenti, oppure dopo la risposta al popup.
       */
      function finishStartup(): void {
        if (startupDone) {
          return
        }
        startupDone = true

        if (config.get().startTransparent) {
          config.applyStartupTransparency()
        }
        windows.syncOverlays()
        windows.syncActivities()
        tray?.refresh()

        if (config.get().demoMode) {
          demo.start()
        }

        if (process.env.SMOKE_TEST !== '1') {
          void twitch?.start()
          void youtube?.start()
          void tiktok?.start()
          // Prima volta: guida in pochi passaggi, dopo che l'overlay si è aperto.
          if (!config.get().onboardingDone) {
            setTimeout(() => windows?.showOnboarding(), 1200)
          }
        }

        void runSmokeTest(windows, shortcuts, config)
      }

      /**
       * Controllo degli aggiornamenti all'apertura: se c'è una versione nuova
       * compare un popup al centro e l'app aspetta la risposta; altrimenti
       * prosegue subito. Dopo 6 secondi si prosegue comunque, così una rete
       * lenta non blocca l'avvio.
       */
      const startupUpdate = async (): Promise<void> => {
        let revealed = false
        const revealTimer = setTimeout(() => {
          revealed = true
          windows.showUpdatePrompt()
        }, 500)

        const state = await updater.checkAtStartup(6000)
        clearTimeout(revealTimer)

        if (state.phase === 'available' && state.version) {
          if (!revealed) {
            windows.showUpdatePrompt()
          }
          // `finishStartup` parte quando l'utente sceglie "Non ora" o chiude
          // il popup; con "Installa" l'app si chiude e riparte aggiornata.
          return
        }

        if (windows.hasUpdatePrompt()) {
          windows.hideUpdatePrompt()
        } else {
          finishStartup()
        }
      }

      void startupUpdate()
    })
    .catch((error) => {
      console.error('Avvio dell’app fallito.', error)
      app.quit()
    })
}
