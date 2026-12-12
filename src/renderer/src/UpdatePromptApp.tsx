import { useEffect, useState } from 'react'
import type { UpdateState } from '../../shared/types'

/**
 * Piccola finestra che compare da sola quando un aggiornamento è stato
 * scaricato. Serve a garantire l'avviso anche sui PC dove le notifiche di
 * Windows sono disattivate: un clic e l'app si riavvia aggiornata.
 */
export function UpdatePromptApp(): React.JSX.Element {
  const [state, setState] = useState<UpdateState | null>(null)
  const [working, setWorking] = useState(false)

  useEffect(() => {
    let active = true
    void window.api.getUpdateState().then((next) => {
      if (active) {
        setState(next)
      }
    })
    const off = window.api.onUpdateState((next) => {
      if (active) {
        setState(next)
      }
    })
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        void window.api.hideUpdatePrompt()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      active = false
      off()
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  const version = state?.version ?? null
  const installing = working || (state !== null && state.phase !== 'downloaded')

  const install = (): void => {
    setWorking(true)
    void window.api.installUpdate()
  }

  return (
    <div className="update-prompt">
      <header className="update-prompt-head">
        <span className="update-prompt-mark" aria-hidden="true" />
        <span className="update-prompt-title">Aggiornamento pronto</span>
      </header>

      <div className="update-prompt-body">
        <p className="update-prompt-lead">
          {version ? `ChatDock ${version} è pronta.` : 'Una nuova versione di ChatDock è pronta.'}
        </p>
        <p className="update-prompt-text">
          Premi <strong>Riavvia e installa</strong>: l’app si chiude, installa la nuova versione e
          riparte da sola. Le impostazioni e i canali collegati restano.
        </p>
      </div>

      <footer className="update-prompt-actions">
        <button
          className="button"
          onClick={() => void window.api.hideUpdatePrompt()}
          disabled={installing}
        >
          Più tardi
        </button>
        <button className="button primary" onClick={install} disabled={installing}>
          {working ? 'Installazione…' : 'Riavvia e installa'}
        </button>
      </footer>
    </div>
  )
}
