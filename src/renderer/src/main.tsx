import React from 'react'
import ReactDOM from 'react-dom/client'
import { ActivityApp } from './ActivityApp'
import { OverlayApp } from './OverlayApp'
import { SettingsApp } from './SettingsApp'
import { UpdatePromptApp } from './UpdatePromptApp'
import './styles.css'

const params = new URLSearchParams(window.location.search)
const windowParam = params.get('window')
const windowType =
  windowParam === 'settings'
    ? 'settings'
    : windowParam === 'activity'
      ? 'activity'
      : windowParam === 'update'
        ? 'update'
        : 'overlay'
const overlayParam = Number(params.get('overlay') ?? '1')
const overlayId = Number.isInteger(overlayParam) && overlayParam >= 1 && overlayParam <= 3 ? overlayParam : 1
document.body.classList.add(
  windowType === 'settings'
    ? 'settings-window'
    : windowType === 'activity'
      ? 'activity-window'
      : windowType === 'update'
        ? 'update-window'
        : 'overlay-window'
)

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    {windowType === 'settings' ? (
      <SettingsApp />
    ) : windowType === 'activity' ? (
      <ActivityApp />
    ) : windowType === 'update' ? (
      <UpdatePromptApp />
    ) : (
      <OverlayApp overlayId={overlayId} />
    )}
  </React.StrictMode>
)
