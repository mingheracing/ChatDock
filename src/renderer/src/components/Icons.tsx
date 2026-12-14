import type { SVGProps } from 'react'

const base = {
  width: 18,
  height: 18,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true
} as const

export function SettingsIcon(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  return (
    <svg {...base} {...props}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.11-1.55 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.55-1.11 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34H9a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.55 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87V9a1.7 1.7 0 0 0 1.55 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1Z" />
    </svg>
  )
}

export function EyeIcon(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  return (
    <svg {...base} {...props}>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

export function EyeOffIcon(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  return (
    <svg {...base} {...props}>
      <path d="m3 3 18 18" />
      <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
      <path d="M9.9 5.2A10.9 10.9 0 0 1 12 5c6.5 0 10 7 10 7a17.8 17.8 0 0 1-3.2 4.2" />
      <path d="M6.6 6.6A17.7 17.7 0 0 0 2 12s3.5 7 10 7a10.9 10.9 0 0 0 4.4-.9" />
    </svg>
  )
}

export function ResetIcon(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  return (
    <svg {...base} {...props}>
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  )
}

export function FolderIcon(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  return (
    <svg {...base} {...props}>
      <path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
    </svg>
  )
}

export function LockIcon(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  return (
    <svg {...base} {...props}>
      <rect x="4" y="10" width="16" height="10" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </svg>
  )
}

export function EditIcon(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  return (
    <svg {...base} {...props}>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  )
}

export function CheckIcon(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  return (
    <svg {...base} {...props}>
      <path d="m4 12 5 5L20 6" />
    </svg>
  )
}

export function CloseIcon(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  return (
    <svg {...base} {...props}>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  )
}

export function MinusIcon(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  return (
    <svg {...base} {...props}>
      <path d="M5 12h14" />
    </svg>
  )
}

export function PlusIcon(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  return (
    <svg {...base} {...props}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}

export function CopyIcon(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  return (
    <svg {...base} {...props}>
      <rect x="9" y="9" width="12" height="12" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  )
}

export function ExternalIcon(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  return (
    <svg {...base} {...props}>
      <path d="M14 3h7v7" />
      <path d="M10 14 21 3" />
      <path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5" />
    </svg>
  )
}

export function StarIcon(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  return (
    <svg {...base} {...props}>
      <path d="m12 3 2.7 5.7 6.3.9-4.6 4.4 1.1 6.2-5.5-2.9-5.5 2.9 1.1-6.2L3 9.6l6.3-.9Z" />
    </svg>
  )
}

export function RefreshIcon(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  return (
    <svg {...base} {...props}>
      <path d="M21 12a9 9 0 1 1-2.6-6.3" />
      <path d="M21 3v6h-6" />
    </svg>
  )
}

export function GiftIcon(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  return (
    <svg {...base} {...props}>
      <rect x="3" y="8" width="18" height="13" rx="2" />
      <path d="M3 12h18M12 8v13" />
      <path d="M12 8a3 3 0 1 0-3-3c0 2 3 3 3 3Zm0 0a3 3 0 1 1 3-3c0 2-3 3-3 3Z" />
    </svg>
  )
}

export function RaidIcon(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  return (
    <svg {...base} {...props}>
      <path d="M4 20 20 4" />
      <path d="M9 4h11v11" />
    </svg>
  )
}

export function BitsIcon(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  return (
    <svg {...base} {...props}>
      <path d="M6 3h12l4 6-10 12L2 9Z" />
      <path d="M2 9h20M9 3 6 9l6 12 6-12-3-6" />
    </svg>
  )
}

export function CoinIcon(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  return (
    <svg {...base} {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M15.5 8.5a4.3 4.3 0 1 0 0 7" />
      <path d="M7.5 11h5M7.5 13h5" />
    </svg>
  )
}

export function UserPlusIcon(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  return (
    <svg {...base} {...props}>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 20a6 6 0 0 1 12 0" />
      <path d="M18 8v6M15 11h6" />
    </svg>
  )
}

export function ActivityIcon(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  return (
    <svg {...base} {...props}>
      <path d="M3 12h4l3-8 4 16 3-8h4" />
    </svg>
  )
}

export function LinkIcon(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  return (
    <svg {...base} {...props}>
      <path d="M9 15 15 9" />
      <path d="M11 6.5 12.6 5a4 4 0 0 1 5.6 5.6L16.6 12" />
      <path d="M13 17.5 11.4 19A4 4 0 0 1 5.8 13.4L7.4 12" />
    </svg>
  )
}

export function ChatIcon(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  return (
    <svg {...base} {...props}>
      <path d="M21 12a8 8 0 0 1-11.6 7.1L4 21l1.9-5.4A8 8 0 1 1 21 12Z" />
      <path d="M8.5 12h7" />
    </svg>
  )
}

export function PaletteIcon(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  return (
    <svg {...base} {...props}>
      <path d="M12 3a9 9 0 1 0 0 18h1.2a1.8 1.8 0 0 0 1.3-3l-.5-.5a1.8 1.8 0 0 1 1.3-3h2.4A3.3 3.3 0 0 0 21 11.2 9 9 0 0 0 12 3Z" />
      <circle cx="8" cy="10" r="1" />
      <circle cx="12" cy="7.5" r="1" />
      <circle cx="16" cy="10" r="1" />
    </svg>
  )
}

export function KeyboardIcon(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  return (
    <svg {...base} {...props}>
      <rect x="2" y="6" width="20" height="12" rx="2" />
      <path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8" />
    </svg>
  )
}

export function SlidersIcon(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  return (
    <svg {...base} {...props}>
      <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
      <circle cx="15" cy="7" r="2" />
      <circle cx="9" cy="17" r="2" />
    </svg>
  )
}

export function InfoIcon(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  return (
    <svg {...base} {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5" />
      <path d="M12 7.5h.01" />
    </svg>
  )
}

export function SunIcon(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  return (
    <svg {...base} {...props}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  )
}

export function MoonIcon(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  return (
    <svg {...base} {...props}>
      <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a7 7 0 1 0 10.5 10.5Z" />
    </svg>
  )
}

export function MonitorIcon(props: SVGProps<SVGSVGElement>): React.JSX.Element {
  return (
    <svg {...base} {...props}>
      <rect x="2" y="4" width="20" height="13" rx="2" />
      <path d="M8 21h8M12 17v4" />
    </svg>
  )
}
