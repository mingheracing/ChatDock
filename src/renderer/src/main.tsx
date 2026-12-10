import React from 'react'
import ReactDOM from 'react-dom/client'
import { OverlayApp } from './OverlayApp'
import { SettingsApp } from './SettingsApp'
import './styles.css'

const params = new URLSearchParams(window.location.search)
const windowType = params.get('window') === 'settings' ? 'settings' : 'overlay'
const overlayParam = Number(params.get('overlay') ?? '1')
const overlayId = Number.isInteger(overlayParam) && overlayParam >= 1 && overlayParam <= 3 ? overlayParam : 1
document.body.classList.add(windowType === 'settings' ? 'settings-window' : 'overlay-window')

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    {windowType === 'settings' ? <SettingsApp /> : <OverlayApp overlayId={overlayId} />}
  </React.StrictMode>
)
