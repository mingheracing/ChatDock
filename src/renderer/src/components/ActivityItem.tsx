import { memo } from 'react'
import type { CSSProperties, ComponentType, SVGProps } from 'react'
import { PLATFORM_META } from '../../../shared/constants'
import type { ActivityEvent, ActivityKind } from '../../../shared/types'
import {
  BitsIcon,
  CoinIcon,
  GiftIcon,
  RaidIcon,
  RefreshIcon,
  StarIcon,
  UserPlusIcon
} from './Icons'
import { PlatformIcon } from './PlatformIcon'

const timeFormatter = new Intl.DateTimeFormat('it-IT', {
  hour: '2-digit',
  minute: '2-digit'
})

const KIND_ICON: Record<ActivityKind, ComponentType<SVGProps<SVGSVGElement>>> = {
  sub: StarIcon,
  resub: RefreshIcon,
  subgift: GiftIcon,
  raid: RaidIcon,
  bits: BitsIcon,
  superchat: CoinIcon,
  member: UserPlusIcon,
  membergift: GiftIcon,
  gift: GiftIcon,
  subTiktok: StarIcon
}

const KIND_LABEL: Record<ActivityKind, string> = {
  sub: 'Abbonamento',
  resub: 'Rinnovo',
  subgift: 'Regalo',
  raid: 'Raid',
  bits: 'Bit',
  superchat: 'Super Chat',
  member: 'Membro',
  membergift: 'Regalo membri',
  gift: 'Regalo',
  subTiktok: 'Abbonamento'
}

export const ActivityItem = memo(function ActivityItem({
  event
}: {
  event: ActivityEvent
}): React.JSX.Element {
  const KindIcon = KIND_ICON[event.kind]

  return (
    <article
      className={`activity-item activity-${event.kind}`}
      style={
        {
          '--platform-color': PLATFORM_META[event.platform].color
        } as CSSProperties
      }
    >
      <span className="activity-kind-icon" aria-hidden="true">
        <KindIcon />
      </span>
      <div className="activity-body">
        <div className="activity-text">{event.text}</div>
        <div className="activity-meta">
          <PlatformIcon platform={event.platform} className="activity-platform" />
          <span>{KIND_LABEL[event.kind]}</span>
          <span className="activity-time">{timeFormatter.format(event.timestamp)}</span>
        </div>
      </div>
    </article>
  )
})
