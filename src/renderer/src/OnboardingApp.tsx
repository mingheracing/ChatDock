import { useEffect, useState } from 'react'
import { APP_FULL_NAME } from '../../shared/constants'
import { DEFAULT_SHORTCUTS, formatAccelerator } from '../../shared/shortcuts'
import type { AppSettings, ShortcutAction, ShortcutsStatus } from '../../shared/types'
import { CheckIcon, CloseIcon } from './components/Icons'
import { PlatformIcon } from './components/PlatformIcon'

type StepId = 'welcome' | 'twitch' | 'youtube' | 'tiktok' | 'demo' | 'controls' | 'done'

interface StepInfo {
  id: StepId
  label: string
  title: string
  lead: string
}

const STEPS: StepInfo[] = [
  {
    id: 'welcome',
    label: 'Benvenuto',
    title: 'Benvenuto in ChatDock',
    lead: 'Le chat di Twitch, YouTube e TikTok in una finestra sovrapposta, sopra il gioco o il programma che stai usando.'
  },
  {
    id: 'twitch',
    label: 'Twitch',
    title: 'Collega Twitch',
    lead: 'Basta il nome del canale. Nessun account, nessuna password, nessun token.'
  },
  {
    id: 'youtube',
    label: 'YouTube',
    title: 'Collega YouTube',
    lead: 'Scrivi il nome del canale oppure incolla il link di una diretta.'
  },
  {
    id: 'tiktok',
    label: 'TikTok',
    title: 'Collega TikTok',
    lead: 'Basta l’username del canale, con o senza la chiocciola.'
  },
  {
    id: 'demo',
    label: 'Prova',
    title: 'Prova con la demo',
    lead: 'Messaggi finti per vedere subito l’overlay, senza collegare nessun canale.'
  },
  {
    id: 'controls',
    label: 'Posizione',
    title: 'Posizione e scorciatoie',
    lead: 'Sposta e ridimensiona l’overlay, poi comandalo da tastiera anche mentre giochi.'
  },
  {
    id: 'done',
    label: 'Fatto',
    title: 'Tutto pronto',
    lead: 'Puoi rivedere questa guida quando vuoi da Impostazioni › Generali.'
  }
]

type Tone = 'idle' | 'busy' | 'ok' | 'error'

interface StatusLine {
  tone: Tone
  text: string
}

function statusLine(
  label: string,
  status: { state: string; message: string | null; live?: boolean } | null
): StatusLine {
  if (!status) {
    return { tone: 'idle', text: 'Stato non disponibile.' }
  }
  switch (status.state) {
    case 'connecting':
      return { tone: 'busy', text: `${label}: connessione in corso…` }
    case 'connected':
      return {
        tone: 'ok',
        text:
          status.live === true
            ? `${label}: collegato, la diretta è in onda.`
            : `${label}: collegato. In attesa che la diretta inizi.`
      }
    case 'error':
      return { tone: 'error', text: `${label}: ${status.message ?? 'collegamento non riuscito.'}` }
    default:
      return { tone: 'idle', text: `${label}: non collegato.` }
  }
}

