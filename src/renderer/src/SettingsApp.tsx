import { useEffect, useState } from 'react'
import type { AppInfo, AppSettings } from '../../shared/types'
import { FolderIcon, EyeIcon, EyeOffIcon, ResetIcon } from './components/Icons'
import { Toggle } from './components/Toggle'

export function SettingsApp(): React.JSX.Element {
  const [settings, setSettings] = useState<AppSettings | null>(null)
  const [info, setInfo] = useState<AppInfo | null>(null)
  const [overlayVisible, setOverlayVisible] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    document.title = 'Impostazioni — Chat Unificata'
    let mounted = true

    void (async () => {
      try {
        const [loadedSettings, loadedInfo, visible] = await Promise.all([
          window.api.getSettings(),
          window.api.getAppInfo(),
          window.api.isOverlayVisible()
        ])
        if (!mounted) {
          return
        }
        setSettings(loadedSettings)
        setInfo(loadedInfo)
        setOverlayVisible(visible)
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : String(loadError))
      }
    })()

    const offSettings = window.api.onSettingsChanged((payload) => {
      setSettings((current) =>
        current
          ? {
              ...current,
              demoMode: payload.demoMode,
              startWithWindows: payload.startWithWindows
            }
          : current
      )
      setOverlayVisible(payload.overlayVisible)
    })

    return () => {
      mounted = false
      offSettings()
    }
  }, [])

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

  if (!settings || !info) {
    return <div className="settings-loading">Caricamento impostazioni…</div>
  }

  return (
    <div className="settings-shell">
      <header className="settings-header">
        <div>
          <div className="eyebrow">StreamChat Overlay</div>
          <h1>Impostazioni</h1>
          <p>Fase 2 — base dell’app, overlay demo e icona nella tray.</p>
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
        <h2>Overlay</h2>
        <p className="card-description">
          La finestra resta sopra le altre applicazioni. In questa fase puoi spostarla trascinando
          l’intestazione.
        </p>
        <div className="button-row">
          <button className="button" disabled={busy} onClick={() => void toggleOverlay()}>
            {overlayVisible ? <EyeOffIcon /> : <EyeIcon />}
            {overlayVisible ? 'Nascondi overlay' : 'Mostra overlay'}
          </button>
          <button className="button" disabled={busy} onClick={() => void resetPosition()}>
            <ResetIcon />
            Reimposta posizione
          </button>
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
        <span>Fase 2 · {info.isPackaged ? 'App installata' : 'Sviluppo'}</span>
        <button className="button danger" onClick={() => void window.api.quit()}>
          Esci dall’app
        </button>
      </footer>
    </div>
  )
}
