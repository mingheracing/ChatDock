import type { ActivityEvent, AuthorBadge, ChatMessage, Platform } from '../shared/types'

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

function avatarDataUrl(background: string, letter: string): string {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="70" height="70">` +
    `<rect width="70" height="70" fill="${background}"/>` +
    `<text x="35" y="47" font-family="Segoe UI, Arial, sans-serif" font-size="36" ` +
    `font-weight="700" fill="#ffffff" text-anchor="middle">${letter}</text>` +
    `</svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

const SHARED_CHAT_DEMO = [
  {
    author: 'GiuliaLive',
    color: '#8b5cf6',
    channelName: 'Canale di Giulia',
    avatar: avatarDataUrl('#7c3aed', 'G'),
    text: 'Ciao dalla chat condivisa! 👋'
  },
  {
    author: 'LucaTTV',
    color: '#b794f6',
    channelName: 'LucaTTV',
    avatar: avatarDataUrl('#2563eb', 'L'),
    text: 'Anche la mia community è qui!'
  }
]

const ACTIVITY_DEMO: Array<
  Pick<ActivityEvent, 'platform' | 'kind' | 'author' | 'text' | 'amount' | 'months' | 'viewers'>
> = [
  { platform: 'twitch', kind: 'sub', author: 'MarioPlays', text: 'MarioPlays si è abbonato' },
  {
    platform: 'youtube',
    kind: 'superchat',
    author: 'AnnaCrea',
    text: 'AnnaCrea ha inviato 5,00 € con una Super Chat'
  },
  {
    platform: 'tiktok',
    kind: 'gift',
    author: 'DarioDance',
    text: 'DarioDance ha inviato 5 Rose',
    amount: 5
  },
  {
    platform: 'twitch',
    kind: 'resub',
    author: 'GiuliaLive',
    text: 'GiuliaLive ha rinnovato l’abbonamento (12 mesi)',
    months: 12
  },
  {
    platform: 'twitch',
    kind: 'subgift',
    author: 'LucaTTV',
    text: 'LucaTTV ha regalato 5 abbonamenti alla community',
    amount: 5
  },
  {
    platform: 'youtube',
    kind: 'member',
    author: 'MarcoTube',
    text: 'MarcoTube è diventato membro'
  },
  {
    platform: 'twitch',
    kind: 'raid',
    author: 'AnnaCrea',
    text: 'Raid da AnnaCrea con 120 spettatori',
    viewers: 120
  },
  {
    platform: 'tiktok',
    kind: 'subTiktok',
    author: 'ElenaClip',
    text: 'ElenaClip si è abbonato (3 mesi)',
    months: 3
  },
  {
    platform: 'twitch',
    kind: 'bits',
    author: 'SofiaVlog',
    text: 'SofiaVlog ha inviato 500 bit',
    amount: 500
  },
  {
    platform: 'youtube',
    kind: 'membergift',
    author: 'SofiaVlog',
    text: 'SofiaVlog ha regalato 3 abbonamenti alla community',
    amount: 3
  }
]

export class DemoService {
  private timer: ReturnType<typeof setTimeout> | null = null
  private counter = 0
  private tick = 0
  private sharedIndex = 0
  private activityIndex = 0
  private enabled = false

  constructor(
    private readonly onMessage: (message: ChatMessage) => void,
    private readonly onActivity: (event: ActivityEvent) => void = () => {}
  ) {}

  get isRunning(): boolean {
    return this.enabled
  }

  start(): void {
    if (this.enabled) {
      return
    }
    this.enabled = true
    this.activityIndex = 0
    this.emitBatch(6)
    // Due esempi subito visibili di chat condivisa Twitch, con le icone dei
    // canali di origine; poi ne arrivano altri a intervalli regolari.
    this.emitSharedChatDemo(2)
    this.emitActivitySample(3)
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
      this.tick += 1
      // Un messaggio della chat condivisa ogni 4 messaggi circa, così la
      // funzione si nota anche nella demo.
      if (this.tick % 4 === 0) {
        this.emitSharedChatDemo(1)
      } else {
        this.emitOne()
      }
      if (this.tick % 5 === 0) {
        this.emitActivitySample(1)
      }
      this.scheduleNext()
    }, delay)
  }

  private emitBatch(count: number): void {
    const now = Date.now()
    for (let index = 0; index < count; index += 1) {
      this.emitOne(now - (count - index) * 6500)
    }
  }

  private emitSharedChatDemo(count: number): void {
    const now = Date.now()
    for (let index = 0; index < count; index += 1) {
      const entry = SHARED_CHAT_DEMO[this.sharedIndex % SHARED_CHAT_DEMO.length]
      this.sharedIndex += 1
      const seq = this.sharedIndex
      this.onMessage({
        id: `demo-shared-${now}-${seq}`,
        platform: 'twitch',
        channel: 'demo_live',
        author: {
          id: `demo-shared-author-${seq}`,
          name: entry.author,
          color: entry.color,
          avatarInitial: entry.author.charAt(0).toUpperCase(),
          badges: []
        },
        text: entry.text,
        sourceChannel: {
          id: `demo-shared-channel-${seq}`,
          name: entry.channelName,
          avatarUrl: entry.avatar
        },
        timestamp: now - (count - index) * 900
      })
    }
  }

  /** Eventi demo per l'activity feed: subito visibili quando si attiva il feed. */
  emitActivitySample(count = 1): void {
    const now = Date.now()
    for (let index = 0; index < count; index += 1) {
      const entry = ACTIVITY_DEMO[this.activityIndex % ACTIVITY_DEMO.length]
      this.activityIndex += 1
      const seq = this.activityIndex
      this.onActivity({
        id: `demo-activity-${now}-${seq}`,
        platform: entry.platform,
        kind: entry.kind,
        author: entry.author,
        text: entry.text,
        ...(entry.amount !== undefined ? { amount: entry.amount } : {}),
        ...(entry.months !== undefined ? { months: entry.months } : {}),
        ...(entry.viewers !== undefined ? { viewers: entry.viewers } : {}),
        timestamp: now - (count - index) * 700
      })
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
