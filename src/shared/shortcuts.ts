import type { ShortcutAction, ShortcutMap } from './types'

/** Ordine con cui le scorciatoie compaiono nelle impostazioni. */
export const SHORTCUT_ACTIONS: ShortcutAction[] = [
  'editMode',
  'window',
  'toggleOverlay',
  'overlay1',
  'overlay2',
  'overlay3',
  'activity',
  'openSettings'
]

export const SHORTCUT_LABELS: Record<ShortcutAction, string> = {
  editMode: 'Edit Mode (trasparente o modifica)',
  window: 'Mostra/nascondi la Finestra',
  toggleOverlay: 'Mostra/nascondi tutti gli overlay',
  overlay1: 'Mostra/nascondi Overlay 1',
  overlay2: 'Mostra/nascondi Overlay 2',
  overlay3: 'Mostra/nascondi Overlay 3',
  activity: 'Mostra/nascondi feed attività',
  openSettings: 'Apri impostazioni'
}

export const DEFAULT_SHORTCUTS: ShortcutMap = {
  editMode: 'Control+Alt+E',
  window: 'Control+Alt+W',
  toggleOverlay: 'Control+Alt+H',
  openSettings: 'Control+Alt+S',
  overlay1: 'Control+Alt+1',
  overlay2: 'Control+Alt+2',
  overlay3: 'Control+Alt+3',
  activity: 'Control+Alt+A'
}

const MODIFIERS = ['Control', 'Alt', 'Shift', 'Super'] as const
const MODIFIER_KEYS = ['Control', 'Alt', 'Shift', 'Meta'] as const

const NAMED_KEYS = new Set([
  'Up',
  'Down',
  'Left',
  'Right',
  'Space',
  'Tab',
  'Enter',
  'Escape',
  'Backspace',
  'Delete',
  'Insert',
  'Home',
  'End',
  'PageUp',
  'PageDown'
])

function normalizeKey(value: string): string | null {
  if (value.length === 1) {
    if (/[a-z]/i.test(value)) {
      return value.toUpperCase()
    }
    if (/[0-9]/.test(value)) {
      return value
    }
    if (/^[!-/:-@[-`{-~]$/.test(value)) {
      return value
    }
    return null
  }
  if (/^f([1-9]|1[0-9]|2[0-4])$/i.test(value)) {
    return `F${value.slice(1)}`
  }
  if (NAMED_KEYS.has(value)) {
    return value
  }
  return null
}

/**
 * Trasforma una combinazione scritta dall'utente in un acceleratore valido per
 * Electron. Restituisce null se manca almeno un modificatore o se il tasto non
 * è riconosciuto.
 */
export function normalizeAccelerator(value: string): string | null {
  if (typeof value !== 'string') {
    return null
  }
  const parts = value
    .split('+')
    .map((part) => part.trim())
    .filter((part) => part.length > 0)
  if (parts.length < 2) {
    return null
  }

  const modifiers = new Set<string>()
  let key: string | null = null
  for (const part of parts) {
    const modifier = MODIFIERS.find((item) => item.toLowerCase() === part.toLowerCase())
    if (modifier) {
      modifiers.add(modifier)
      continue
    }
    if (key !== null) {
      return null
    }
    key = normalizeKey(part)
    if (key === null) {
      return null
    }
  }

  if (modifiers.size === 0 || key === null) {
    return null
  }

  return [...MODIFIERS.filter((item) => modifiers.has(item)), key].join('+')
}

/** Costruisce l'acceleratore da un evento tastiera. Serve al renderer. */
export function acceleratorFromKeys(keys: {
  ctrlKey: boolean
  altKey: boolean
  shiftKey: boolean
  metaKey: boolean
  key: string
}): string | null {
  if (MODIFIER_KEYS.includes(keys.key as (typeof MODIFIER_KEYS)[number])) {
    return null
  }
  const parts: string[] = []
  if (keys.ctrlKey) {
    parts.push('Control')
  }
  if (keys.altKey) {
    parts.push('Alt')
  }
  if (keys.shiftKey) {
    parts.push('Shift')
  }
  if (keys.metaKey) {
    parts.push('Super')
  }
  if (parts.length === 0) {
    return null
  }
  let key = keys.key
  if (key === ' ') {
    key = 'Space'
  } else if (key.startsWith('Arrow')) {
    key = key.slice('Arrow'.length)
  }
  const normalized = normalizeKey(key)
  if (normalized === null) {
    return null
  }
  return parts.join('+') + '+' + normalized
}

/** Mostra la scorciatoia in modo leggibile: Ctrl + Alt + H. */
export function formatAccelerator(value: string): string {
  return value.replace(/Control/g, 'Ctrl').split('+').join(' + ')
}
