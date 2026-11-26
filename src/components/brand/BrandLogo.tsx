import { cn } from '@/lib/utils'
import { LOGO_HORIZONTAL, LOGO_MONOGRAM } from './logoPaths'

interface BrandLogoProps {
  /** `full` = monogram + TRANS UNITED wordmark, `mark` = GS monogram only. */
  variant?: 'full' | 'mark'
  /** `color` = navy on light surfaces, `reversed` = white on navy surfaces. The wedge is always brand red. */
  tone?: 'color' | 'reversed'
  className?: string
  title?: string
}

/**
 * GS TRANS UNITED logo rendered from the approved vector geometry.
 * The wordmark is never retyped in a font (identity board 03).
 */
export function BrandLogo({
  variant = 'full',
  tone = 'color',
  className,
  title = 'GS TRANS UNITED',
}: BrandLogoProps) {
  const geometry = variant === 'mark' ? LOGO_MONOGRAM : LOGO_HORIZONTAL
  const bodyColor = tone === 'reversed' ? '#FFFFFF' : 'var(--brand-navy)'

  return (
    <svg
      viewBox={`0 0 ${geometry.width} ${geometry.height}`}
      role="img"
      aria-label={title}
      className={cn('block h-auto', className)}
    >
      <title>{title}</title>
      <path fillRule="evenodd" fill={bodyColor} d={geometry.body} />
      <path fillRule="evenodd" fill="var(--brand-red)" d={geometry.wedge} />
    </svg>
  )
}
