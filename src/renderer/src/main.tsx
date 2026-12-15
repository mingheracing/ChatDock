import React from 'react'
import ReactDOM from 'react-dom/client'
import { ActivityApp } from './ActivityApp'
import { OnboardingApp } from './OnboardingApp'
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
        : windowParam === 'onboarding'
          ? 'onboarding'
          : 'overlay'
const overlayParam = Number(params.get('overlay') ?? '1')
const overlayId = Number.isInteger(overlayParam) && overlayParam >= 1 && overlayParam <= 3 ? overlayParam : 1
const activityParam = Number(params.get('activity') ?? '1')
const activityId =
  Number.isInteger(activityParam) && activityParam >= 1 && activityParam <= 3 ? activityParam : 1
document.body.classList.add(
  windowType === 'settings'
    ? 'settings-window'
    : windowType === 'activity'
      ? 'activity-window'
      : windowType === 'update'
        ? 'update-window'
        : windowType === 'onboarding'
          ? 'onboarding-window'
          : 'overlay-window'
)

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    {windowType === 'settings' ? (
      <SettingsApp />
    ) : windowType === 'activity' ? (
      <ActivityApp activityId={activityId} />
    ) : windowType === 'update' ? (
      <UpdatePromptApp />
    ) : windowType === 'onboarding' ? (
      <OnboardingApp />
    ) : (
      <OverlayApp overlayId={overlayId} />
    )}
  </React.StrictMode>
)
