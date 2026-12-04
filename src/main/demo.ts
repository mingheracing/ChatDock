import type { AuthorBadge, ChatMessage, Platform } from '../shared/types'

const PLATFORMS: Platform[] = ['twitch', 'youtube', 'tiktok']

const AUTHORS: Record<Platform, Array<{ name: string; color: string }>> = {
  twitch: [
    { name: 'MarioPlays', color: '#9f7aea' },
    { name: 'GiuliaLive', color: '#8b5cf6' },
    { name: 'LucaTTV', color: '#b794f6' }
  ],
  youtube: [
    { name: 'AnnaCrea', color: '#d64550' },
    { name: 'MarcoTube', color: '#c53030' },
    { name: 'SofiaVlog', color: '#e06c75' }
  ],
  tiktok: [
    { name: 'DarioDance', color: '#3fd6d0' },
    { name: 'ElenaClip', color: '#14c8c2' },
    { name: 'NicoLive', color: '#6ee7e2' }
  ]
}

const TEXTS = [
  'Ciao! Si sente bene da qui 👋',
  'Che bella live stasera!',
  'Saluti da TikTok 🎵',
  'Il nuovo overlay è bellissimo 😍',
  'Qualcuno sa che gioco è?',
  'Presente! 👀',
  'Grande giocata!',
  'Da dove segui la live?',
  'Twitch, YouTube e TikTok insieme, finalmente!',
  'Prima volta qui, mi piace!',
  'Il messaggio è sparito? No, è la demo 😄',
  'Kappa',
  'Questa chat unificata è comodissima.',
  'Si può cambiare il colore?'
]

export class DemoService {
  private timer: ReturnType<typeof setTimeout> | null = null
  private counter = 0
  private enabled = false

  constructor(private readonly onMessage: (message: ChatMessage) => void) {}

  get isRunning(): boolean {
    return this.enabled
  }

  start(): void {
    if (this.enabled) {
      return
    }
    this.enabled = true
    this.emitBatch(6)
    this.scheduleNext()
  }

  stop(): void {
    this.enabled = false
    if (this.timer) {
      clearTimeout(this.timer)
      this.timer = null
    }
  }

  private scheduleNext(): void {
    if (!this.enabled) {
      return
    }
    const delay = 2200 + Math.round(Math.random() * 1600)
    this.timer = setTimeout(() => {
      if (!this.enabled) {
        return
      }
      this.emitOne()
      this.scheduleNext()
    }, delay)
  }

  private emitBatch(count: number): void {
    const now = Date.now()
    for (let index = 0; index < count; index += 1) {
      this.emitOne(now - (count - index) * 6500)
    }
  }

  private emitOne(timestamp = Date.now()): void {
    const platform = PLATFORMS[this.counter % PLATFORMS.length]
    const authors = AUTHORS[platform]
    const author = authors[Math.floor(this.counter / PLATFORMS.length) % authors.length]
    const text = TEXTS[this.counter % TEXTS.length]
    const badges: AuthorBadge[] = []

    if (this.counter === 0) {
      badges.push({ type: 'owner', label: 'AUTORE' })
    }
    if (this.counter > 0 && this.counter % 7 === 0) {
      badges.push({ type: 'moderator', label: 'MOD' })
    }
    if (this.counter > 0 && this.counter % 5 === 0) {
      badges.push({ type: 'subscriber', label: 'SUB' })
    }

    this.counter += 1
    this.onMessage({
      id: `demo-${timestamp}-${this.counter}`,
      platform,
      channel: 'demo_live',
      author: {
        id: `${platform}-${author.name}`,
        name: author.name,
        color: author.color,
        avatarInitial: author.name.charAt(0).toUpperCase(),
        badges
      },
      text,
      timestamp
    })
  }
}