export function OnboardingApp(): React.JSX.Element {
  const [stepIndex, setStepIndex] = useState(0)
  const [settings, setSettings] = useState<AppSettings | null>(null)
  const [keys, setKeys] = useState<ShortcutsStatus | null>(null)
  const [twitchChannel, setTwitchChannel] = useState('')
  const [youtubeChannel, setYoutubeChannel] = useState('')
  const [tiktokUsername, setTiktokUsername] = useState('')
  const [twitch, setTwitch] = useState<{
    state: string
    message: string | null
    live?: boolean
  } | null>(null)
  const [youtube, setYoutube] = useState<{
    state: string
    message: string | null
    live?: boolean
  } | null>(null)
  const [tiktok, setTiktok] = useState<{
    state: string
    message: string | null
    live?: boolean
  } | null>(null)
  const [busy, setBusy] = useState<'twitch' | 'youtube' | 'tiktok' | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        void window.api.completeOnboarding()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    let active = true
    void Promise.all([
      window.api.getSettings(),
      window.api.getShortcuts(),
      window.api.getTwitchStatus(),
      window.api.getYouTubeStatus(),
      window.api.getTikTokStatus()
    ])
      .then(([nextSettings, nextKeys, nextTwitch, nextYouTube, nextTikTok]) => {
        if (!active) {
          return
        }
        setSettings(nextSettings)
        setKeys(nextKeys)
        setTwitchChannel(nextSettings.twitchChannel)
        setYoutubeChannel(nextSettings.youtubeChannel)
        setTiktokUsername(nextSettings.tiktokUsername)
        setTwitch(nextTwitch)
        setYoutube(nextYouTube)
        setTiktok(nextTikTok)
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : String(loadError))
        }
      })
    return () => {
      active = false
    }
  }, [])

  const step = STEPS[stepIndex]
  const keyOf = (action: ShortcutAction): string =>
    formatAccelerator(keys?.[action]?.accelerator ?? DEFAULT_SHORTCUTS[action])
  const isLast = stepIndex === STEPS.length - 1

  const finish = (): void => {
    void window.api.completeOnboarding().catch((closeError: unknown) => {
      setError(closeError instanceof Error ? closeError.message : String(closeError))
    })
  }

  const goNext = (): void => {
    setNotice(null)
    setError(null)
    setStepIndex((current) => Math.min(current + 1, STEPS.length - 1))
  }

  const goBack = (): void => {
    setNotice(null)
    setError(null)
    setStepIndex((current) => Math.max(current - 1, 0))
  }

  const connectTwitch = async (): Promise<void> => {
    if (twitchChannel.trim() === '') {
      setError('Scrivi il nome del canale Twitch, per esempio iltuocanale.')
      return
    }
    setBusy('twitch')
    setError(null)
    setNotice(null)
    try {
      setTwitch(await window.api.setTwitchChannel(twitchChannel.trim()))
      setTwitch(await window.api.connectTwitch())
      setNotice('Twitch collegato. I messaggi compaiono nell’overlay.')
      setSettings(await window.api.getSettings())
    } catch (connectError) {
      setError(connectError instanceof Error ? connectError.message : String(connectError))
    } finally {
      setBusy(null)
    }
  }

  const connectYouTube = async (): Promise<void> => {
    if (youtubeChannel.trim() === '') {
      setError('Scrivi il nome del canale YouTube oppure incolla il link di una diretta.')
      return
    }
    setBusy('youtube')
    setError(null)
    setNotice(null)
    try {
      setYoutube(await window.api.setYouTubeChannel(youtubeChannel.trim()))
      setYoutube(await window.api.connectYouTube())
      setNotice('YouTube collegato. La chat compare quando la diretta è in onda.')
      setSettings(await window.api.getSettings())
    } catch (connectError) {
      setError(connectError instanceof Error ? connectError.message : String(connectError))
    } finally {
      setBusy(null)
    }
  }

  const connectTikTok = async (): Promise<void> => {
    if (tiktokUsername.trim() === '') {
      setError('Scrivi l’username TikTok, per esempio iltuocanale.')
      return
    }
    setBusy('tiktok')
    setError(null)
    setNotice(null)
    try {
      setTiktok(await window.api.setTikTokUsername(tiktokUsername.trim()))
      setTiktok(await window.api.connectTikTok())
      setNotice('TikTok collegato. La chat compare quando la diretta è in onda.')
      setSettings(await window.api.getSettings())
    } catch (connectError) {
      setError(connectError instanceof Error ? connectError.message : String(connectError))
    } finally {
      setBusy(null)
    }
  }

  const setDemo = async (enabled: boolean): Promise<void> => {
    setError(null)
    setNotice(null)
    try {
      setSettings(await window.api.setDemoMode(enabled))
      if (enabled) {
        await window.api.showOverlay()
        setNotice('Demo attiva: i messaggi di prova stanno arrivando nell’overlay.')
      } else {
        setNotice('Demo spenta. Le chat vere riprendono se hai collegato un canale.')
      }
    } catch (demoError) {
      setError(demoError instanceof Error ? demoError.message : String(demoError))
    }
  }

  return (
    <div className="onboarding">
      <header className="onboarding-head">
        <span className="onboarding-mark" aria-hidden="true" />
        <span className="onboarding-app">{APP_FULL_NAME}</span>
        <span className="onboarding-head-sep" aria-hidden="true" />
        <span className="onboarding-head-title">Guida al primo avvio</span>
        <button
          className="icon-button onboarding-close"
          title="Chiudi la guida e non mostrarla più"
          aria-label="Chiudi la guida"
          onClick={finish}
        >
          <CloseIcon />
        </button>
      </header>

      <div className="onboarding-body">
        <nav className="onboarding-steps" aria-label="Passaggi della guida">
          {STEPS.map((item, index) => (
            <button
              key={item.id}
              className={`onboarding-step-link${
                index === stepIndex ? ' is-active' : ''
              }${index < stepIndex ? ' is-done' : ''}`}
              onClick={() => {
                setNotice(null)
                setError(null)
                setStepIndex(index)
              }}
            >
              <span className="onboarding-step-number">
                {index < stepIndex ? <CheckIcon /> : index + 1}
              </span>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="onboarding-content" key={step.id}>
          <div className="onboarding-step-head">
            {step.id === 'twitch' || step.id === 'youtube' || step.id === 'tiktok' ? (
              <span className={`onboarding-logo is-${step.id}`}>
                <PlatformIcon platform={step.id} />
              </span>
            ) : null}
            <div>
              <h1>{step.title}</h1>
              <p className="onboarding-lead">{step.lead}</p>
            </div>
          </div>

          {step.id === 'welcome' ? (
            <>
              <ul className="onboarding-facts">
                <li>
                  <strong>Solo chat pubbliche, in sola lettura.</strong> ChatDock non invia messaggi
                  e non può scrivere al posto tuo.
                </li>
                <li>
                  <strong>Niente account, password o token.</strong> Per ogni piattaforma basta il
                  nome del canale.
                </li>
                <li>
                  <strong>I messaggi restano in memoria.</strong> Spariscono dopo il tempo scelto e
                  non vengono salvati su disco.
                </li>
                <li>
                  <strong>Nessuna telemetria.</strong> L’app parla solo con i servizi delle chat e
                  con GitHub per gli aggiornamenti.
                </li>
                <li>
                  <strong>Un solo permesso di Windows:</strong> l’avvio automatico, se lo accendi
                  in Impostazioni › Generali. Si può spegnere quando vuoi.
                </li>
              </ul>
              <p className="onboarding-note">
                L’overlay è una finestra trasparente sempre sopra le altre: i clic la attraversano
                e arrivano al gioco o al programma sotto.
              </p>
            </>
          ) : null}

          {step.id === 'twitch' ? (
            <>
              <label className="field onboarding-field">
                <span className="field-label">Canale Twitch</span>
                <div className="input-row">
                  <input
                    className="text-input"
                    value={twitchChannel}
                    placeholder="iltuocanale"
                    disabled={busy !== null}
                    onChange={(event) => {
                      setTwitchChannel(event.target.value)
                      setNotice(null)
                      setError(null)
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        void connectTwitch()
                      }
                    }}
                  />
                  <button
                    className="button primary"
                    disabled={busy !== null}
                    onClick={() => void connectTwitch()}
                  >
                    {busy === 'twitch' ? 'Connessione…' : 'Collega'}
                  </button>
                </div>
              </label>
              <p className={`onboarding-status is-${statusLine('Twitch', twitch).tone}`}>
                {statusLine('Twitch', twitch).text}
              </p>
              <p className="onboarding-note">
                Funziona anche con i canali di altre persone: si legge la chat pubblica. Puoi
                cambiare canale quando vuoi da Impostazioni › Collegamenti.
              </p>
            </>
          ) : null}

          {step.id === 'youtube' ? (
            <>
              <label className="field onboarding-field">
                <span className="field-label">Canale o link YouTube</span>
                <div className="input-row">
                  <input
                    className="text-input"
                    type="text"
                    value={youtubeChannel}
                    placeholder="@nomecanale oppure link della diretta"
                    spellCheck={false}
                    autoComplete="off"
                    disabled={busy !== null}
                    onChange={(event) => {
                      setYoutubeChannel(event.target.value)
                      setNotice(null)
                      setError(null)
                    }}
                  />
                  <button
                    className="button primary"
                    disabled={busy !== null}
                    onClick={() => void connectYouTube()}
                  >
                    {busy === 'youtube' ? 'Connessione…' : 'Collega'}
                  </button>
                </div>
              </label>
              <p className={`onboarding-status is-${statusLine('YouTube', youtube).tone}`}>
                {statusLine('YouTube', youtube).text}
              </p>
              <details className="onboarding-details">
                <summary>Serve un progetto Google Cloud?</summary>
                <p>
                  No. ChatDock legge la pagina pubblica del canale, senza chiavi API e senza
                  account Google. È il motivo per cui l’app non chiede nessun permesso su YouTube.
                </p>
                <p>
                  Il lato debole è che Google non documenta questa via: se cambia la pagina o la
                  chat, YouTube può smettere di funzionare finché non arriva una correzione.
                </p>
              </details>
              <p className="onboarding-note">
                Con <strong>@nomecanale</strong> colleghi tutte le dirette attive del canale, fino a
                4; con i link scegli le dirette precise. La chat esiste solo mentre la diretta è in
                onda.
              </p>
            </>
          ) : null}

          {step.id === 'tiktok' ? (
            <>
              <label className="field onboarding-field">
                <span className="field-label">Username TikTok</span>
                <div className="input-row">
                  <input
                    className="text-input"
                    value={tiktokUsername}
                    placeholder="@iltuocanale"
                    disabled={busy !== null}
                    onChange={(event) => {
                      setTiktokUsername(event.target.value)
                      setNotice(null)
                      setError(null)
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        void connectTikTok()
                      }
                    }}
                  />
                  <button
                    className="button primary"
                    disabled={busy !== null}
                    onClick={() => void connectTikTok()}
                  >
                    {busy === 'tiktok' ? 'Connessione…' : 'Collega'}
                  </button>
                </div>
              </label>
              <p className={`onboarding-status is-${statusLine('TikTok', tiktok).tone}`}>
                {statusLine('TikTok', tiktok).text}
              </p>
              <p className="onboarding-note">
                TikTok non offre una via ufficiale per la chat: l’app usa un servizio non ufficiale
                (Euler Stream) e un solo canale alla volta. Se TikTok cambia qualcosa, la chat può
                fermarsi per un po’. Nessun cookie e nessun accesso al tuo account.
              </p>
            </>
          ) : null}

          {step.id === 'demo' ? (
            <>
              <div className="onboarding-demo">
                <div>
                  <div className="onboarding-demo-title">Modalità demo</div>
                  <p className="onboarding-demo-text">
                    Mostra messaggi di prova di Twitch, YouTube e TikTok, con badge, orario ed
                    eventi del feed attività. Le connessioni vere restano in pausa finché la demo è
                    accesa.
                  </p>
                </div>
                <button
                  className={`button${settings?.demoMode ? '' : ' primary'}`}
                  onClick={() => void setDemo(!(settings?.demoMode === true))}
                >
                  {settings?.demoMode ? 'Spegni la demo' : 'Accendi la demo'}
                </button>
              </div>
              <p className="onboarding-note">
                Se l’overlay non si vede, premi <kbd>{keyOf('toggleOverlay')}</kbd> per mostrarlo.
                Puoi spegnere la demo in qualsiasi momento dalla tray o da Impostazioni › Generali.
              </p>
            </>
          ) : null}

          {step.id === 'controls' ? (
            <>
              <div className="onboarding-controls">
                <div className="onboarding-control">
                  <span className="onboarding-keys">
                    <kbd>{keyOf('editMode')}</kbd>
                  </span>
                  <span>
                    Attiva o spegne Edit Mode: bordo visibile per spostare e ridimensionare
                    l’overlay.
                  </span>
                </div>
                <div className="onboarding-control">
                  <span className="onboarding-keys">
                    <kbd>{keyOf('window')}</kbd>
                  </span>
                  <span>
                    Apre o nasconde la Finestra normale, con i pulsanti di Windows (riduci a
                    icona, ingrandisci, chiudi).
                  </span>
                </div>
                <div className="onboarding-control">
                  <span className="onboarding-keys">
                    <kbd>{keyOf('toggleOverlay')}</kbd>
                  </span>
                  <span>Mostra o nasconde tutti gli overlay.</span>
                </div>
                <div className="onboarding-control">
                  <span className="onboarding-keys onboarding-keys-stack">
                    <kbd>{keyOf('overlay1')}</kbd>
                    <kbd>{keyOf('overlay2')}</kbd>
                    <kbd>{keyOf('overlay3')}</kbd>
                  </span>
                  <span>Mostra o nasconde una singola finestra della chat.</span>
                </div>
                <div className="onboarding-control">
                  <span className="onboarding-keys">
                    <kbd>{keyOf('activity')}</kbd>
                  </span>
                  <span>Mostra o nasconde le finestre del feed attività.</span>
                </div>
                <div className="onboarding-control">
                  <span className="onboarding-keys">
                    <kbd>{keyOf('openSettings')}</kbd>
                  </span>
                  <span>Apre le impostazioni.</span>
                </div>
              </div>
              <p className="onboarding-note">
                Le scorciatoie funzionano anche mentre un’altra applicazione è in primo piano. Se
                una è già usata da un altro programma, risulta non disponibile in Impostazioni ›
                Scorciatoie.
              </p>
            </>
          ) : null}

          {step.id === 'done' ? (
            <>
              <ul className="onboarding-facts">
                <li>
                  <strong>Chat unite o separate.</strong> In Impostazioni › Chat puoi dividere
                  Twitch, YouTube e TikTok in tre overlay indipendenti.
                </li>
                <li>
                  <strong>Aspetto su misura.</strong> Opacità, dimensione del testo e durata dei
                  messaggi, con anteprima dal vivo.
                </li>
                <li>
                  <strong>Aggiornamenti su richiesta.</strong> Quando c’è una nuova versione,
                  ChatDock chiede se installarla: le impostazioni e i canali restano.
                </li>
              </ul>
              <p className="onboarding-note">
                La guida si riapre quando vuoi da <strong>Impostazioni › Generali › Rivedi la
                guida</strong>.
              </p>
            </>
          ) : null}

          {notice ? <p className="onboarding-notice is-ok">{notice}</p> : null}
          {error ? <p className="onboarding-notice is-error">{error}</p> : null}
        </div>
      </div>

      <footer className="onboarding-foot">
        <span className="onboarding-progress">
          Passo {stepIndex + 1} di {STEPS.length}
        </span>
        <div className="onboarding-actions">
          {stepIndex > 0 ? (
            <button className="button" onClick={goBack}>
              Indietro
            </button>
          ) : null}
          {!isLast ? (
            <button className="button" onClick={goNext}>
              Salta il passaggio
            </button>
          ) : null}
          <button className="button primary" onClick={isLast ? finish : goNext}>
            {isLast ? 'Inizia a usare ChatDock' : 'Avanti'}
          </button>
        </div>
      </footer>
    </div>
  )
}
