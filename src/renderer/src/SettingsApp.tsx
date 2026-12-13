import { useEffect, useRef, useState } from 'react'
import type {
  ActivityKind,
  AppInfo,
  AppLanguage,
  AppSettings,
  AppTheme,
  OverlayAppearance,
  OverlayRuntimeState,
  Platform,
  ShortcutAction,
  ShortcutsStatus,
  TikTokStatus,
  TwitchStatus,
  UpdateState,
  YouTubeStatus
} from '../../shared/types'
import {
  ActivityIcon,
  ChatIcon,
  EditIcon,
  EyeIcon,
  EyeOffIcon,
  FolderIcon,
  InfoIcon,
  KeyboardIcon,
  LinkIcon,
  MonitorIcon,
  MoonIcon,
  PaletteIcon,
  ResetIcon,
  SlidersIcon,
  SunIcon
} from './components/Icons'
import { MAX_YOUTUBE_SOURCES, youtubeChannelLabel } from '../../shared/youtube-channel'
import { normalizeTikTokUsername } from '../../shared/tiktok-username'
import { ACTIVITY_KIND_META, APP_FULL_NAME, APP_NAME, PLATFORM_META } from '../../shared/constants'
import { PlatformIcon } from './components/PlatformIcon'
import { Toggle } from './components/Toggle'

const DEFAULT_APPEARANCE: OverlayAppearance = {
  backgroundOpacity: 45,
  fontSize: 16,
  messageDurationSeconds: 60
}

const DEFAULT_ACTIVITY_APPEARANCE: OverlayAppearance = {
  backgroundOpacity: 45,
  fontSize: 16,
  messageDurationSeconds: 20
}

const SHORTCUT_LABELS: Record<ShortcutAction, string> = {
  editMode: 'Finestra nera o trasparente (tutto)',
  toggleOverlay: 'Mostra/nascondi tutti gli overlay',
  overlay1: 'Mostra/nascondi Overlay 1',
  overlay2: 'Mostra/nascondi Overlay 2',
  overlay3: 'Mostra/nascondi Overlay 3',
  activity: 'Mostra/nascondi feed attività',
  openSettings: 'Apri impostazioni'
}

const ACTIVITY_KINDS: ActivityKind[] = ['sub', 'resub', 'subgift', 'raid', 'bits']

type SectionId =
  | 'links'
  | 'chats'
  | 'appearance'
  | 'activity'
  | 'shortcuts'
  | 'general'
  | 'about'

interface SectionMeta {
  id: SectionId
  label: string
  title: string
  description: string
  Icon: typeof LinkIcon
}

const SECTIONS: SectionMeta[] = [
  {
    id: 'links',
    label: 'Collegamenti',
    title: 'Collegamenti',
    description:
      'Collega Twitch, YouTube e TikTok con il solo nome del canale. Nessun login e nessuna password: l’app legge la chat pubblica in sola lettura.',
    Icon: LinkIcon
  },
  {
    id: 'chats',
    label: 'Chat',
    title: 'Chat e finestre',
    description:
      'Scegli se tenere le tre chat insieme in una finestra oppure dividerle. Ogni finestra ricorda posizione, dimensione e aspetto.',
    Icon: ChatIcon
  },
  {
    id: 'appearance',
    label: 'Aspetto',
    title: 'Aspetto',
    description:
      'Opacità, dimensione del testo e durata dei messaggi, con un’anteprima dal vivo. Le modifiche si applicano subito all’overlay.',
    Icon: PaletteIcon
  },
  {
    id: 'activity',
    label: 'Feed attività',
    title: 'Feed attività',
    description:
      'Una finestra separata con abbonamenti, rinnovi, regali, raid e bit di Twitch.',
    Icon: ActivityIcon
  },
  {
    id: 'shortcuts',
    label: 'Scorciatoie',
    title: 'Scorciatoie',
    description:
      'Funzionano anche quando l’overlay è nascosto o un’altra applicazione è in primo piano.',
    Icon: KeyboardIcon
  },
  {
    id: 'general',
    label: 'Generali',
    title: 'Generali',
    description: 'Avvio con Windows, modalità demo, cattura schermo e preferenze dell’app.',
    Icon: SlidersIcon
  },
  {
    id: 'about',
    label: 'Informazioni',
    title: 'Informazioni',
    description: 'Versione, dati salvati e dove trovarli.',
    Icon: InfoIcon
  }
]

/**
 * Le voci della barra laterale sono raggruppate per uso: prima il lavoro
 * quotidiano, poi la personalizzazione, infine il sistema (in fondo).
 */
const SIDEBAR_GROUPS: { label: string; ids: SectionId[] }[] = [
  { label: 'Area operativa', ids: ['links', 'chats', 'activity'] },
  { label: 'Personalizzazione', ids: ['appearance', 'shortcuts'] },
  { label: 'Sistema', ids: ['general', 'about'] }
]

const THEME_OPTIONS: { value: AppTheme; label: string; Icon: typeof SunIcon }[] = [
  { value: 'dark', label: 'Scuro', Icon: MoonIcon },
  { value: 'light', label: 'Chiaro', Icon: SunIcon },
  { value: 'system', label: 'Come Windows', Icon: MonitorIcon }
]

function formatAccelerator(accelerator: string): string {
  return accelerator.replace('Control', 'Ctrl').split('+').join(' + ')
}

/** Sezione iniziale: di solito Collegamenti, ma un avviso può chiedere Informazioni. */
function initialSection(): SectionId {
  const requested = new URLSearchParams(window.location.search).get('section')
  const found = SECTIONS.find((item) => item.id === requested)
  return found ? found.id : 'links'
}

interface RangeFieldProps {
  label: string
  value: number
  min: number
  max: number
  step: number
  unit: string
  disabled?: boolean
  onChange: (value: number) => void
}

function RangeField({
  label,
  value,
  min,
  max,
  step,
  unit,
  disabled = false,
  onChange
}: RangeFieldProps): React.JSX.Element {
  return (
    <label className="range-field">
      <span className="range-head">
        <span>{label}</span>
        <span className="range-value">
          {value}
          {unit}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  )
}

function StatusPill({ state, text }: { state: string; text: string }): React.JSX.Element {
  return (
    <span className={`status-pill is-${state}`}>
      <span className="status-dot" />
      {text}
    </span>
  )
}

function updateStatusPill(state: UpdateState | null): { tone: string; text: string } {
  switch (state?.phase) {
    case 'idle':
      return { tone: 'connected', text: 'Pronto' }
    case 'checking':
      return { tone: 'connecting', text: 'Controllo…' }
    case 'available':
      return { tone: 'connecting', text: 'Da installare' }
    case 'downloading':
      return { tone: 'connecting', text: `${state.percent}%` }
    case 'downloaded':
      return { tone: 'connected', text: 'Installazione' }
    case 'up-to-date':
      return { tone: 'connected', text: 'Aggiornato' }
    case 'error':
      return { tone: 'error', text: 'Non riuscito' }
    default:
      return { tone: 'disconnected', text: 'Non attivi' }
  }
}

