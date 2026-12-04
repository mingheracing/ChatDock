import type { SVGProps } from 'react'
import type { Platform } from '../../../shared/types'

const PLATFORM_LOGOS: Record<Platform, { viewBox: string; path: string }> = {
  twitch: {
    viewBox: '0 0 512 512',
    path: 'M391.17 103.47h-38.63v109.7h38.63ZM285 103h-38.63v109.75H285ZM120.83 0 24.31 91.42v329.16h115.83V512l96.53-91.42h77.25L487.69 256V0Zm328.24 237.75-77.22 73.12H294.61l-67.6 64v-64H140.14V36.58h308.93Z'
  },
  youtube: {
    viewBox: '0 0 576 512',
    path: 'M549.655 124.083c-6.281-23.65-24.787-42.276-48.284-48.597C458.781 64 288 64 288 64S117.22 64 74.629 75.486c-23.497 6.322-42.003 24.947-48.284 48.597-11.412 42.867-11.412 132.305-11.412 132.305s0 89.438 11.412 132.305c6.281 23.65 24.787 41.5 48.284 47.821C117.22 448 288 448 288 448s170.78 0 213.371-11.486c23.497-6.321 42.003-24.171 48.284-47.821 11.412-42.867 11.412-132.305 11.412-132.305s0-89.438-11.412-132.305zm-317.51 213.508V175.185l142.739 81.205-142.739 81.201z'
  },
  tiktok: {
    viewBox: '0 0 448 512',
    path: 'M448,209.91a210.06,210.06,0,0,1-122.77-39.25V349.38A162.55,162.55,0,1,1,185,188.31V278.2a74.62,74.62,0,1,0,52.23,71.18V0l88,0a121.18,121.18,0,0,0,1.86,22.17h0A122.18,122.18,0,0,0,381,102.39a121.43,121.43,0,0,0,67,20.14Z'
  }
}

interface PlatformIconProps extends SVGProps<SVGSVGElement> {
  platform: Platform
}

export function PlatformIcon({ platform, ...props }: PlatformIconProps): React.JSX.Element {
  const logo = PLATFORM_LOGOS[platform]
  return (
    <svg
      viewBox={logo.viewBox}
      fill="currentColor"
      focusable="false"
      data-platform={platform}
      {...props}
    >
      <path d={logo.path} />
    </svg>
  )
}
