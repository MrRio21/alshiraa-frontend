import { Loader2, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { getUserDeleteAvailability } from '../utils/privilegedUserProtection'
import type { RoleNameInput } from '../utils/privilegedUserProtection'
import { t } from '@/i18n/t'

interface UserDeleteControlProps {
  currentUserId: number | null | undefined
  targetUserId: number
  targetRoles: RoleNameInput[] | string[] | undefined
  targetName: string
  isDeleting?: boolean
  variant: 'icon' | 'button'
  onConfirmDelete: () => void
}

export function UserDeleteControl({
  currentUserId,
  targetUserId,
  targetRoles,
  targetName,
  isDeleting = false,
  variant,
  onConfirmDelete,
}: UserDeleteControlProps) {
  const availability = getUserDeleteAvailability({
    currentUserId,
    targetUserId,
    targetRoles,
  })
  const blocked = !availability.canDelete
  const label = availability.message ?? t('حذف')

  const handleClick = () => {
    if (blocked || isDeleting) return
    if (confirm(`هل أنت متأكد من حذف المستخدم "${targetName}"؟ لا يمكن التراجع عن هذا الإجراء.`)) {
      onConfirmDelete()
    }
  }

  if (variant === 'icon') {
    return (
      <button
        type="button"
        onClick={handleClick}
        disabled={blocked || isDeleting}
        title={label}
        aria-label={label}
        className="p-1.5 text-red-600 hover:bg-red-50 rounded-md transition-colors disabled:text-slate-400 disabled:hover:bg-transparent disabled:cursor-not-allowed"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    )
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Button variant="destructive" onClick={handleClick} disabled={blocked || isDeleting}>
        {isDeleting ? (
          <Loader2 className="h-4 w-4 animate-spin ms-2" />
        ) : (
          <Trash2 className="h-4 w-4 ms-2" />
        )}
        
        {t('حذف')}
      </Button>
      {availability.message ? (
        <p className="text-xs text-slate-500 text-start max-w-[16rem]">{availability.message}</p>
      ) : null}
    </div>
  )
}