export function SettingsApp(): React.JSX.Element {
  const [settings, setSettings] = useState<AppSettings | null>(null)
  const [info, setInfo] = useState<AppInfo | null>(null)
  const [overlayStates, setOverlayStates] = useState<OverlayRuntimeState[]>([])
  const [activityVisible, setActivityVisible] = useState(false)
  const [appearanceOverlayId, setAppearanceOverlayId] = useState(1)
  const [activeSection, setActiveSection] = useState<SectionId>(() => initialSection())
  const [shortcuts, setShortcuts] = useState<ShortcutsStatus | null>(null)
  const [twitch, setTwitch] = useState<TwitchStatus | null>(null)
  const [twitchBusy, setTwitchBusy] = useState(false)
  const [channelDraft, setChannelDraft] = useState('')
  const [channelDirty, setChannelDirty] = useState(false)
  const [youtube, setYouTube] = useState<YouTubeStatus | null>(null)
  const [youtubeBusy, setYoutubeBusy] = useState(false)
  const [youtubeDraft, setYoutubeDraft] = useState('')
  const [youtubeDirty, setYoutubeDirty] = useState(false)
  const [tiktok, setTikTok] = useState<TikTokStatus | null>(null)
  const [tiktokBusy, setTiktokBusy] = useState(false)
  const [tiktokDraft, setTiktokDraft] = useState('')
  const [tiktokDirty, setTiktokDirty] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [update, setUpdate] = useState<UpdateState | null>(null)
  const [updateBusy, setUpdateBusy] = useState(false)
  const pendingAppearance = useRef<Map<number, Partial<OverlayAppearance>>>(new Map())
  const appearanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pendingActivityAppearance = useRef<Partial<OverlayAppearance>>({})
  const activityAppearanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    document.title = `Impostazioni - ${APP_NAME}`
    let mounted = true

    void (async () => {
      try {
        const [
          loadedSettings,
          loadedInfo,
          loadedStates,
          loadedShortcuts,
          loadedTwitch,
          loadedYouTube,
          loadedTikTok,
          loadedActivityVisible,
          loadedUpdate
        ] = await Promise.all([
          window.api.getSettings(),
          window.api.getAppInfo(),
          window.api.getOverlayStates(),
          window.api.getShortcuts(),
          window.api.getTwitchStatus(),
          window.api.getYouTubeStatus(),
          window.api.getTikTokStatus(),
          window.api.isActivityVisible(),
          window.api.getUpdateState()
        ])
        if (!mounted) {
          return
        }
        setSettings(loadedSettings)
        setInfo(loadedInfo)
        setOverlayStates(loadedStates)
        setShortcuts(loadedShortcuts)
        setTwitch(loadedTwitch)
        setYouTube(loadedYouTube)
        setTikTok(loadedTikTok)
        setActivityVisible(loadedActivityVisible)
        setUpdate(loadedUpdate)
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : String(loadError))
      }
    })()

    const offSettings = window.api.onSettingsChanged((payload) => {
      setSettings(payload.settings)
      setOverlayStates(payload.overlayStates)
      setActivityVisible(payload.activityVisible)
      setShortcuts(payload.shortcuts)
      setTwitch(payload.twitch)
      setYouTube(payload.youtube)
      setTikTok(payload.tiktok)
    })

    const offUpdate = window.api.onUpdateState((state) => {
      setUpdate(state)
    })

    return () => {
      mounted = false
      offSettings()
      offUpdate()
      if (appearanceTimer.current) {
        clearTimeout(appearanceTimer.current)
        appearanceTimer.current = null
      }
      if (activityAppearanceTimer.current) {
        clearTimeout(activityAppearanceTimer.current)
        activityAppearanceTimer.current = null
      }
    }
  }, [])

  // Tema delle finestre dell'app: scuro, chiaro oppure come Windows.
  useEffect(() => {
    const theme = settings?.theme ?? 'dark'
    const media = window.matchMedia('(prefers-color-scheme: light)')
    const apply = (): void => {
      const effective = theme === 'system' ? (media.matches ? 'light' : 'dark') : theme
      document.documentElement.dataset.theme = effective
    }
    apply()
    if (theme !== 'system') {
      return
    }
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [settings?.theme])

  useEffect(() => {
    if (!channelDirty) {
      setChannelDraft(settings?.twitchChannel ?? '')
    }
  }, [settings?.twitchChannel, channelDirty])
  useEffect(() => {
    if (!youtubeDirty) {
      setYoutubeDraft(settings?.youtubeChannel ?? '')
    }
  }, [settings?.youtubeChannel, youtubeDirty])

  useEffect(() => {
    if (!tiktokDirty) {
      setTiktokDraft(settings?.tiktokUsername ?? '')
    }
  }, [settings?.tiktokUsername, tiktokDirty])

  // Quando l'overlay scelto per l'aspetto diventa vuoto, passa al primo attivo.
  useEffect(() => {
    if (!settings) {
      return
    }
    const active = settings.overlays.filter((slot) => slot.platforms.length > 0)
    if (active.length > 0 && !active.some((slot) => slot.id === appearanceOverlayId)) {
      setAppearanceOverlayId(active[0].id)
    }
  }, [settings, appearanceOverlayId])

  const updateSettings = async (action: () => Promise<AppSettings>): Promise<void> => {
    setBusy(true)
    setError(null)
    try {
      setSettings(await action())
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : String(updateError))
    } finally {
      setBusy(false)
    }
  }

  const toggleOverlay = async (overlayId?: number): Promise<void> => {
    setBusy(true)
    setError(null)
    try {
      await window.api.toggleOverlay(overlayId)
      setOverlayStates(await window.api.getOverlayStates())
    } catch (toggleError) {
      setError(toggleError instanceof Error ? toggleError.message : String(toggleError))
    } finally {
      setBusy(false)
    }
  }

  const changeOverlayMode = async (overlayId: number, windowMode: boolean): Promise<void> => {
    setBusy(true)
    setError(null)
    try {
      setSettings(await window.api.setOverlayMode(overlayId, windowMode ? 'window' : 'transparent'))
      setOverlayStates(await window.api.getOverlayStates())
    } catch (modeError) {
      setError(modeError instanceof Error ? modeError.message : String(modeError))
    } finally {
      setBusy(false)
    }
  }

  const assignPlatform = async (platform: Platform, overlayId: number): Promise<void> => {
    await updateSettings(() => window.api.setPlatformOverlay(platform, overlayId))
    setOverlayStates(await window.api.getOverlayStates())
  }

  const changeAppearance = (overlayId: number, patch: Partial<OverlayAppearance>): void => {
    setSettings((current) =>
      current
        ? {
            ...current,
            overlays: current.overlays.map((slot) =>
              slot.id === overlayId
                ? { ...slot, appearance: { ...slot.appearance, ...patch } }
                : slot
            )
          }
        : current
    )
    const previous = pendingAppearance.current.get(overlayId) ?? {}
    pendingAppearance.current.set(overlayId, { ...previous, ...patch })

    if (appearanceTimer.current) {
      clearTimeout(appearanceTimer.current)
    }
    appearanceTimer.current = setTimeout(() => {
      const entries = [...pendingAppearance.current.entries()]
      pendingAppearance.current.clear()
      appearanceTimer.current = null
      for (const [id, pending] of entries) {
        void window.api
          .updateAppearance(id, pending)
          .then((next) => {
            setSettings(next)
            setError(null)
          })
          .catch((updateError: unknown) => {
            setError(updateError instanceof Error ? updateError.message : String(updateError))
          })
      }
    }, 160)
  }

  const resetAppearance = async (overlayId: number): Promise<void> => {
    await updateSettings(() => window.api.updateAppearance(overlayId, DEFAULT_APPEARANCE))
  }

  const resetPosition = async (overlayId: number): Promise<void> => {
    await updateSettings(async () => {
      const next = await window.api.resetOverlayPosition(overlayId)
      setOverlayStates(await window.api.getOverlayStates())
      return next
    })
  }

  const setActivityEnabled = async (enabled: boolean): Promise<void> => {
    await updateSettings(async () => {
      const next = await window.api.setActivityEnabled(enabled)
      setActivityVisible(await window.api.isActivityVisible())
      return next
    })
  }

  const toggleActivityVisible = async (): Promise<void> => {
    setBusy(true)
    setError(null)
    try {
      await window.api.toggleActivity()
      setActivityVisible(await window.api.isActivityVisible())
    } catch (toggleError) {
      setError(toggleError instanceof Error ? toggleError.message : String(toggleError))
    } finally {
      setBusy(false)
    }
  }

  const changeActivityMode = async (windowMode: boolean): Promise<void> => {
    await updateSettings(() => window.api.setActivityMode(windowMode ? 'window' : 'transparent'))
    setActivityVisible(await window.api.isActivityVisible())
  }

  const resetActivityPosition = async (): Promise<void> => {
    await updateSettings(() => window.api.resetActivityPosition())
    setActivityVisible(await window.api.isActivityVisible())
  }

  const toggleActivityKind = async (kind: ActivityKind): Promise<void> => {
    const enabled = settings?.activity.events[kind] ?? true
    await updateSettings(() => window.api.updateActivitySettings({ events: { [kind]: !enabled } }))
  }

  const setActivityMaxEvents = async (value: number): Promise<void> => {
    await updateSettings(() => window.api.updateActivitySettings({ maxEvents: value }))
  }

  const changeActivityAppearance = (patch: Partial<OverlayAppearance>): void => {
    setSettings((current) =>
      current
        ? {
            ...current,
            activity: {
              ...current.activity,
              appearance: { ...current.activity.appearance, ...patch }
            }
          }
        : current
    )
    pendingActivityAppearance.current = { ...pendingActivityAppearance.current, ...patch }

    if (activityAppearanceTimer.current) {
      clearTimeout(activityAppearanceTimer.current)
    }
    activityAppearanceTimer.current = setTimeout(() => {
      const pending = pendingActivityAppearance.current
      pendingActivityAppearance.current = {}
      activityAppearanceTimer.current = null
      if (Object.keys(pending).length === 0) {
        return
      }
      void window.api
        .updateActivitySettings({ appearance: pending })
        .then((next) => {
          setSettings(next)
          setError(null)
        })
        .catch((updateError: unknown) => {
          setError(updateError instanceof Error ? updateError.message : String(updateError))
        })
    }, 160)
  }

  const resetActivityAppearance = async (): Promise<void> => {
    await updateSettings(() =>
      window.api.updateActivitySettings({ appearance: DEFAULT_ACTIVITY_APPEARANCE })
    )
  }

  const openDataFolder = async (): Promise<void> => {
    setError(null)
    try {
      await window.api.openDataFolder()
    } catch (openError) {
      setError(openError instanceof Error ? openError.message : String(openError))
    }
  }

  const connectTwitchAccount = async (): Promise<void> => {
    setTwitchBusy(true)
    setError(null)
    try {
      setTwitch(await window.api.setTwitchChannel(channelDraft.trim()))
      const status = await window.api.connectTwitch()
      setTwitch(status)
      setSettings(await window.api.getSettings())
      setChannelDirty(false)
      setChannelDraft(status.channel ?? '')
    } catch (connectError) {
      setError(connectError instanceof Error ? connectError.message : String(connectError))
    } finally {
      setTwitchBusy(false)
    }
  }

  const disconnectTwitchAccount = async (): Promise<void> => {
    setTwitchBusy(true)
    setError(null)
    try {
      setTwitch(await window.api.disconnectTwitch())
    } catch (disconnectError) {
      setError(
        disconnectError instanceof Error ? disconnectError.message : String(disconnectError)
      )
    } finally {
      setTwitchBusy(false)
    }
  }

  const connectYouTubeAccount = async (): Promise<void> => {
    setYoutubeBusy(true)
    setError(null)
    try {
      setYouTube(await window.api.setYouTubeChannel(youtubeDraft.trim()))
      const status = await window.api.connectYouTube()
      setYouTube(status)
      setSettings(await window.api.getSettings())
      setYoutubeDirty(false)
      setYoutubeDraft(status.channel ?? '')
    } catch (connectError) {
      setError(connectError instanceof Error ? connectError.message : String(connectError))
    } finally {
      setYoutubeBusy(false)
    }
  }

  const disconnectYouTubeAccount = async (): Promise<void> => {
    setYoutubeBusy(true)
    setError(null)
    try {
      setYouTube(await window.api.disconnectYouTube())
    } catch (disconnectError) {
      setError(
        disconnectError instanceof Error ? disconnectError.message : String(disconnectError)
      )
    } finally {
      setYoutubeBusy(false)
    }
  }

  const connectTikTokAccount = async (): Promise<void> => {
    setTiktokBusy(true)
    setError(null)
    try {
      setTikTok(await window.api.setTikTokUsername(tiktokDraft.trim()))
      const status = await window.api.connectTikTok()
      setTikTok(status)
      setSettings(await window.api.getSettings())
      setTiktokDirty(false)
      setTiktokDraft(status.channel ?? '')
    } catch (connectError) {
      setError(connectError instanceof Error ? connectError.message : String(connectError))
    } finally {
      setTiktokBusy(false)
    }
  }

  const disconnectTikTokAccount = async (): Promise<void> => {
    setTiktokBusy(true)
    setError(null)
    try {
      setTikTok(await window.api.disconnectTikTok())
    } catch (disconnectError) {
      setError(
        disconnectError instanceof Error ? disconnectError.message : String(disconnectError)
      )
    } finally {
      setTiktokBusy(false)
    }
  }

  const changeTheme = async (theme: AppTheme): Promise<void> => {
    await updateSettings(() => window.api.setTheme(theme))
  }

  const changeLanguage = async (language: AppLanguage): Promise<void> => {
    await updateSettings(() => window.api.setLanguage(language))
  }

  const checkUpdates = async (): Promise<void> => {
    setUpdateBusy(true)
    setError(null)
    try {
      setUpdate(await window.api.checkForUpdates())
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : String(updateError))
    } finally {
      setUpdateBusy(false)
    }
  }

  const installUpdate = (): void => {
    void window.api.installUpdate()
  }

  const downloadUpdate = (): void => {
    setUpdateBusy(true)
    void window.api.downloadUpdate().finally(() => setUpdateBusy(false))
  }

  // Due disposizioni rapide: tutte le chat insieme oppure una per finestra.
  const applyPreset = async (mode: 'together' | 'separate'): Promise<void> => {
    setBusy(true)
    setError(null)
    try {
      if (mode === 'together') {
        for (const platform of ['twitch', 'youtube', 'tiktok'] as Platform[]) {
          await window.api.setPlatformOverlay(platform, 1)
        }
      } else {
        await window.api.setPlatformOverlay('twitch', 1)
        await window.api.setPlatformOverlay('youtube', 2)
        await window.api.setPlatformOverlay('tiktok', 3)
      }
      setSettings(await window.api.getSettings())
      setOverlayStates(await window.api.getOverlayStates())
    } catch (presetError) {
      setError(presetError instanceof Error ? presetError.message : String(presetError))
    } finally {
      setBusy(false)
    }
  }

  if (!settings || !info) {
    return <div className="settings-loading">Caricamento impostazioni…</div>
  }

  const twitchState = twitch?.state ?? 'disconnected'
  const twitchConnected = twitchState === 'connected'
  const twitchConnecting = twitchState === 'connecting'
  const canConnectTwitch = channelDraft.trim().length > 0
  let twitchStatusText = 'Caricamento…'
  if (twitch) {
    if (twitch.state === 'connected') {
      twitchStatusText = `twitch.tv/${twitch.channel ?? ''}${twitch.live ? ' · Live' : ' · Offline'}`
    } else if (twitch.state === 'connecting') {
      twitchStatusText = 'Connessione…'
    } else if (twitch.state === 'error') {
      twitchStatusText = 'Collegamento non riuscito'
    } else {
      twitchStatusText = twitch.channel ? 'Non collegato' : 'Nessun canale'
    }
  }

  const youtubeState = youtube?.state ?? 'disconnected'
  const youtubeConnected = youtubeState === 'connected'
  const youtubeConnecting = youtubeState === 'connecting'
  const canConnectYouTube = youtubeDraft.trim().length > 0
  const youtubeSources = (youtube?.channel ?? '').split('\n').filter(Boolean)
  let youtubeStatusText = 'Caricamento…'
  if (youtube) {
    if (youtube.state === 'connected') {
      const label =
        youtubeSources.length > 1
          ? `${youtubeSources.length} dirette`
          : youtubeChannelLabel(youtubeSources[0] ?? 'YouTube')
      youtubeStatusText = `${label}${youtube.live ? ' · Live' : ' · Offline'}`
    } else if (youtube.state === 'connecting') {
      youtubeStatusText = 'Connessione…'
    } else if (youtube.state === 'error') {
      youtubeStatusText = 'Collegamento non riuscito'
    } else {
      youtubeStatusText = youtubeSources.length > 0 ? 'Non collegato' : 'Nessun canale'
    }
  }

  const tiktokState = tiktok?.state ?? 'disconnected'
  const tiktokConnected = tiktokState === 'connected'
  const tiktokConnecting = tiktokState === 'connecting'
  const tiktokValid = normalizeTikTokUsername(tiktokDraft) !== ''
  const canConnectTikTok = tiktokDraft.trim().length > 0
  let tiktokStatusText = 'Caricamento…'
  if (tiktok) {
    if (tiktok.state === 'connected') {
      tiktokStatusText = `@${tiktok.channel ?? ''}${tiktok.live ? ' · Live' : ' · Offline'}`
    } else if (tiktok.state === 'connecting') {
      tiktokStatusText = 'Connessione…'
    } else if (tiktok.state === 'error') {
      tiktokStatusText = 'Collegamento non riuscito'
    } else {
      tiktokStatusText = tiktok.channel ? 'Non collegato' : 'Nessun canale'
    }
  }

  const overlayVisible = overlayStates.some((state) => state.visible)
  const activeOverlays = settings.overlays.filter((slot) => slot.platforms.length > 0)
  const appearanceSlot =
    activeOverlays.find((slot) => slot.id === appearanceOverlayId) ??
    activeOverlays[0] ??
    settings.overlays[0]

  const overlayIdFor = (platform: Platform): number =>
    settings.overlays.find((slot) => slot.platforms.includes(platform))?.id ?? 1

  const assignmentField = (platform: Platform): React.JSX.Element => (
    <div className="setting-row">
      <div className="setting-row-text">
        <div className="setting-title">{PLATFORM_META[platform].label}</div>
        <p className="setting-note">
          Scegli in quale finestra far comparire questa chat.
        </p>
      </div>
      <select
        className="select-input"
        aria-label={`Overlay della chat ${PLATFORM_META[platform].label}`}
        value={overlayIdFor(platform)}
        disabled={busy}
        onChange={(event) => {
          void assignPlatform(platform, Number(event.target.value))
        }}
      >
        {settings.overlays.map((slot) => (
          <option key={slot.id} value={slot.id}>
            Overlay {slot.id}
          </option>
        ))}
      </select>
    </div>
  )

  const section = SECTIONS.find((item) => item.id === activeSection) ?? SECTIONS[0]
  const arrangementTogether =
    (settings.overlays.find((slot) => slot.id === 1)?.platforms.length ?? 0) === 3
  const arrangementSeparate =
    activeOverlays.length === 3 && activeOverlays.every((slot) => slot.platforms.length === 1)
  const updatePill = updateStatusPill(update)

  return (
    <div className="settings-app">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <span className="sidebar-mark" aria-hidden="true" />
          <span>
            <strong>{APP_NAME}</strong>
            <small>MultiChat Overlay</small>
          </span>
        </div>

        <nav className="sidebar-nav" aria-label="Sezioni delle impostazioni">
          {SIDEBAR_GROUPS.map((group) => (
            <div className="nav-group" key={group.label}>
              <span className="nav-group-label">{group.label}</span>
              {group.ids.map((id) => {
                const item = SECTIONS.find((entry) => entry.id === id)
                if (!item) {
                  return null
                }
                const { label, Icon } = item
                return (
                  <button
                    key={id}
                    type="button"
                    className={`nav-item${activeSection === id ? ' is-active' : ''}`}
                    aria-current={activeSection === id ? 'page' : undefined}
                    onClick={() => setActiveSection(id)}
                  >
                    <Icon />
                    <span>{label}</span>
                  </button>
                )
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-foot">
          <span className="version-pill">v{info.version}</span>
          <span className="sidebar-foot-note">
            {info.isPackaged ? 'App installata' : 'Sviluppo'}
          </span>
        </div>
      </aside>

      <main className="settings-main">
        <div className="settings-page">
          <header className="page-head">
            <h1>{section.title}</h1>
            <p>{section.description}</p>
          </header>

          {error ? (
            <div className="alert" role="alert">
              {error}
            </div>
          ) : null}

          {activeSection === 'links' ? (
            <>
              <section className="panel">
                <div className="panel-head">
                  <div className="panel-title">
                    <PlatformIcon
                      platform="twitch"
                      className="twitch-logo"
                      role="img"
                      aria-label="Twitch"
                    />
                    <h2>Twitch</h2>
                  </div>
                  <StatusPill state={twitchState} text={twitchStatusText} />
                </div>
                <div className="field">
                  <div className="input-row">
                    <input
                      id="twitch-channel"
                      className="text-input"
                      type="text"
                      value={channelDraft}
                      placeholder="iltuocanale"
                      aria-label="Canale Twitch"
                      spellCheck={false}
                      autoComplete="off"
                      disabled={twitchBusy}
                      onChange={(event) => {
                        setChannelDraft(event.target.value)
                        setChannelDirty(true)
                      }}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' && canConnectTwitch && !twitchBusy) {
                          void connectTwitchAccount()
                        }
                      }}
                    />
                    <button
                      className="button primary"
                      disabled={!canConnectTwitch || twitchBusy}
                      onClick={() => void connectTwitchAccount()}
                    >
                      Connetti
                    </button>
                    {twitchConnected || twitchConnecting ? (
                      <button
                        className="button danger"
                        disabled={twitchBusy}
                        onClick={() => void disconnectTwitchAccount()}
                      >
                        Scollega
                      </button>
                    ) : null}
                  </div>
                </div>

                {twitch?.message ? <p className="panel-note">{twitch.message}</p> : null}

                <details className="help-details">
                  <summary>Come funziona</summary>
                  <ul>
                    <li>
                      La chat di Twitch è pubblica: l’app la legge in modo anonimo, senza accedere
                      al tuo account.
                    </li>
                    <li>Puoi leggere la chat di qualsiasi canale, anche se non è tuo.</li>
                    <li>L’app è solo in lettura: non può inviare messaggi.</li>
                    <li>Lo stato Live/Offline viene aggiornato circa ogni minuto.</li>
                    <li>
                      Se la connessione si interrompe, l’app riprova da sola con attese crescenti.
                    </li>
                  </ul>
                </details>
              </section>

              <section className="panel">
                <div className="panel-head">
                  <div className="panel-title">
                    <PlatformIcon
                      platform="youtube"
                      className="youtube-logo"
                      role="img"
                      aria-label="YouTube"
                    />
                    <h2>YouTube</h2>
                  </div>
                  <StatusPill state={youtubeState} text={youtubeStatusText} />
                </div>
                <div className="field">
                  <div className="input-row">
                    <textarea
                      id="youtube-channel"
                      className="text-input text-area"
                      rows={2}
                      value={youtubeDraft}
                      placeholder={'@iltuocanale\nhttps://www.youtube.com/watch?v=…'}
                      aria-label="Canale o link YouTube"
                      spellCheck={false}
                      autoComplete="off"
                      disabled={youtubeBusy}
                      onChange={(event) => {
                        setYoutubeDraft(event.target.value)
                        setYoutubeDirty(true)
                      }}
                      onKeyDown={(event) => {
                        if (
                          event.key === 'Enter' &&
                          (event.ctrlKey || event.metaKey) &&
                          canConnectYouTube &&
                          !youtubeBusy
                        ) {
                          event.preventDefault()
                          void connectYouTubeAccount()
                        }
                      }}
                    />
                    <button
                      className="button primary"
                      disabled={!canConnectYouTube || youtubeBusy}
                      onClick={() => void connectYouTubeAccount()}
                    >
                      Connetti
                    </button>
                    {youtubeConnected || youtubeConnecting ? (
                      <button
                        className="button danger"
                        disabled={youtubeBusy}
                        onClick={() => void disconnectYouTubeAccount()}
                      >
                        Scollega
                      </button>
                    ) : null}
                  </div>
                </div>

                {youtube?.message ? <p className="panel-note">{youtube.message}</p> : null}

                <details className="help-details">
                  <summary>Come funziona</summary>
                  <ul>
                    <li>
                      La chat di YouTube è pubblica: l’app la legge in modo anonimo, senza accedere
                      al tuo account Google.
                    </li>
                    <li>
                      La chat esiste solo durante una diretta. Se il canale è offline, l’app attende
                      che la diretta inizi.
                    </li>
                    <li>
                      Se un canale ha <strong>più dirette contemporanee</strong>, basta il nome del
                      canale: l’app collega tutte le dirette attive, fino a {MAX_YOUTUBE_SOURCES}{' '}
                      insieme.
                    </li>
                    <li>Non serve una chiave API personale: l’app usa la pagina pubblica.</li>
                    <li>L’app è solo in lettura: non può inviare messaggi.</li>
                  </ul>
                </details>
              </section>

              <section className="panel">
                <div className="panel-head">
                  <div className="panel-title">
                    <PlatformIcon
                      platform="tiktok"
                      className="tiktok-logo"
                      role="img"
                      aria-label="TikTok"
                    />
                    <h2>TikTok</h2>
                  </div>
                  <StatusPill state={tiktokState} text={tiktokStatusText} />
                </div>
                <div className="field">
                  <div className="input-row">
                    <input
                      id="tiktok-username"
                      className="text-input"
                      type="text"
                      value={tiktokDraft}
                      placeholder="@iltuocanale"
                      aria-label="Username TikTok"
                      spellCheck={false}
                      autoComplete="off"
                      disabled={tiktokBusy}
                      onChange={(event) => {
                        setTiktokDraft(event.target.value)
                        setTiktokDirty(true)
                      }}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' && canConnectTikTok && !tiktokBusy) {
                          void connectTikTokAccount()
                        }
                      }}
                    />
                    <button
                      className="button primary"
                      disabled={!canConnectTikTok || !tiktokValid || tiktokBusy}
                      onClick={() => void connectTikTokAccount()}
                    >
                      Connetti
                    </button>
                    {tiktokConnected || tiktokConnecting ? (
                      <button
                        className="button danger"
                        disabled={tiktokBusy}
                        onClick={() => void disconnectTikTokAccount()}
                      >
                        Scollega
                      </button>
                    ) : null}
                  </div>
                </div>

                {tiktok?.message ? <p className="panel-note">{tiktok.message}</p> : null}

                <details className="help-details">
                  <summary>Come funziona</summary>
                  <ul>
                    <li>
                      La chat di TikTok è pubblica: l’app la legge in modo anonimo, senza accedere
                      al tuo account.
                    </li>
                    <li>
                      La chat esiste solo durante una diretta. Se il canale è offline, l’app attende
                      che la diretta inizi.
                    </li>
                    <li>
                      TikTok non offre un modo ufficiale per leggere la chat: l’app usa la libreria
                      <code> tiktok-live-connector</code> e un servizio esterno di firma (Euler
                      Stream). Può smettere di funzionare se TikTok cambia il sistema.
                    </li>
                    <li>L’app è solo in lettura: non può inviare messaggi.</li>
                  </ul>
                </details>
              </section>
            </>
          ) : null}

          {activeSection === 'chats' ? (
            <>
              <section className="panel">
                <h2>Disposizione</h2>
                <p className="panel-note">
                  Due modi rapidi, oppure scegli tu con <strong>Mostra in</strong>. Ogni chat può
                  stare in una sola finestra; le finestre senza chat non vengono create.
                </p>
                <div className="segmented" role="group" aria-label="Disposizione delle chat">
                  <button
                    type="button"
                    className={`segment${arrangementTogether ? ' is-active' : ''}`}
                    disabled={busy}
                    onClick={() => void applyPreset('together')}
                  >
                    Tutte insieme
                  </button>
                  <button
                    type="button"
                    className={`segment${arrangementSeparate ? ' is-active' : ''}`}
                    disabled={busy}
                    onClick={() => void applyPreset('separate')}
                  >
                    Una per finestra
                  </button>
                </div>

                <div className="setting-list">
                  {(['twitch', 'youtube', 'tiktok'] as Platform[]).map((platform) =>
                    assignmentField(platform)
                  )}
                </div>
              </section>

              <section className="panel">
                <h2>Chat condivisa di Twitch</h2>
                <div className="setting-list">
                  <div className="setting-row">
                    <div className="setting-row-text">
                      <div className="setting-title">Icona del canale di origine</div>
                      <p className="setting-note">
                        Nella chat condivisa mostra accanto a ogni messaggio la foto del canale da
                        cui è stato scritto. Fuori dalla chat condivisa l’icona non compare.
                      </p>
                    </div>
                    <Toggle
                      checked={settings.twitchSharedChatIcons}
                      disabled={busy}
                      label="Icona del canale di origine"
                      onChange={(checked) => {
                        void updateSettings(() => window.api.setTwitchSharedChatIcons(checked))
                      }}
                    />
                  </div>
                </div>
              </section>

              <section className="panel">
                <div className="panel-head">
                  <div className="panel-title">
                    <ChatIcon />
                    <h2>Finestre della chat</h2>
                  </div>
                  <span className="panel-badge">
                    {activeOverlays.length === 0
                      ? 'Nessuna finestra'
                      : `${activeOverlays.length} ${activeOverlays.length === 1 ? 'finestra' : 'finestre'}`}
                  </span>
                </div>
                <p className="panel-note">
                  Ogni overlay è una finestra indipendente con posizione, dimensione, modalità e
                  aspetto propri, ricordati al riavvio.
                </p>

                {activeOverlays.length === 0 ? (
                  <p className="empty-state">
                    Nessuna chat assegnata. Scegli un overlay con <strong>Mostra in</strong> qui
                    sopra e la finestra comparirà subito.
                  </p>
                ) : (
                  <div className="overlay-list">
                    {settings.overlays.map((slot) => {
                      const active = slot.platforms.length > 0
                      const visible =
                        overlayStates.find((state) => state.id === slot.id)?.visible ?? false
                      return (
                        <div className={`overlay-row${active ? '' : ' is-empty'}`} key={slot.id}>
                          <div className="overlay-row-head">
                            <div>
                              <div className="overlay-row-title">Overlay {slot.id}</div>
                              <div className="overlay-row-platforms">
                                {active
                                  ? slot.platforms
                                      .map((platform) => PLATFORM_META[platform].label)
                                      .join(' + ')
                                  : 'Nessuna chat assegnata'}
                              </div>
                            </div>
                            {active ? (
                              <div className="overlay-mode">
                                <span className="setting-title">Finestra nera</span>
                                <Toggle
                                  checked={slot.mode === 'window'}
                                  disabled={busy}
                                  label={`Finestra nera Overlay ${slot.id}`}
                                  onChange={(checked) => {
                                    void changeOverlayMode(slot.id, checked)
                                  }}
                                />
                              </div>
                            ) : null}
                          </div>

                          {active ? (
                            <>
                              <div className="button-row">
                                <button
                                  className="button"
                                  disabled={busy}
                                  onClick={() => void toggleOverlay(slot.id)}
                                >
                                  {visible ? <EyeOffIcon /> : <EyeIcon />}
                                  {visible ? 'Nascondi' : 'Mostra'}
                                </button>
                                <button
                                  className="button"
                                  disabled={busy}
                                  onClick={() => void resetPosition(slot.id)}
                                >
                                  <ResetIcon />
                                  Ripristina posizione
                                </button>
                              </div>
                              <p className="setting-note">
                                {slot.bounds.width} × {slot.bounds.height} px ·{' '}
                                {slot.mode === 'window'
                                  ? 'finestra nera con bordo e maniglie'
                                  : 'trasparente, i clic passano alle app sotto'}
                              </p>
                            </>
                          ) : (
                            <p className="setting-note">
                              Per usare questo overlay assegna una chat con “Mostra in”.
                            </p>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}

                <p className="hint-line">
                  <EditIcon />
                  <kbd>Ctrl + Alt + E</kbd> cambia modalità alle chat e al feed attività;{' '}
                  <kbd>Ctrl + Alt + 1</kbd>, <kbd>2</kbd> e <kbd>3</kbd> mostrano o nascondono un
                  singolo overlay.
                </p>

                <div className="button-row">
                  <button className="button" disabled={busy} onClick={() => void toggleOverlay()}>
                    {overlayVisible ? <EyeOffIcon /> : <EyeIcon />}
                    {overlayVisible
                      ? 'Nascondi tutti gli overlay'
                      : 'Mostra tutti gli overlay'}
                  </button>
                </div>
              </section>
            </>
          ) : null}

          {activeSection === 'appearance' ? (
            <>
              <section className="panel">
                <div className="panel-head">
                  <div className="panel-title">
                    <PaletteIcon />
                    <h2>Anteprima</h2>
                  </div>
                  <span className="panel-badge">
                    {appearanceSlot.mode === 'window' ? 'Finestra nera' : 'Trasparente'}
                  </span>
                </div>
                <div className="preview-frame">
                  <div className="preview-desktop">
                    <div
                      className="preview-chat"
                      style={{
                        backgroundColor:
                          appearanceSlot.mode === 'window'
                            ? '#000000'
                            : `rgba(4, 4, 6, ${appearanceSlot.appearance.backgroundOpacity / 100})`,
                        fontSize: `${appearanceSlot.appearance.fontSize}px`
                      }}
                    >
                      <div className="preview-line">
                        <PlatformIcon platform="twitch" className="preview-logo" />
                        <span className="preview-author" style={{ color: '#c4a2ff' }}>
                          Marta
                        </span>
                        <span className="preview-badge">MOD</span>
                        <span className="preview-text">
                          Ciao! Questa è l’anteprima della chat.
                        </span>
                      </div>
                      <div className="preview-line">
                        <PlatformIcon platform="youtube" className="preview-logo" />
                        <span className="preview-author" style={{ color: '#ff9d8f' }}>
                          Luca
                        </span>
                        <span className="preview-text">Bellissima questa funzione 👍</span>
                      </div>
                      <div className="preview-line">
                        <PlatformIcon platform="tiktok" className="preview-logo" />
                        <span className="preview-author" style={{ color: '#7fe8e3' }}>
                          giulia_live
                        </span>
                        <span className="preview-text">Arrivo adesso, ciao a tutti!</span>
                      </div>
                    </div>
                  </div>
                </div>
                <p className="preview-meta">
                  Opacità {appearanceSlot.appearance.backgroundOpacity}% · testo{' '}
                  {appearanceSlot.appearance.fontSize} px · messaggi visibili per{' '}
                  {appearanceSlot.appearance.messageDurationSeconds} s
                </p>
              </section>

              <section className="panel">
                <h2>Tema dell’app</h2>
                <p className="panel-note">
                  Riguarda solo le finestre dell’app: l’overlay resta sempre scuro e trasparente per
                  non coprire il gioco.
                </p>
                <div className="segmented" role="group" aria-label="Tema dell’app">
                  {THEME_OPTIONS.map(({ value, label, Icon }) => (
                    <button
                      key={value}
                      type="button"
                      className={`segment${settings.theme === value ? ' is-active' : ''}`}
                      disabled={busy}
                      onClick={() => void changeTheme(value)}
                    >
                      <Icon />
                      {label}
                    </button>
                  ))}
                </div>
              </section>

              <section className="panel">
                <div className="panel-head">
                  <div className="panel-title">
                    <PaletteIcon />
                    <h2>Aspetto della chat</h2>
                  </div>
                </div>
                {activeOverlays.length > 1 ? (
                  <div className="segmented segmented-small" role="tablist" aria-label="Overlay da modificare">
                    {activeOverlays.map((slot) => (
                      <button
                        key={slot.id}
                        type="button"
                        role="tab"
                        aria-selected={appearanceSlot.id === slot.id}
                        className={`segment${appearanceSlot.id === slot.id ? ' is-active' : ''}`}
                        onClick={() => setAppearanceOverlayId(slot.id)}
                      >
                        Overlay {slot.id}
                      </button>
                    ))}
                  </div>
                ) : null}
                <p className="panel-note">
                  Stai modificando <strong>Overlay {appearanceSlot.id}</strong> ·{' '}
                  {appearanceSlot.platforms
                    .map((platform) => PLATFORM_META[platform].label)
                    .join(' + ')}
                </p>
                <div className="range-list">
                  <RangeField
                    label="Opacità dello sfondo"
                    value={appearanceSlot.appearance.backgroundOpacity}
                    min={0}
                    max={100}
                    step={5}
                    unit="%"
                    onChange={(value) =>
                      changeAppearance(appearanceSlot.id, { backgroundOpacity: value })
                    }
                  />
                  <RangeField
                    label="Dimensione del testo"
                    value={appearanceSlot.appearance.fontSize}
                    min={12}
                    max={56}
                    step={1}
                    unit=" px"
                    onChange={(value) =>
                      changeAppearance(appearanceSlot.id, { fontSize: value })
                    }
                  />
                  <RangeField
                    label="Durata dei messaggi"
                    value={appearanceSlot.appearance.messageDurationSeconds}
                    min={10}
                    max={300}
                    step={5}
                    unit=" s"
                    onChange={(value) =>
                      changeAppearance(appearanceSlot.id, { messageDurationSeconds: value })
                    }
                  />
                </div>
                <div className="button-row">
                  <button
                    className="button"
                    disabled={busy}
                    onClick={() => void resetAppearance(appearanceSlot.id)}
                  >
                    <ResetIcon />
                    Ripristina l’aspetto di Overlay {appearanceSlot.id}
                  </button>
                </div>
              </section>
            </>
          ) : null}

          {activeSection === 'activity' ? (
            <section className="panel">
              <div className="panel-head">
                <div className="panel-title">
                  <ActivityIcon />
                  <h2>Feed attività</h2>
                </div>
                <Toggle
                  checked={settings.activity.enabled}
                  disabled={busy}
                  label="Feed attività"
                  onChange={(checked) => {
                    void setActivityEnabled(checked)
                  }}
                />
              </div>
              <p className="panel-note">
                Una finestra separata con gli eventi della diretta Twitch: nuovi abbonamenti,
                rinnovi, abbonamenti regalati, raid e bit. Non toglie spazio alle chat e ha
                posizione, modalità e aspetto propri.
              </p>

              {settings.activity.enabled ? (
                <>
                  <div className="setting-list">
                    {ACTIVITY_KINDS.map((kind) => (
                      <div className="setting-row" key={kind}>
                        <div className="setting-row-text">
                          <div className="setting-title">{ACTIVITY_KIND_META[kind].label}</div>
                          <p className="setting-note">
                            {ACTIVITY_KIND_META[kind].description}
                          </p>
                        </div>
                        <Toggle
                          checked={settings.activity.events[kind]}
                          disabled={busy}
                          label={ACTIVITY_KIND_META[kind].label}
                          onChange={() => {
                            void toggleActivityKind(kind)
                          }}
                        />
                      </div>
                    ))}
                  </div>

                  <div className="setting-row">
                    <div className="setting-row-text">
                      <div className="setting-title">Finestra nera</div>
                      <p className="setting-note">
                        Con la finestra nera puoi trascinare e ridimensionare il feed dalle
                        maniglie; nella modalità trasparente i clic passano alle app sotto.
                      </p>
                    </div>
                    <Toggle
                      checked={settings.activity.mode === 'window'}
                      disabled={busy}
                      label="Finestra nera feed attività"
                      onChange={(checked) => {
                        void changeActivityMode(checked)
                      }}
                    />
                  </div>

                  <div className="button-row">
                    <button
                      className="button"
                      disabled={busy}
                      onClick={() => void toggleActivityVisible()}
                    >
                      {activityVisible ? <EyeOffIcon /> : <EyeIcon />}
                      {activityVisible ? 'Nascondi feed attività' : 'Mostra feed attività'}
                    </button>
                    <button
                      className="button"
                      disabled={busy}
                      onClick={() => void resetActivityPosition()}
                    >
                      <ResetIcon />
                      Ripristina posizione
                    </button>
                  </div>
                  <p className="setting-note">
                    {settings.activity.bounds.width} × {settings.activity.bounds.height} px ·{' '}
                    {settings.activity.mode === 'window'
                      ? 'finestra nera con bordo e maniglie'
                      : 'trasparente, i clic passano alle app sotto'}
                  </p>

                  <div className="range-list">
                    <RangeField
                      label="Massimo eventi a schermo"
                      value={settings.activity.maxEvents}
                      min={1}
                      max={10}
                      step={1}
                      unit=" eventi"
                      onChange={(value) => void setActivityMaxEvents(value)}
                    />
                    <RangeField
                      label="Opacità dello sfondo"
                      value={settings.activity.appearance.backgroundOpacity}
                      min={0}
                      max={100}
                      step={5}
                      unit="%"
                      onChange={(value) =>
                        changeActivityAppearance({ backgroundOpacity: value })
                      }
                    />
                    <RangeField
                      label="Dimensione del testo"
                      value={settings.activity.appearance.fontSize}
                      min={12}
                      max={56}
                      step={1}
                      unit=" px"
                      onChange={(value) => changeActivityAppearance({ fontSize: value })}
                    />
                    <RangeField
                      label="Durata degli eventi"
                      value={settings.activity.appearance.messageDurationSeconds}
                      min={5}
                      max={120}
                      step={5}
                      unit=" s"
                      onChange={(value) =>
                        changeActivityAppearance({ messageDurationSeconds: value })
                      }
                    />
                  </div>
                  <div className="button-row">
                    <button
                      className="button"
                      disabled={busy}
                      onClick={() => void resetActivityAppearance()}
                    >
                      <ResetIcon />
                      Ripristina l’aspetto del feed
                    </button>
                  </div>

                  <p className="hint-line">
                    <ActivityIcon />
                    <kbd>Ctrl + Alt + A</kbd> mostra o nasconde il feed attività.
                  </p>
                </>
              ) : (
                <p className="empty-state">
                  Il feed attività è spento. Attiva l’interruttore qui sopra per creare la finestra
                  con gli eventi di Twitch.
                </p>
              )}

              <p className="setting-note">
                <strong>Limiti:</strong> gli eventi arrivano solo da Twitch. YouTube e TikTok non
                espongono questi dati con il solo nome del canale, quindi il feed resta dedicato a
                Twitch. I follow non sono disponibili.
              </p>
            </section>
          ) : null}

          {activeSection === 'shortcuts' ? (
            <section className="panel">
              <h2>Scorciatoie globali</h2>
              <p className="panel-note">
                Funzionano anche quando l’overlay è nascosto o un’altra applicazione è in primo
                piano. Se una scorciatoia è già usata da un altro programma, risulta non
                disponibile.
              </p>
              <div className="shortcut-list">
                {(Object.keys(SHORTCUT_LABELS) as ShortcutAction[]).map((action) => {
                  const shortcut = shortcuts?.[action]
                  return (
                    <div className="shortcut-row" key={action}>
                      <span>{SHORTCUT_LABELS[action]}</span>
                      <kbd>{formatAccelerator(shortcut?.accelerator ?? 'Control+Alt+?')}</kbd>
                      <span
                        className={`shortcut-state${shortcut?.registered ? ' is-on' : ''}`}
                      >
                        {shortcut?.registered ? 'Attiva' : 'Non disponibile'}
                      </span>
                    </div>
                  )
                })}
              </div>
            </section>
          ) : null}

          {activeSection === 'general' ? (
            <>
              <section className="panel">
                <h2>Comportamento</h2>
                <div className="setting-list">
                  <div className="setting-row">
                    <div className="setting-row-text">
                      <div className="setting-title">Avvio con Windows</div>
                      <p className="setting-note">
                        {info.isPackaged
                          ? 'Avvia l’app automaticamente quando accedi a Windows.'
                          : 'Disponibile solo nell’app installata, non in modalità sviluppo.'}
                      </p>
                    </div>
                    <Toggle
                      checked={settings.startWithWindows}
                      disabled={busy || !info.isPackaged}
                      label="Avvia con Windows"
                      onChange={(checked) => {
                        void updateSettings(() => window.api.setStartWithWindows(checked))
                      }}
                    />
                  </div>

                  <div className="setting-row">
                    <div className="setting-row-text">
                      <div className="setting-title">Nascondi dalla cattura schermo</div>
                      <p className="setting-note">
                        Chiede a Windows di escludere l’overlay da registrazioni e condivisioni
                        dello schermo. Può non funzionare con alcuni giochi o modalità di cattura.
                      </p>
                    </div>
                    <Toggle
                      checked={settings.excludeFromCapture}
                      disabled={busy}
                      label="Nascondi dalla cattura schermo"
                      onChange={(checked) => {
                        void updateSettings(() => window.api.setExcludeFromCapture(checked))
                      }}
                    />
                  </div>
                </div>
              </section>

              <section className="panel">
                <div className="panel-head">
                  <div className="panel-title">
                    <ActivityIcon />
                    <h2>Modalità demo</h2>
                  </div>
                  <Toggle
                    checked={settings.demoMode}
                    disabled={busy}
                    label="Modalità demo"
                    onChange={(checked) => {
                      void updateSettings(() => window.api.setDemoMode(checked))
                    }}
                  />
                </div>
                <p className="panel-note">
                  Mostra messaggi finti di Twitch, YouTube e TikTok, con badge, orario ed eventi
                  del feed attività. Serve per provare l’overlay senza collegare un canale. Con la
                  demo attiva le connessioni vere restano in pausa.
                </p>
              </section>

              <section className="panel">
                <h2>Guida al primo avvio</h2>
                <p className="panel-note">
                  La guida in pochi passaggi mostra come collegare Twitch, YouTube e TikTok, provare
                  la demo e spostare l’overlay. Ogni passaggio si può saltare e la guida si può
                  riaprire quando vuoi.
                </p>
                <button className="button" onClick={() => void window.api.openOnboarding()}>
                  Rivedi la guida
                </button>
              </section>

              <section className="panel">
                <h2>Lingua</h2>                <div className="setting-list">
                  <div className="setting-row">
                    <div className="setting-row-text">
                      <div className="setting-title">Lingua dell’interfaccia</div>
                      <p className="setting-note">
                        Per ora l’app è solo in italiano. Le altre lingue arriveranno in una
                        versione futura.
                      </p>
                    </div>
                    <select
                      className="select-input"
                      aria-label="Lingua dell’interfaccia"
                      value={settings.language}
                      disabled={busy}
                      onChange={(event) => {
                        void changeLanguage(event.target.value as AppLanguage)
                      }}
                    >
                      <option value="it">Italiano</option>
                    </select>
                  </div>
                </div>
              </section>
            </>
          ) : null}

          {activeSection === 'about' ? (
            <>
              <section className="panel">
                <div className="about-brand">
                  <span className="sidebar-mark" aria-hidden="true" />
                  <div>
                    <strong>{APP_NAME}</strong>
                    <span>MultiChat Overlay</span>
                  </div>
                  <span className="version-pill">v{info.version}</span>
                </div>
                <p className="panel-note">
                  Chat live di Twitch, YouTube e TikTok in una finestra sovrapposta, con il solo
                  nome del canale e senza account. I messaggi restano solo in memoria: nessuno
                  storico e nessuna telemetria.
                </p>
                <div className="info-grid">
                  <span>Nome</span>
                  <strong>{APP_FULL_NAME}</strong>
                  <span>Versione</span>
                  <strong>{info.version}</strong>
                  <span>Electron</span>
                  <strong>{info.electron}</strong>
                  <span>Chrome</span>
                  <strong>{info.chrome}</strong>
                  <span>Node.js</span>
                  <strong>{info.node}</strong>
                  <span>Sistema</span>
                  <strong>{info.platform}</strong>
                  <span>Cartella dati</span>
                  <strong className="path">{info.userDataPath}</strong>
                </div>
                <div className="button-row">
                  <button className="button" onClick={() => void openDataFolder()}>
                    <FolderIcon />
                    Apri cartella dati
                  </button>
                </div>
              </section>

              <section className="panel">
                <div className="panel-head">
                  <h2>Aggiornamenti</h2>
                  <StatusPill state={updatePill.tone} text={updatePill.text} />
                </div>
                <div className="setting-list">
                  <div className="setting-row">
                    <div className="setting-row-text">
                      <div className="setting-title">Stato degli aggiornamenti</div>
                      <p className="setting-note">
                        {update?.message ?? `Versione ${info.version}.`}
                        {update?.lastCheck
                          ? ` Ultimo controllo: ${new Date(update.lastCheck).toLocaleString(
                              'it-IT',
                              {
                                day: '2-digit',
                                month: '2-digit',
                                hour: '2-digit',
                                minute: '2-digit'
                              }
                            )}.`
                          : ''}
                      </p>
                      {update?.phase === 'downloading' ? (
                        <div className="update-progress" aria-hidden="true">
                          <span style={{ width: `${update.percent}%` }} />
                        </div>
                      ) : null}
                    </div>
                    {update?.canDownload ? (
                      <button
                        className="button primary"
                        disabled={updateBusy}
                        onClick={downloadUpdate}
                      >
                        {update.version ? `Installa ${update.version}` : 'Installa aggiornamento'}
                      </button>
                    ) : update?.canInstall ? (
                      <button className="button primary" onClick={installUpdate}>
                        Installa adesso
                      </button>
                    ) : (
                      <button
                        className="button"
                        disabled={!update?.canCheck || updateBusy}
                        onClick={() => void checkUpdates()}
                      >
                        Cerca aggiornamenti
                      </button>
                    )}
                  </div>
                </div>
                {update?.canDownload ? (
                  <p className="panel-note">
                    Premi «Installa» per scaricare la nuova versione: l’app si chiude, installa e
                    riparte da sola. Se preferisci, puoi rimandare: l’avviso ricomparirà al prossimo
                    avvio.
                  </p>
                ) : null}
                <p className="panel-note">
                  Quando è attiva, l’app controlla gli aggiornamenti all’avvio e ogni 4 ore, solo sul
                  repository GitHub pubblico. Nessun dato personale viene inviato: chiede soltanto
                  qual è l’ultima versione disponibile.
                </p>
                {update?.phase === 'error' ? (
                  <p className="panel-note">
                    Controlla la connessione a Internet e riprova. Se il problema continua, puoi
                    installare a mano la nuova versione scaricandola dal sito.
                  </p>
                ) : null}
              </section>

              <section className="panel">
                <h2>Dati e privacy</h2>
                <ul className="plain-list">
                  <li>Nessun login, nessun token e nessuna password vengono salvati.</li>
                  <li>I messaggi delle chat restano solo in memoria e spariscono alla chiusura.</li>
                  <li>L’app è in sola lettura: non invia messaggi a Twitch, YouTube o TikTok.</li>
                  <li>
                    Le richieste di rete servono solo a leggere le chat pubbliche, lo stato delle
                    dirette e le emote.
                  </li>
                </ul>
                <div className="button-row">
                  <button className="button danger" onClick={() => void window.api.quit()}>
                    Esci dall’app
                  </button>
                </div>
              </section>
            </>
          ) : null}
        </div>
      </main>
    </div>
  )
}
