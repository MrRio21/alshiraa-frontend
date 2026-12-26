import { useEffect } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { Loader2, Trash2 } from 'lucide-react'
import { Can } from '@/components/shared/Can'
import { Button } from '@/components/ui/button'
import { t } from '@/i18n/t'
import { useCurrentYard } from '../hooks/useCurrentYard'
import { useDeleteYard, useYard } from '../hooks/useYards'
import { getYardDisplayName } from '../types/yard.type'
import { YardWorkspace } from './YardWorkspace'

/** One yard opened from the list of yards; it becomes the current yard. */
export function YardDetailPage() {
  const navigate = useNavigate()
  const { id } = useParams()
  const yardId = id ? parseInt(id, 10) : 0
  const { data: yard, isLoading } = useYard(yardId)
  const { yards, yard: current, hasChoice, choose, isLoading: isLoadingYards } = useCurrentYard()
  const { mutate: deleteYard, isPending: isDeleting } = useDeleteYard()

  const isActive = yards.some((option) => option.id === yardId)
  useEffect(() => {
    if (isActive) choose(yardId)
  }, [isActive, yardId, choose])

  if (isLoading || isLoadingYards) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (!yard) {
    return <div className="p-8 text-center text-slate-500">{t('الساحة غير موجودة')}</div>
  }

  // The only yard has one page: the home of the yards section.
  if (!hasChoice && current?.id === yardId) return <Navigate to="/yards/dashboard" replace />

  const handleDelete = () => {
    if (confirm(`هل أنت متأكد من حذف الساحة "${yard.name_ar}"؟`)) {
      deleteYard(yard.id, { onSuccess: () => navigate('/yards') })
    }
  }

  return (
    <YardWorkspace
      key={yard.id}
      yard={{ id: yard.id, code: yard.code, name: getYardDisplayName(yard), city_id: yard.city_id }}
      canCheckIn={isActive}
      actions={
        <Can permission="yards.destroy">
          <Button variant="destructive" onClick={handleDelete} disabled={isDeleting}>
            {isDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            {t('حذف')}
          </Button>
        </Can>
      }
    />
  )
}
