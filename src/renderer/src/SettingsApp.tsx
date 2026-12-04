import { useEffect, useRef, useState } from 'react'
import type {
  AppInfo,
  AppSettings,
  OverlayAppearance,
  ShortcutAction,
  ShortcutsStatus,
  TwitchStatus
} from '../../shared/types'
import {
  EditIcon,
  EyeIcon,
  EyeOffIcon,
  FolderIcon,
  ResetIcon
} from './components/Icons'
import { PlatformIcon } from './components/PlatformIcon'
import { Toggle } from './components/Toggle'

const DEFAULT_APPEARANCE: OverlayAppearance = {
  backgroundOpacity: 45,
  fontSize: 16,
  messageDurationSeconds: 60
}

const SHORTCUT_LABELS: Record<ShortcutAction, string> = {
  editMode: 'Modalità modifica',
  toggleOverlay: 'Mostra/nascondi overlay',
  openSettings: 'Apri impostazioni'
}

function formatAccelerator(accelerator: string): string {
  return accelerator.replace('Control', 'Ctrl').split('+').join(' + ')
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

export function SettingsApp(): React.JSX.Element {
  const [settings, setSettings] = useState<AppSettings | null>(null)
  const [info, setInfo] = useState<AppInfo | null>(null)
  const [overlayVisible, setOverlayVisible] = useState(true)
  const [editMode, setEditMode] = useState(false)
  const [shortcuts, setShortcuts] = useState<ShortcutsStatus | null>(null)
  const [twitch, setTwitch] = useState<TwitchStatus | null>(null)
  const [twitchBusy, setTwitchBusy] = useState(false)
  const [channelDraft, setChannelDraft] = useState('')
  const [channelDirty, setChannelDirty] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const pendingAppearance = useRef<Partial<OverlayAppearance>>({})
  const appearanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    document.title = 'Impostazioni — Chat Unificata'
    let mounted = true

    void (async () => {
      try {
        const [
          loadedSettings,
          loadedInfo,
          visible,
          loadedEditMode,
          loadedShortcuts,
          loadedTwitch
        ] = await Promise.all([
          window.api.getSettings(),
          window.api.getAppInfo(),
          window.api.isOverlayVisible(),
          window.api.getEditMode(),
          window.api.getShortcuts(),
          window.api.getTwitchStatus()
        ])
        if (!mounted) {
          return
        }
        setSettings(loadedSettings)
        setInfo(loadedInfo)
        setOverlayVisible(visible)
        setEditMode(loadedEditMode)
        setShortcuts(loadedShortcuts)
        setTwitch(loadedTwitch)
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : String(loadError))
      }
    })()

    const offSettings = window.api.onSettingsChanged((payload) => {
      setSettings(payload.settings)
      setOverlayVisible(payload.overlayVisible)
      setEditMode(payload.editMode)
      setShortcuts(payload.shortcuts)
      setTwitch(payload.twitch)
    })

    return () => {
      mounted = false
      offSettings()
      if (appearanceTimer.current) {
        clearTimeout(appearanceTimer.current)
        appearanceTimer.current = null
      }
    }
  }, [])

  useEffect(() => {
    if (!channelDirty) {
      setChannelDraft(settings?.twitchChannel ?? '')
    }
  }, [settings?.twitchChannel, channelDirty])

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

  const toggleOverlay = async (): Promise<void> => {
    setBusy(true)
    setError(null)
    try {
      if (overlayVisible) {
        await window.api.hideOverlay()
        setOverlayVisible(false)
      } else {
        await window.api.showOverlay()
        setOverlayVisible(true)
      }
    } catch (toggleError) {
      setError(toggleError instanceof Error ? toggleError.message : String(toggleError))
    } finally {
      setBusy(false)
    }
  }

  const changeEditMode = async (enabled: boolean): Promise<void> => {
    setBusy(true)
    setError(null)
    try {
      const next = await window.api.setEditMode(enabled)
      setEditMode(next)
      if (next) {
        setOverlayVisible(true)
      }
    } catch (editError) {
      setError(editError instanceof Error ? editError.message : String(editError))
    } finally {
      setBusy(false)
    }
  }

  const changeAppearance = (patch: Partial<OverlayAppearance>): void => {
    setSettings((current) =>
      current
        ? {
            ...current,
            appearance: { ...current.appearance, ...patch }
          }
        : current
    )
    pendingAppearance.current = { ...pendingAppearance.current, ...patch }

    if (appearanceTimer.current) {
      clearTimeout(appearanceTimer.current)
    }
    appearanceTimer.current = setTimeout(() => {
      const merged = pendingAppearance.current
      pendingAppearance.current = {}
      appearanceTimer.current = null
      void window.api
        .updateAppearance(merged)
        .then((next) => {
          setSettings(next)
          setError(null)
        })
        .catch((updateError: unknown) => {
          setError(updateError instanceof Error ? updateError.message : String(updateError))
        })
    }, 160)
  }

  const resetAppearance = async (): Promise<void> => {
    await updateSettings(() => window.api.updateAppearance(DEFAULT_APPEARANCE))
  }

  const resetPosition = async (): Promise<void> => {
    await updateSettings(async () => {
      const next = await window.api.resetOverlayPosition()
      setOverlayVisible(true)
      return next
    })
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

  if (!settings || !info) {
    return <div className="settings-loading">Caricamento impostazioni…</div>
  }

  const twitchState = twitch?.state ?? 'disconnected'
  const twitchConnected = twitchState === 'connected'
  const twitchConnecting = twitchState === 'connecting'
  const twitchError = twitchState === 'error'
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

  return (
    <div className="settings-shell">
      <header className="settings-header">
        <div>
          <div className="eyebrow">StreamChat Overlay</div>
          <h1>Impostazioni</h1>
          <p>Overlay, scorciatoie e personalizzazione.</p>
        </div>
        <span className="version-pill">v{info.version}</span>
      </header>

      {error ? (
        <div className="alert" role="alert">
          {error}
        </div>
      ) : null}

      <section className="settings-card">
        <div className="card-heading">
          <div>
            <h2>Modalità demo</h2>
            <p className="card-description">
              Mostra messaggi finti di Twitch, YouTube e TikTok. Serve per provare l’overlay senza
              collegare account.
            </p>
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
      </section>

      <section className="settings-card">
        <div className="card-heading">
          <div>
            <div className="card-title-row">
              <PlatformIcon
                platform="twitch"
                className="twitch-logo"
                role="img"
                aria-label="Twitch"
              />
              <h2>Twitch</h2>
            </div>
            <p className="card-description">
              Scrivi il nome del canale Twitch e premi Connetti. Non serve alcun login: l’app
              legge la chat pubblica in sola lettura.
            </p>
          </div>
          <span className={`twitch-state is-${twitchState}`}>
            <span className="twitch-dot" />
            {twitchStatusText}
          </span>
        </div>

        <div className="field">
          <label className="field-label" htmlFor="twitch-channel">
            Canale Twitch
          </label>
          <div className="input-row">
            <input
              id="twitch-channel"
              className="text-input"
              type="text"
              value={channelDraft}
              placeholder="iltuocanale"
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
              {twitchError ? 'Riprova' : twitchConnected || twitchConnecting ? 'Riconnetti' : 'Connetti'}
            </button>
          </div>
          <p className="card-note">
            Puoi scrivere solo il nome oppure incollare l’indirizzo completo del canale.
            {channelDirty ? ' Premi Connetti per applicare la modifica.' : ''}
          </p>
        </div>

        {twitch?.message ? <p className="card-note">{twitch.message}</p> : null}

        {twitchConnected || twitchConnecting ? (
          <div className="button-row">
            <button
              className="button"
              disabled={twitchBusy}
              onClick={() => void disconnectTwitchAccount()}
            >
              Scollega Twitch
            </button>
          </div>
        ) : null}

        <details className="help-details">
          <summary>Come funziona</summary>
          <ul>
            <li>
              La chat di Twitch è pubblica: l’app la legge in modo anonimo, senza accedere al tuo
              account.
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

      <section className="settings-card">
        <div className="card-heading">
          <div>
            <h2>Overlay interattivo</h2>
            <p className="card-description">
              Normalmente l’overlay lascia passare i clic alle applicazioni sotto. Attiva la
              modifica per spostarlo, ridimensionarlo e usare i suoi pulsanti.
            </p>
          </div>
          <Toggle
            checked={editMode}
            disabled={busy}
            label="Modalità modifica"
            onChange={(checked) => {
              void changeEditMode(checked)
            }}
          />
        </div>
        <p className="hint-line">
          <EditIcon />
          Scorciatoia: <kbd>Ctrl + Alt + E</kbd>
        </p>
        <div className="button-row">
          <button className="button" disabled={busy} onClick={() => void toggleOverlay()}>
            {overlayVisible ? <EyeOffIcon /> : <EyeIcon />}
            {overlayVisible ? 'Nascondi overlay' : 'Mostra overlay'}
          </button>
          <button className="button" disabled={busy} onClick={() => void resetPosition()}>
            <ResetIcon />
            Ripristina posizione e dimensione
          </button>
        </div>
        <p className="card-note">
          Dimensione attuale: {settings.overlayBounds.width} × {settings.overlayBounds.height} px.
          Trascina i bordi dell’overlay in modalità modifica per cambiarla.
        </p>
      </section>

      <section className="settings-card">
        <h2>Aspetto</h2>
        <p className="card-description">
          Le modifiche si vedono subito sull’overlay. I messaggi più vecchi scompaiono dopo il
          tempo indicato.
        </p>
        <div className="range-list">
          <RangeField
            label="Opacità dello sfondo"
            value={settings.appearance.backgroundOpacity}
            min={0}
            max={100}
            step={5}
            unit="%"
            onChange={(value) => changeAppearance({ backgroundOpacity: value })}
          />
          <RangeField
            label="Dimensione del testo"
            value={settings.appearance.fontSize}
            min={12}
            max={24}
            step={1}
            unit=" px"
            onChange={(value) => changeAppearance({ fontSize: value })}
          />
          <RangeField
            label="Durata dei messaggi"
            value={settings.appearance.messageDurationSeconds}
            min={10}
            max={300}
            step={5}
            unit=" s"
            onChange={(value) => changeAppearance({ messageDurationSeconds: value })}
          />
        </div>
        <div className="button-row">
          <button className="button" disabled={busy} onClick={() => void resetAppearance()}>
            <ResetIcon />
            Ripristina aspetto predefinito
          </button>
        </div>
      </section>

      <section className="settings-card">
        <div className="card-heading">
          <div>
            <h2>Nascondi dalla cattura schermo</h2>
            <p className="card-description">
              Chiede a Windows di escludere l’overlay da registrazioni e condivisioni dello
              schermo. Può non funzionare con alcuni giochi o modalità di cattura.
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
      </section>

      <section className="settings-card">
        <h2>Scorciatoie globali</h2>
        <p className="card-description">
          Funzionano anche quando l’overlay è nascosto o un’altra applicazione è in primo piano.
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

      <section className="settings-card">
        <div className="card-heading">
          <div>
            <h2>Avvio con Windows</h2>
            <p className="card-description">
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
      </section>

      <section className="settings-card">
        <h2>Dati e informazioni</h2>
        <div className="info-grid">
          <span>Nome</span>
          <strong>{info.name}</strong>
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

      <footer className="settings-footer">
        <span>
          {info.isPackaged ? 'App installata' : 'Sviluppo'} · v{info.version}
        </span>
        <button className="button danger" onClick={() => void window.api.quit()}>
          Esci dall’app
        </button>
      </footer>
    </div>
  )
}
