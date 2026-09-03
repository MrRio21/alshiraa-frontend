import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

type AvatarSize = 'sm' | 'md' | 'lg'

const SIZE_CLASS: Record<AvatarSize, string> = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-12 w-12 text-lg',
}

interface UserAvatarProps {
  name?: string | null
  imageUrl?: string | null
  size?: AvatarSize
  className?: string
}

/** Displays `profile_image_url` from the API, or initials when missing/unloadable. */
export function UserAvatar({
  name,
  imageUrl,
  size = 'md',
  className,
}: UserAvatarProps) {
  const [failed, setFailed] = useState(false)
  const initial = name?.trim()?.[0] ?? '?'
  const showImage = Boolean(imageUrl) && !failed

  useEffect(() => {
    setFailed(false)
  }, [imageUrl])

  return (
    <div
      className={cn(
        'relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-navy-gradient font-bold leading-none text-white',
        SIZE_CLASS[size],
        className
      )}
    >
      {showImage ? (
        <img
          src={imageUrl ?? undefined}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <span className="select-none leading-none">{initial}</span>
      )}
    </div>
  )
}
