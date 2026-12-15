import { useEffect, useRef, useState } from 'react'
import type { UpdateState } from '../../shared/types'

/**
 * Piccola finestra che compare da sola quando c'è una nuova versione.
 * Chiede se installarla: solo dopo il "sì" parte il download, poi l'app si
 * chiude, installa e riparte aggiornata.
 */
export function UpdatePromptApp(): React.JSX.Element {
  const [state, setState] = useState<UpdateState | null>(null)
  const [dismissed, setDismissed] = useState(false)
  const phaseRef = useRef<string>('idle')

  useEffect(() => {
    let active = true
    void window.api.getUpdateState().then((next) => {
      if (active) {
        phaseRef.current = next.phase
        setState(next)
      }
    })
    const off = window.api.onUpdateState((next) => {
      if (active) {
        phaseRef.current = next.phase
        setState(next)
      }
    })
    const onKeyDown = (event: KeyboardEvent): void => {
      // Durante il download e l'installazione la finestra non si chiude:
      // l'utente ha già risposto "sì".
      if (event.key === 'Escape' && phaseRef.current !== 'downloading' && phaseRef.current !== 'downloaded') {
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
  const phase = state?.phase ?? 'idle'
  const notes = state?.notes ?? null
  const percent = state?.percent ?? 0
  const busy = phase === 'downloading' || phase === 'downloaded' || dismissed

  const startDownload = (): void => {
    setDismissed(true)
    void window.api.downloadUpdate()
  }

  const close = (): void => {
    void window.api.hideUpdatePrompt()
  }

  if (phase === 'checking' || phase === 'idle') {
    return (
      <div className="update-prompt">
        <header className="update-prompt-head">
          <span className="update-prompt-mark" aria-hidden="true" />
          <span className="update-prompt-title">Controllo aggiornamenti</span>
        </header>
        <div className="update-prompt-body">
          <p className="update-prompt-lead">Controllo se c’è una nuova versione di ChatDock…</p>
          <p className="update-prompt-text">Bastano pochi secondi.</p>
        </div>
      </div>
    )
  }

  if (phase === 'error') {
    return (
      <div className="update-prompt">
        <header className="update-prompt-head">
          <span className="update-prompt-mark" aria-hidden="true" />
          <span className="update-prompt-title">Aggiornamento non riuscito</span>
        </header>
        <div className="update-prompt-body">
          <p className="update-prompt-lead">Non è stato possibile preparare l’aggiornamento.</p>
          <p className="update-prompt-text">
            {state?.message ?? 'Controlla la connessione a Internet e riprova.'}
          </p>
        </div>
        <footer className="update-prompt-actions">
          <button className="button" onClick={close}>
            Chiudi
          </button>
          <button
            className="button primary"
            onClick={() => {
              setDismissed(false)
              void window.api.checkForUpdates()
            }}
          >
            Riprova
          </button>
        </footer>
      </div>
    )
  }

  if (busy) {
    return (
      <div className="update-prompt">
        <header className="update-prompt-head">
          <span className="update-prompt-mark" aria-hidden="true" />
          <span className="update-prompt-title">Aggiornamento in corso</span>
        </header>
        <div className="update-prompt-body">
          <p className="update-prompt-lead">
            {version ? `Installo ChatDock ${version}…` : 'Installo l’aggiornamento…'}
          </p>
          <p className="update-prompt-text">
            {phase === 'downloaded'
              ? 'Download completato. L’app si chiude, installa la nuova versione e riparte da sola.'
              : `Download in corso: ${percent}%. Puoi continuare a usare ChatDock.`}
          </p>
          <div className="update-progress" aria-hidden="true">
            <span style={{ width: `${phase === 'downloaded' ? 100 : percent}%` }} />
          </div>
        </div>
        <footer className="update-prompt-actions">
          <button className="button" onClick={close} disabled>
            Attendere…
          </button>
        </footer>
      </div>
    )
  }

  return (
    <div className="update-prompt">
      <header className="update-prompt-head">
        <span className="update-prompt-mark" aria-hidden="true" />
        <span className="update-prompt-title">Aggiornamento disponibile</span>
      </header>

      <div className="update-prompt-body">
        <p className="update-prompt-lead">
          {version ? `ChatDock ${version} è disponibile.` : 'C’è una nuova versione di ChatDock.'}
        </p>
        <p className="update-prompt-text">
          Vuoi installarla adesso? L’app si chiude, si aggiorna e riparte da sola. Le impostazioni e i
          canali collegati restano.
        </p>
        {notes ? (
          <div className="update-notes">
            <div className="update-notes-title">Novità</div>
            <p className="update-notes-text">{notes}</p>
          </div>
        ) : null}
      </div>

      <footer className="update-prompt-actions">
        <button className="button" onClick={close}>
          Non ora
        </button>
        <button className="button primary" onClick={startDownload}>
          Installa
        </button>
      </footer>
    </div>
  )
}
